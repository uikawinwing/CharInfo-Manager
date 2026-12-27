<template>
  <div class="manager-root web-editor" :class="[managerThemeClass(props.themeMode), { 'force-mobile-layout': forceMobile }]">
    <div v-if="editorNotice" class="editor-notice" role="alert">{{ editorNotice }}</div>
    <main ref="editorDialog" v-dialog-focus="onEscape" tabindex="-1" class="manager-dialog workspace" role="dialog" aria-modal="true" aria-labelledby="manager-title">
      <header class="dialog-header editor-toolbar" :class="{ embedded: port, 'with-book': source?.entries }" :inert="saving">
        <div class="file-tools">
          <button v-if="port" class="header-back-button" type="button" aria-label="返回模式选择" @click="leave('back')">←</button>
          <button type="button" aria-haspopup="dialog" class="file-trigger" @click="files?.showModal()"><ToolIcon name="file" />文件<ToolIcon name="down" /></button>
          <template v-if="!port">
            <button class="quick-new" type="button" @click="openLocal()"><ToolIcon name="plus" />新建</button>
            <button type="button" title="打开世界书或角色档案 (Ctrl+O)" @click="startOpen"><ToolIcon name="folder" />打开</button>
          </template>
          <button class="quick-import" type="button" title="导入 JSON 副本，不覆盖原文件" @click="startImport"><ToolIcon name="import" />导入</button>
          <button class="quick-export" type="button" @click="showExport"><ToolIcon name="export" />导出</button>
        </div>
        <h1 id="manager-title" :title="saveTargetLabel"><span v-if="dirtyDraft" aria-label="未保存">● </span>{{ profile.characterName || '角色档案编辑器' }}</h1>
        <div class="header-actions">
          <button v-if="source?.entries" type="button" class="switch-entry" @click="switchEntry"><ToolIcon name="book" />切换条目</button>
          <button v-if="port" type="button" class="secondary-button change-source" @click="leave('change')">切换角色</button>
          <button v-if="!welcome" type="button" class="viewer-preview-trigger" aria-label="放大预览" title="放大预览" :disabled="!canPreviewViewer" @click="openViewerPreview"><ToolIcon name="preview" /><span>放大预览</span></button>
          <a v-if="!port" href="/" title="返回首页" aria-label="返回首页" class="site-home"><ToolIcon name="home" /></a>
          <button v-if="port" class="close-button" type="button" aria-label="关闭" @click="leave('close')">×</button>
        </div>
      </header>
      <dialog ref="files" class="file-dialog" :class="{ 'file-menu': !pendingBook && !exporting }" aria-label="档案文件" @click.self="dismissBackdrop" @keydown.esc.stop @close="resetSelection">
        <div class="file-heading"><h2>{{ pendingBook ? '选择世界书条目' : exporting ? '导出副本' : '文件' }}</h2><button type="button" aria-label="关闭文件菜单" class="close-button" @click="files?.close()">×</button></div>
        <input ref="picker" hidden type="file" accept=".json,application/json" @change="importFile" />
        <template v-if="pendingBook">
          <p><strong>{{ pendingBook.name }}</strong><br />只更新所选条目的角色档案，保留正文与其他条目。</p>
          <input v-model="entrySearch" class="entry-search" type="search" aria-label="搜索世界书条目" placeholder="搜索条目名称或编号" />
          <div class="entry-list">
            <button v-for="entry in visibleEntries" :key="entry.key" type="button" class="secondary-button" @click="selectEntry(entry.key)">
              {{ entry.name }} · #{{ entry.key }}
            </button>
            <p v-if="!visibleEntries.length">没有匹配的条目。</p>
          </div>
          <button type="button" class="secondary-button" @click="resetSelection">返回文件菜单</button>
        </template>
        <template v-else>
          <div v-if="!exporting" class="file-commands">
            <template v-if="!port">
              <button type="button" aria-label="＋ 新建角色" @click="openLocal()"><ToolIcon name="plus" />新建角色</button>
              <button v-if="pickJson" type="button" aria-label="打开原文件…" @click="openOriginal"><ToolIcon name="folder" /><span>打开原文件…<small>世界书或角色 JSON，可直接写回</small></span><kbd>Ctrl O</kbd></button>
              <p v-else>此浏览器无法直接写回原文件，可以导入后下载副本。</p>
              <button v-if="source?.entries" type="button" @click="switchEntry"><ToolIcon name="book" />切换世界书条目</button>
            </template>
            <button type="button" aria-label="导入档案" @click="startImport"><ToolIcon name="import" /><span>导入档案<small>{{ port ? '导入后需确认保存到酒馆' : '读取 JSON 副本，不改动原文件' }}</small></span></button>
            <button v-if="!port" type="button" @click="saveFromMenu"><ToolIcon name="save" />{{ saveLabel }}<kbd>Ctrl S</kbd></button>
          </div>
          <div class="file-commands exports">
            <button v-if="source?.entries" type="button" aria-label="导出世界书副本" @click="exportFile(true)"><ToolIcon name="book" /><span>导出世界书副本<small>包含当前修改与原有全部条目</small></span></button>
            <button type="button" :aria-label="source?.entries ? '导出角色档案' : '导出 JSON'" @click="exportFile()"><ToolIcon name="export" /><span>{{ source?.entries ? '导出角色档案' : '导出 JSON' }}<small>仅导出当前角色，可重新导入编辑器</small></span></button>
          </div>
          <template v-if="!port && !exporting && names.length">
            <h3>保存在此浏览器</h3>
            <div v-for="name in names" :key="name" class="local-row">
              <button type="button" class="secondary-button" @click="openLocal(name)">{{ name }}</button>
              <button type="button" class="remove-local" :aria-label="'删除本机档案 ' + name" @click="removeLocal(name)">删除</button>
            </div>
          </template>
        </template>
        <p v-if="fileError" role="alert">{{ fileError }}</p>
      </dialog>
      <div v-if="session?.blocked" class="version-warning">当前条目无法安全写入，可导出档案备份。</div>
      <button v-if="saving && galleryStep?.uploading" class="secondary-button" type="button" @click="galleryStep.cancelUpload()">取消上传</button>
      <div class="dialog-body pro-mode" :inert="saving">
        <PortraitStudio
          v-model:panel="panel"
          v-model:framing="profile.portraitFraming"
          :active="!viewerPreviewOpen"
          :force-mobile="forceMobile"
          :images="studioImages"
          :profile="viewerPreviewProfile"
          :data="viewerPreviewData"
          :yaml-text="viewerPreviewYaml"
          :source-label="viewerPreviewSource === 'chat' ? '当前聊天' : viewerPreviewSource === 'sample' ? '示例资料' : '粘贴资料'"
          :input-open="canvasInputOpen"
          :light="props.themeMode === 'light' || props.themeMode === 'parchment'"
          :font-size-adjustment="props.fontSizeAdjustment"
          @toggle-input="toggleCanvasInput"
          @edit-text="editCanvasText"
        >
          <template v-if="welcome" #welcome>
            <EditorStart :names="names" :writable="!!pickJson" @open="startOpen" @create="openLocal" @browse="files?.showModal()" />
          </template>
          <section v-if="canvasInputOpen" class="canvas-input">
            <div class="story-editor-heading">
              <label class="field">
                <span class="field-label">预览资料</span>
                <select v-model="viewerPreviewSource" aria-label="画布预览资料">
                  <option v-if="viewerChatData" value="chat">当前聊天</option>
                  <option value="sample">示例资料</option>
                  <option value="pasted">粘贴 &lt;char_info&gt;</option>
                </select>
              </label>
              <button type="button" class="secondary-button" @click="canvasInputOpen = false">收起</button>
            </div>
            <label v-if="viewerPreviewSource === 'pasted'" class="field">
              <textarea
                ref="canvasInput"
                v-model="viewerPreviewPastedText"
                rows="6"
                spellcheck="false"
                aria-label="粘贴角色预览资料"
                placeholder="粘贴完整 <char_info> 或纯 YAML"
              ></textarea>
              <small class="field-guidance">仅用于预览，不会写入档案。姓名与档案一致时才会套用立绘和装扮。</small>
            </label>
          </section>
          <section v-show="panel === 'profile'" id="profile-fields" ref="profileDetails" aria-label="角色资料">
            <section class="metadata-editor-panel basic-profile-panel">
              <div class="metadata-editor-heading">
                <div>
                  <h3>基本资料</h3>
                  <p v-if="!profile.characterName.trim() || !hasValidProfileMedia" class="section-hint">填好姓名，再到图库添加主立绘。其他资料选填。</p>
                </div>
              </div>

              <div class="metadata-field-grid">
                <label class="field">
                  <span class="field-label field-label-main">角色姓名 <b aria-hidden="true">*</b></span>
                  <input
                    v-model="profile.characterName"
                    type="text"
                    maxlength="80"
                    required
                    autocomplete="off"
                    aria-describedby="character-name-guidance"
                    placeholder="例如：傲雪"
                  />
                  <small
                    id="character-name-guidance"
                    class="field-guidance"
                    :class="{ warning: profile.characterName.length > 12 }"
                  >
                    建议中文姓名不超过 12 字；英文姓名可适当放宽。
                  </small>
                </label>
                <label class="field">
                  <span class="field-label">性别</span>
                  <input v-model="profile.metadata.sex" type="text" autocomplete="off" placeholder="例如：女" />
                </label>
                <label class="field">
                  <span class="field-label">角色别名 · 每行一个</span>
                  <textarea v-model="aliasText" rows="2" placeholder="例如：本名"></textarea>
                </label>
                <label class="field">
                  <span class="field-label">种族</span>
                  <input v-model="profile.metadata.race" type="text" autocomplete="off" placeholder="例如：东方龙裔" />
                </label>
              </div>
            </section>

            <section class="metadata-editor-panel presentation-editor-panel">
              <div class="metadata-editor-heading">
                <div>
                  <h3>角色展示文案</h3>
                </div>
              </div>
              <label class="field">
                <span class="field-label">登场台词</span>
                <textarea
                  v-model="profile.entranceQuote"
                  rows="2"
                  aria-describedby="entrance-quote-guidance"
                  placeholder="例如：霜雪会记住每一道剑痕。"
                ></textarea>
                <small
                  id="entrance-quote-guidance"
                  class="field-guidance"
                  :class="{ warning: profile.entranceQuote.length > 48 }"
                >
                  {{ profile.entranceQuote.length }} 字 · 建议 12–32 字，首页最多显示三行。
                </small>
              </label>
              <div ref="storyPanel" class="story-editor-panel">
                <div class="story-editor-heading">
                  <h4>角色故事</h4>
                  <button type="button" class="secondary-button story-add-button" @click="addStorySection">＋ 添加故事段落</button>
                </div>

                <p v-if="profile.metadata.storySections.length === 0" class="story-editor-empty">
                  用独立段落记录角色经历，可调整顺序。
                </p>

                <div v-else class="story-section-list">
                  <article
                    v-for="(section, index) in profile.metadata.storySections"
                    :key="section.id"
                    class="story-section-card"
                  >
                    <header class="story-section-card-header">
                      <strong>故事段落 {{ index + 1 }}</strong>
                      <div class="story-section-actions">
                        <button type="button" title="上移" :disabled="index === 0" @click="moveStorySection(index, -1)">↑</button>
                        <button
                          type="button"
                          title="下移"
                          :disabled="index === profile.metadata.storySections.length - 1"
                          @click="moveStorySection(index, 1)"
                        >
                          ↓
                        </button>
                        <button type="button" class="danger" title="删除" :aria-label="`删除故事段落 ${index + 1}`" @click="removeStorySection(index)">×</button>
                      </div>
                    </header>
                    <label class="field">
                      <span class="field-label field-label-main">段落标题 <b aria-hidden="true">*</b></span>
                      <input
                        v-model="section.title"
                        :aria-invalid="storyAttempted && !section.title.trim()"
                        :aria-describedby="storyAttempted && !section.title.trim() ? `story-title-${section.id}` : undefined"
                        type="text" autocomplete="off" required placeholder="例如：初遇 · 雪夜" />
                      <span v-if="storyAttempted && !section.title.trim()" :id="`story-title-${section.id}`" class="field-error" role="alert">请填写段落标题，或删除这个段落。</span>
                    </label>
                    <label class="field">
                      <span class="field-label field-label-main">故事内容 <b aria-hidden="true">*</b></span>
                      <textarea
                        v-model="section.content"
                        :aria-invalid="storyAttempted && !section.content.trim()"
                        :aria-describedby="storyAttempted && !section.content.trim() ? `story-content-${section.id}` : undefined"
                        rows="6" required placeholder="填写故事内容。"></textarea>
                      <span v-if="storyAttempted && !section.content.trim()" :id="`story-content-${section.id}`" class="field-error" role="alert">请填写故事内容，或删除这个段落。</span>
                    </label>
                  </article>
                </div>
              </div>
            </section>
          </section>
          <section v-show="panel === 'gallery'" id="gallery-fields" aria-label="相册与头像">
            <GalleryStep
              ref="galleryStep"
              :key="profileRevision"
              v-model:gallery="profile.gallery"
              :has-valid-media="hasValidProfileMedia"
              :imgbed-bridge="props.imgbedBridge"
              :imgbed-upload-bridge="props.imgbedUploadBridge"
              :avatar-url="profile.avatarUrl"
              :cover-url="profile.coverUrl"
              :remote-gallery-url="profile.remoteGalleryUrl ?? ''"
              :character-name="profile.characterName"
              :debug-enabled="props.debugEnabled"
              @update:avatar-url="profile.avatarUrl = $event"
              @update:cover-url="profile.coverUrl = $event"
              @update:remote-gallery-url="profile.remoteGalleryUrl = $event.trim() || undefined"
            />
          </section>
          <section v-show="panel === 'appearance'" id="appearance-fields" aria-label="配色与纹章">
            <div class="appearance-settings">
              <h3>主题配色</h3>
              <label class="color-custom-toggle">
                <input v-model="customizeColors" type="checkbox" @change="onCustomizeColorsChange" />
                <span>
                  <strong>自定义颜色</strong>
                  <small>{{ customizeColors ? '选择预设或微调下方颜色' : '当前跟随角色卡默认配色' }}</small>
                </span>
              </label>

              <p v-if="customizeColors" class="color-guidance">
                装饰色用于藤纹和挂旗刺绣。
              </p>
              <div v-if="customizeColors" class="folio-palettes" role="group" aria-label="配色预设">
                <button
                  v-for="palette in folioPalettes"
                  :key="palette.name"
                  type="button"
                  :aria-pressed="profile.raceColor === palette.thread && profile.tierColor === palette.dye"
                  @click="profile.raceColor = palette.thread; profile.tierColor = palette.dye"
                >
                  <span aria-hidden="true" :style="{ background: `linear-gradient(120deg, ${palette.thread} 50%, ${palette.dye} 50%)` }"></span>
                  {{ palette.name }}
                </button>
              </div>
              <div v-if="customizeColors" class="color-grid">
                <label class="color-field">
                  <span>装饰色（种族色）</span>
                  <div class="color-control">
                    <input v-model="profile.raceColor" type="color" aria-label="选择装饰色" />
                    <input v-model="profile.raceColor" type="text" maxlength="7" spellcheck="false" />
                  </div>
                </label>

                <label class="color-field">
                  <span>背景色（阶层色）</span>
                  <div class="color-control">
                    <input v-model="profile.tierColor" type="color" aria-label="选择背景色" />
                    <input v-model="profile.tierColor" type="text" maxlength="7" spellcheck="false" />
                  </div>
                </label>
              </div>

              <ReadingColors
                v-if="customizeColors"
                v-model="profile.inkColor"
                :background="profile.tierColor"
                :trim="profile.raceColor"
              />
              <FlagPicker v-model="profile.flagStyle" :thread="profile.raceColor" />
              <EmblemPicker v-model="profile.emblem" />
            </div>
          </section>
          <section v-show="panel === 'more'" id="extra-fields" aria-label="变量与作者资料">
            <section class="metadata-editor-panel">
              <div class="story-editor-heading">
                <h3>自定义变量</h3>
                <button type="button" class="secondary-button" @click="addVariable">＋ 添加变量</button>
              </div>
              <p class="story-editor-empty">供其他脚本读取。没有脚本需要时可留空。</p>
              <div v-for="(row, index) in variables" :key="index" class="variable-row">
                <label class="field">
                  <span class="field-label">变量名</span>
                  <input v-model="row.name" autocomplete="off" placeholder="role_color" />
                </label>
                <label class="field">
                  <span class="field-label">类型</span>
                  <select v-model="row.type" @change="normalizeVariableType(row)">
                    <option value="text">文本</option>
                    <option value="number">数字</option>
                    <option value="boolean">开关</option>
                    <option value="json">JSON</option>
                  </select>
                </label>
                <button type="button" class="secondary-button" :aria-label="`删除变量 ${row.name || index + 1}`" @click="variables.splice(index, 1)">删除</button>
                <label class="field variable-value">
                  <span class="field-label">变量值</span>
                  <select v-if="row.type === 'boolean'" v-model="row.raw">
                    <option value="true">开启 (true)</option>
                    <option value="false">关闭 (false)</option>
                  </select>
                  <input v-else-if="row.type === 'number'" v-model="row.raw" inputmode="decimal" placeholder="0" />
                  <textarea v-else v-model="row.raw" :rows="row.type === 'json' ? 4 : 2" :placeholder="row.type === 'json' ? '例如 [1, 2, 3]' : '输入文本'" />
                  <small v-if="parsedVariables.errors[index]" role="alert" class="field-guidance warning">{{ parsedVariables.errors[index] }}</small>
                </label>
              </div>
            </section>

            <section class="metadata-editor-panel author-editor-panel">
              <div class="metadata-editor-heading">
                <div class="metadata-heading-with-info">
                  <h3>作者署名</h3>
                  <span class="info-bubble">
                    <button type="button" class="info-bubble-button" aria-label="作者资料说明">ⓘ</button>
                    <span class="info-bubble-panel" role="tooltip">
                      角色资料库会优先显示这里填写的作者和版本。留空时，会尝试从世界书条目标题读取。
                    </span>
                  </span>
                </div>
              </div>

              <div class="metadata-field-grid author-metadata-grid">
                <label class="field">
                  <span class="field-label">作者</span>
                  <input v-model="profile.metadata.author" type="text" autocomplete="off" placeholder="例如：作者名 / 社团名" />
                </label>
                <label class="field">
                  <span class="field-label">版本 / 更新标记</span>
                  <input v-model="profile.metadata.version" type="text" autocomplete="off" placeholder="例如：v0.0.3 / 0816" />
                </label>
                <label class="field field-full">
                  <span class="field-label">作者说明</span>
                  <textarea
                    v-model="profile.metadata.authorNote"
                    rows="3"
                    placeholder="简单介绍这个角色、创作重点、版本备注或推荐阅读方式。"
                  ></textarea>
                </label>
              </div>
            </section>
            <details>
              <summary>查看写入内容 · EJS</summary>
              <button
                type="button"
                class="secondary-button"
                :class="{ 'copy-success': copyState === 'success' }"
                :disabled="!generatedCode"
                @click="copyEjs"
              >
                {{ copyState === 'success' ? '✓ 已复制' : '复制写入内容' }}
              </button>
              <pre>{{ generatedCode || '尚未生成可写入内容。' }}</pre>
            </details>
          </section>
          <template #footer>
            <div v-if="!welcome" class="save-bar">
              <div class="save-feedback" aria-live="polite">
                <button v-if="!port && nextAction && saveState !== 'error'" type="button" class="next-step" @click="goNext">{{ nextAction }}<ToolIcon name="arrow" /></button>
                <span v-else class="save-location" :title="saveTargetLabel">{{ saveTargetLabel }}</span>
                <strong v-if="saveState === 'error' || (saveState === 'success' && !dirtyDraft)" :class="saveState">{{ saveMessage }}</strong>
                <span v-else-if="galleryStep?.pendingSummary">{{ galleryStep.pendingSummary }}</span>
                <span v-else-if="dirtyDraft">{{ nextAction && !port ? saveTargetLabel : '尚未保存' }}</span>
                <span v-if="applyMessage && !dirtyDraft">{{ applyMessage }}</span>
              </div>
              <div class="save-actions" :class="{ incomplete: !port && (!profile.characterName.trim() || !hasValidProfileMedia) }">
                <button
                  class="primary-button"
                  type="button"
                  :disabled="saving || session?.blocked"
                  :title="port ? '保存角色档案并应用到当前聊天' : saveTargetLabel"
                  @click="saveToEntry"
                >
                  <ToolIcon name="save" />{{
                    saving
                      ? '正在保存…'
                      : galleryStep?.hasPendingUploadMedia ? '上传并保存'
                      : !port ? saveLabel : session?.migration
                        ? '升级、保存并立即生效'
                        : '保存并立即生效'
                  }}
                </button>
              </div>
            </div>
          </template>
        </PortraitStudio>
      </div>

      <section v-if="viewerPreviewOpen" v-dialog-focus="closeViewerPreview" tabindex="-1" class="profile-editor-viewer-preview" role="dialog" aria-modal="true" aria-label="角色卡预览">
        <header class="dialog-header profile-editor-viewer-preview-header">
          <strong>角色卡预览 · {{ profile.characterName || '未命名角色' }}</strong>
          <div class="profile-editor-viewer-preview-toolbar">
            <label class="profile-editor-viewer-preview-source-state">
              <span>预览资料</span>
              <select v-model="viewerPreviewSource" aria-label="预览资料" @change="initializeViewerPreviewScale">
                <option v-if="viewerChatData" value="chat">当前聊天</option>
                <option value="sample">示例资料</option>
                <option value="pasted">粘贴自己的 CharInfo</option>
              </select>
            </label>
            <button class="close-button" type="button" aria-label="关闭预览" @click="closeViewerPreview">×</button>
          </div>
        </header>
        <div v-if="viewerPreviewSource === 'pasted'" class="profile-editor-viewer-preview-source">
          <label class="profile-editor-viewer-preview-input">
            <span class="field-label">预览资料（完整 &lt;char_info&gt; 或纯 YAML）</span>
            <textarea
              v-model="viewerPreviewPastedText"
              rows="7"
              spellcheck="false"
              placeholder="<char_info>\n姓名: ...\n...\n</char_info>"
            ></textarea>
            <small class="field-guidance">只用于当前预览；不会写入世界书、聊天变量或执行 EJS。</small>
          </label>
        </div>
        <div ref="viewerPreviewStageRef" class="profile-editor-viewer-preview-stage">
          <div class="profile-editor-viewer-preview-frame" :style="viewerPreviewFrameStyle">
            <div ref="viewerPreviewCanvasRef" class="profile-editor-viewer-preview-canvas" :style="viewerPreviewCanvasStyle">
              <div v-if="viewerPreviewSource === 'pasted' && !viewerPreviewPastedText.trim()" class="profile-editor-viewer-preview-empty">
                粘贴完整 &lt;char_info&gt; 或纯 YAML 后，将在这里显示真实角色卡预览。
              </div>
              <ViewerApp
                v-else
                :key="viewerPreviewKey"
                :yaml-text="viewerPreviewYaml"
                :preview-data="viewerPreviewData"
                :message-id="-1"
                :light="props.themeMode === 'light' || props.themeMode === 'parchment'"
                :font-size-adjustment="props.fontSizeAdjustment"
                :debug-enabled="props.debugEnabled"
                :visual-config-override="viewerPreviewVisualOverride"
                embedded
                read-only
                preview-mode
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>
<script setup lang="ts">
import { confirmEdit } from './confirmEdit';
import ToolIcon from './web/ToolIcon.vue';
import EditorStart from './web/EditorStart.vue';
import { vDialogFocus } from '../char_info_shared/dialogFocus';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue';
import { checkWritable, fileProfile, openJson, pickJson, updatedFile, writeOriginal, type EditorFile } from './web/editorFile';

import ReadingColors from './components/ReadingColors.vue';
import FlagPicker from './components/FlagPicker.vue';
import EmblemPicker from './components/EmblemPicker.vue';
import { managerThemeClass, type CharInfoThemeMode } from '../char_info_shared/managerTheme';
import { copyTextWithDocumentSelection, copyTextWithFallback } from './clipboard';
import PortraitStudio from './components/PortraitStudio.vue';
import GalleryStep from './components/GalleryStep.vue';
import { isLocalMedia } from '../char_info_shared/localMedia';
import type { ImgbedUploadBridge } from './services/imgbedUploadBridge';
import type { createImgbedBridge } from './services/imgbedBridge';
import { type EditableGalleryImage } from './galleryEditor';
import {
  buildManagedEjsBlock,
  createEmptyProfile,
  DEFAULT_RACE_COLOR,
  DEFAULT_TIER_COLOR,
  isHttpsUrl,
  normalizeProfileMetadata,
  validateProfile,
  type CharacterProfileMetadata,
  type CharacterStorySection,
  type CharacterProfile,
} from '../char_info_shared/characterProfile';
import { isSupportedRemoteMediaUrl } from '../char_info_shared/remoteMediaUrl';
import { parseVariableRows, variableRows, type VariableRow } from '../char_info_shared/customVariables';
import ViewerApp from '../char_info_viewer/App.vue';
import {
  buildProfileEditorViewerPreviewData,
  buildProfileEditorViewerVisualOverride,
  resolveProfileEditorViewerPreviewYaml,
  type ProfileEditorViewerPreviewSource,
} from './viewerPreview';

interface EditableStorySection {
  id: number;
  title: string;
  content: string;
}

interface EditableProfileMetadata {
  author: string;
  version: string;
  authorNote: string;
  sex: string;
  race: string;
  storySections: EditableStorySection[];
}

interface EditableProfile extends Omit<CharacterProfile, 'gallery' | 'metadata'> {
  gallery: EditableGalleryImage[];
  metadata: EditableProfileMetadata;
}

type EditorPanel = 'profile' | 'gallery' | 'framing' | 'appearance' | 'more';

import { readProfile, type EditorSession } from './web/protocol';
const props = defineProps<{
  session?: EditorSession;
  port?: MessagePort;
  themeMode: CharInfoThemeMode;
  fontSizeAdjustment: number;
  debugEnabled?: boolean;
  forceMobileLayout?: boolean;
  imgbedBridge?: ReturnType<typeof createImgbedBridge>;
  imgbedUploadBridge: ImgbedUploadBridge;
}>();
const { port, session } = props;
const forceMobile = ref(props.forceMobileLayout);
const source = shallowRef<EditorFile>();
const pendingBook = shallowRef<EditorFile>();
const exporting = ref(false);
const started = ref(false);
const saveLabel = computed(() => source.value?.handle ? '保存到原文件' : source.value?.entries ? '下载世界书' : '保存到本机');
const entrySearch = ref('');
const visibleEntries = computed(() => (pendingBook.value?.entries ?? []).filter(({ key, name }) =>
  (name + ' #' + key).toLowerCase().includes(entrySearch.value.trim().toLowerCase()),
));
const saveTargetLabel = computed(() => {
  const doc = source.value;
  if (!doc) return session?.target ?? '档案保存在此浏览器';
  const entry = doc.entries?.find(item => item.key === doc.key);
  return (doc.handle ? '原文件 · ' : '副本 · ') + doc.name + (entry ? ' · ' + entry.name + ' #' + entry.key : '');
});
const galleryStep = ref<InstanceType<typeof GalleryStep> | null>(null);
const editorDialog = ref<HTMLElement | null>(null);
const panel = ref<EditorPanel>('gallery');
const profileDetails = ref<HTMLElement | null>(null);
const folioPalettes = [
  { name: '月桂', thread: '#AFCDA9', dye: '#247462' },
  { name: '鸢尾', thread: '#D7B8FF', dye: '#6747A6' },
  { name: '蔷薇', thread: '#F8ABB3', dye: '#AD354E' },
  { name: '琥珀', thread: '#F3CD84', dye: '#B07427' },
  { name: '潮汐', thread: '#8DE1EC', dye: '#1867AE' },
];
const customizeColors = ref(false);
const saving = ref(false);
const saveState = ref<'idle' | 'success' | 'error'>('idle');
const copyState = ref<'idle' | 'success'>('idle');
const saveMessage = ref('选择世界书条目后即可写入。');
const applyMessage = ref('');
const editorNotice = ref('');
let copyFeedbackTimer: number | null = null;
let editorNoticeTimer: number | null = null;
let nextImageId = 1;
let nextStorySectionId = 1;
const viewerPreviewOpen = ref(false);
const chosenPreviewSource = ref<ProfileEditorViewerPreviewSource>();
const canvasInputOpen = ref(false);
const canvasInput = ref<HTMLTextAreaElement>();
const viewerPreviewPastedText = ref('');
const viewerPreviewScale = ref(1);
const viewerPreviewMobileLayout = ref(false);
const viewerPreviewCanvasWidth = ref(1200);
const viewerPreviewCanvasHeight = ref(800);
const viewerPreviewStageRef = ref<HTMLElement | null>(null);
const viewerPreviewCanvasRef = ref<HTMLElement | null>(null);
let viewerPreviewResizeObserver: ResizeObserver | null = null;

const profile = reactive<EditableProfile>(toEditableProfile(createEmptyProfile()));
const aliasText = ref('');
const profileRevision = ref(0);
const variables = ref<VariableRow[]>([]);
const parsedVariables = computed(() => parseVariableRows(variables.value));
let originalVariables: CharacterProfile['customVariables'];
function normalizeVariableType(row: VariableRow) {
  if (row.type === 'boolean' && row.raw !== 'true') row.raw = 'false';
}

function loadVariables(value: CharacterProfile) {
  variables.value = variableRows(value.customVariables);
  originalVariables = value.customVariables;
}
function toEditableProfile(value: CharacterProfile): EditableProfile {
  return {
    ...value,
    metadata: {
      author: value.metadata?.author ?? '',
      version: value.metadata?.version ?? '',
      authorNote: value.metadata?.author_note ?? '',
      sex: value.metadata?.sex ?? '',
      race: value.metadata?.race ?? '',
      storySections: (value.metadata?.story_sections ?? []).map(section => ({
        id: nextStorySectionId++,
        title: section.title,
        content: section.content,
      })),
    },
    gallery: value.gallery.map(image => ({
      ...image,
      sources: [...image.sources],
      id: nextImageId++,
      previewSourceIndex: 0,
    })),
  };
}

function toSerializableMetadata(): CharacterProfileMetadata | undefined {
  const storySections: CharacterStorySection[] = profile.metadata.storySections.map(({ title, content }) => ({ title, content }));
  return normalizeProfileMetadata({
    author: profile.metadata.author,
    version: profile.metadata.version,
    author_note: profile.metadata.authorNote,
    sex: profile.metadata.sex,
    race: profile.metadata.race,
    story_sections: storySections,
  });
}

function toFullSerializableProfile(): CharacterProfile {
  const metadata = toSerializableMetadata();
  return {
    ...(profile.portraitFraming ? { portraitFraming: profile.portraitFraming } : {}),
    ...(profile.inkColor ? { inkColor: profile.inkColor } : {}),
    ...(profile.flagStyle ? { flagStyle: profile.flagStyle } : {}),
    ...(profile.emblem ? { emblem: profile.emblem } : {}),
    ...(variables.value.length || originalVariables ? { customVariables: parsedVariables.value.values } : {}),
    characterName: profile.characterName,
    aliases: aliasText.value.split(/\r?\n/u).map(alias => alias.trim()).filter(Boolean),
    avatarUrl: profile.avatarUrl,
    coverUrl: profile.coverUrl,
    raceColor: profile.raceColor,
    tierColor: profile.tierColor,
    entranceQuote: profile.entranceQuote,
    ...(profile.remoteGalleryUrl?.trim() ? { remoteGalleryUrl: profile.remoteGalleryUrl.trim() } : {}),
    gallery: profile.gallery.map(({ title, sources, thumbnail, viewerVisible }) => ({
      title,
      sources: [...sources],
      ...(thumbnail ? { thumbnail } : {}),
      ...(viewerVisible === false ? { viewerVisible: false } : {}),
    })),
    ...(metadata ? { metadata } : {}),
  };
}

function toSerializableProfile(): CharacterProfile {
  return toFullSerializableProfile();
}

// Keep only an in-memory comparison. Include incomplete stories, which serialization omits.
function draftSnapshot() {
  return JSON.stringify({
    ...profile,
    aliasText: aliasText.value,
    variables: variables.value,
    gallery: profile.gallery.map(({ title, sources, thumbnail, viewerVisible }) => ({ title, sources, thumbnail, viewerVisible })),
  });
}
const cleanDraft = ref(draftSnapshot());
const dirtyDraft = computed(() => !!galleryStep.value?.hasUnsavedUploads || draftSnapshot() !== cleanDraft.value);
const welcome = computed(() => !port && !started.value && !dirtyDraft.value && !profile.characterName && panel.value === 'profile');
watch([dirtyDraft, panel], () => { if (dirtyDraft.value || panel.value !== 'profile') started.value = true; });
function replaceProfile(value: CharacterProfile) {
  chosenPreviewSource.value = undefined;
  viewerPreviewPastedText.value = '';
  canvasInputOpen.value = false;
  profileRevision.value += 1;
  loadVariables(value);
  const editable = toEditableProfile(value);
  profile.characterName = editable.characterName;
  aliasText.value = (editable.aliases ?? []).join('\n');
  profile.portraitFraming = editable.portraitFraming;
  profile.avatarUrl = editable.avatarUrl;
  profile.coverUrl = editable.coverUrl;
  profile.raceColor = editable.raceColor;
  profile.tierColor = editable.tierColor;
  profile.inkColor = editable.inkColor;
  profile.emblem = editable.emblem;
  profile.flagStyle = editable.flagStyle;
  customizeColors.value = !!(editable.raceColor || editable.tierColor);
  profile.entranceQuote = editable.entranceQuote;
  profile.remoteGalleryUrl = editable.remoteGalleryUrl;
  profile.gallery.splice(0, profile.gallery.length, ...editable.gallery);
  profile.metadata.author = editable.metadata.author;
  profile.metadata.version = editable.metadata.version;
  profile.metadata.authorNote = editable.metadata.authorNote;
  profile.metadata.sex = editable.metadata.sex;
  profile.metadata.race = editable.metadata.race;
  storyAttempted.value = false;
  profile.metadata.storySections.splice(0, profile.metadata.storySections.length, ...editable.metadata.storySections);
  cleanDraft.value = draftSnapshot();
}

const hasValidProfileMedia = computed(
  () =>
    !!galleryStep.value?.hasPendingUploadMedia ||
    profile.gallery.some(image => image.sources.some(source => isSupportedRemoteMediaUrl(source))) ||
    (!!profile.remoteGalleryUrl?.trim() && isHttpsUrl(profile.remoteGalleryUrl)),
);
const canPreviewViewer = computed(() => profile.characterName.trim().length > 0 && !galleryStep.value?.galleryBlock);
const nextAction = computed(() => !profile.characterName.trim() ? '填写角色姓名' : !hasValidProfileMedia.value && panel.value !== 'gallery' ? '到图库添加主立绘' : '');
function goNext() {
  started.value = true;
  if (!profile.characterName.trim()) void editCanvasText('name');
  else panel.value = 'gallery';
}
const studioImages = computed(() => {
  const remote = galleryStep.value?.remoteImages ?? [];
  return [...remote, ...profile.gallery].flatMap(image => {
    const sources = image.sources.map(url => url.trim()).filter(Boolean);
    if (image.viewerVisible === false || !sources.length || (!isLocalMedia(sources[0]) && !isSupportedRemoteMediaUrl(sources[0]))) return [];
    return [{ title: image.title, sources, thumbnail: image.thumbnail }];
  });
});
watch(studioImages, () => {
  if (saving.value || !profile.portraitFraming) return;
  for (const url of Object.keys(profile.portraitFraming)) {
    if (url.startsWith('blob:') && !isLocalMedia(url)) delete profile.portraitFraming[url];
  }
  if (!Object.keys(profile.portraitFraming).length) profile.portraitFraming = undefined;
});
const viewerPreviewProfile = computed(() => {
  const value = toFullSerializableProfile();
  if (galleryStep.value?.hasUnsavedUploads) {
    delete value.remoteGalleryUrl;
    value.gallery = [...galleryStep.value.remoteImages, ...value.gallery];
  }
  return value;
});
const viewerChatData = computed(() => session?.chat && profile.characterName === session.profile.characterName ? session.chat : undefined);
const viewerPreviewSource = computed<ProfileEditorViewerPreviewSource>({
  get() {
    if (chosenPreviewSource.value === 'pasted') return 'pasted';
    if (chosenPreviewSource.value === 'sample' || !viewerChatData.value) return 'sample';
    return chosenPreviewSource.value ?? (!session?.chat ? 'sample' : 'chat');
  },
  set(value) { chosenPreviewSource.value = value; },
});
async function toggleCanvasInput() {
  canvasInputOpen.value = !canvasInputOpen.value;
  if (!canvasInputOpen.value) return;
  viewerPreviewSource.value = 'pasted';
  await nextTick();
  canvasInput.value?.closest('.properties')?.scrollTo(0, 0);
  canvasInput.value?.focus({ preventScroll: true });
}
const viewerPreviewData = computed(() => {
  if (viewerPreviewSource.value === 'chat') return viewerChatData.value;
  if (viewerPreviewSource.value === 'sample' || !viewerPreviewYaml.value) return buildProfileEditorViewerPreviewData(viewerPreviewProfile.value);
  return undefined;
});
const viewerPreviewYaml = computed(() =>
  viewerPreviewSource.value === 'pasted' ? resolveProfileEditorViewerPreviewYaml(viewerPreviewProfile.value, 'pasted', viewerPreviewPastedText.value) : '',
);
const viewerPreviewVisualOverride = computed(() => buildProfileEditorViewerVisualOverride(viewerPreviewProfile.value));
const viewerPreviewKey = computed(
  () => `${profile.characterName.trim()}:${viewerPreviewSource.value}`,
);
const viewerPreviewFrameStyle = computed(() =>
  viewerPreviewMobileLayout.value
    ? { width: '100%', height: 'auto' }
    : {
        width: `${Math.max(1, viewerPreviewCanvasWidth.value * viewerPreviewScale.value)}px`,
        height: `${Math.max(1, viewerPreviewCanvasHeight.value * viewerPreviewScale.value)}px`,
      },
);
const viewerPreviewCanvasStyle = computed(() =>
  viewerPreviewMobileLayout.value
    ? { width: '100%', transform: 'none' }
    : {
        transform: `scale(${viewerPreviewScale.value})`,
      },
);
const storyPanel = ref<HTMLElement | null>(null);
const storyAttempted = ref(false);
const incompleteStory = computed(() => profile.metadata.storySections.some(section => !section.title.trim() || !section.content.trim()));
const validationErrors = computed(() => [
  ...(galleryStep.value?.galleryBlock ? [galleryStep.value.galleryBlock] : []),
  ...(incompleteStory.value ? ['请补全故事段落的标题和内容，或删除未完成的段落。'] : []),
  ...parsedVariables.value.errors.filter(Boolean),
  ...new Set(
    validateProfile(toFullSerializableProfile(), {
      pendingRemoteUpload: !!galleryStep.value?.hasPendingUploadMedia,
    }),
  ),
]);

const generatedCode = computed(() => {
  if (validationErrors.value.length > 0 || galleryStep.value?.hasUnsavedUploads) return '';
  try {
    return buildManagedEjsBlock(toSerializableProfile());
  } catch {
    return '';
  }
});

function onCustomizeColorsChange() {
  if (customizeColors.value) {
    profile.raceColor ||= DEFAULT_RACE_COLOR;
    profile.tierColor ||= DEFAULT_TIER_COLOR;
    return;
  }
  profile.raceColor = '';
  profile.tierColor = '';
  profile.inkColor = undefined;
}

function isNarrowViewport(): boolean {
  return editorDialog.value?.ownerDocument.defaultView?.matchMedia('(max-width: 900px)').matches ?? false;
}

function updateViewerPreviewScale() {
  const stage = viewerPreviewStageRef.value;
  const canvas = viewerPreviewCanvasRef.value;
  if (!stage || !canvas) return;

  const stageStyle = window.getComputedStyle(stage);
  const horizontalPadding = parseFloat(stageStyle.paddingLeft) + parseFloat(stageStyle.paddingRight);
  const verticalPadding = parseFloat(stageStyle.paddingTop) + parseFloat(stageStyle.paddingBottom);
  const availableWidth = Math.max(1, stage.clientWidth - horizontalPadding);
  const availableHeight = Math.max(1, stage.clientHeight - verticalPadding);
  const mobileLayout = isNarrowViewport();

  viewerPreviewMobileLayout.value = mobileLayout;
  if (mobileLayout) {
    viewerPreviewScale.value = 1;
    viewerPreviewCanvasWidth.value = availableWidth;
    viewerPreviewCanvasHeight.value = Math.max(1, canvas.scrollHeight, canvas.offsetHeight);
    return;
  }

  const naturalWidth = Math.max(1, canvas.scrollWidth, canvas.offsetWidth);
  const naturalHeight = Math.max(1, canvas.scrollHeight, canvas.offsetHeight);

  viewerPreviewCanvasWidth.value = naturalWidth;
  viewerPreviewCanvasHeight.value = naturalHeight;

  const nextScale = Math.min(1, availableWidth / naturalWidth, availableHeight / naturalHeight);
  viewerPreviewScale.value = Number.isFinite(nextScale) ? Math.max(0.1, nextScale) : 1;
}

async function initializeViewerPreviewScale() {
  await nextTick();
  viewerPreviewResizeObserver?.disconnect();
  const stage = viewerPreviewStageRef.value;
  const canvas = viewerPreviewCanvasRef.value;
  if (!stage || !canvas) return;

  viewerPreviewResizeObserver = new ResizeObserver(() => updateViewerPreviewScale());
  viewerPreviewResizeObserver.observe(stage);
  viewerPreviewResizeObserver.observe(canvas);
  updateViewerPreviewScale();
}

async function openViewerPreview() {
  if (!canPreviewViewer.value) return;
  viewerPreviewOpen.value = true;
  void initializeViewerPreviewScale();
}

function closeViewerPreview() {
  viewerPreviewResizeObserver?.disconnect();
  viewerPreviewResizeObserver = null;
  viewerPreviewOpen.value = false;
  void nextTick(() => editorDialog.value?.querySelector<HTMLElement>('.viewer-preview-trigger')?.focus());
}

function showEditorNotice(message: string) {
  editorNotice.value = message;
  if (editorNoticeTimer !== null) window.clearTimeout(editorNoticeTimer);
  editorNoticeTimer = window.setTimeout(() => {
    editorNotice.value = '';
    editorNoticeTimer = null;
  }, 3600);
}

async function editCanvasText(field: 'name' | 'quote') {
  panel.value = 'profile';
  await nextTick();
  const input = profileDetails.value?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    field === 'name' ? 'input[required]' : '.presentation-editor-panel textarea',
  );
  input?.focus();
  input?.select();
}

async function addVariable() {
  variables.value.push({ name: '', type: 'text', raw: '' });
  await nextTick();
  editorDialog.value?.querySelector<HTMLInputElement>('.variable-row:last-child input')?.focus();
}
async function addStorySection() {
  profile.metadata.storySections.push({
    id: nextStorySectionId++,
    title: '',
    content: '',
  });
  await nextTick();
  storyPanel.value?.querySelector<HTMLInputElement>('.story-section-card:last-child input')?.focus();
}

function removeStorySection(index: number) {
  profile.metadata.storySections.splice(index, 1);
}

function moveStorySection(index: number, offset: -1 | 1) {
  const targetIndex = index + offset;
  if (targetIndex < 0 || targetIndex >= profile.metadata.storySections.length) return;
  const [section] = profile.metadata.storySections.splice(index, 1);
  profile.metadata.storySections.splice(targetIndex, 0, section);
}

async function copyEjs() {
  if (!generatedCode.value) return;
  try {
    await copyTextWithFallback(generatedCode.value, {
      writeText: text => navigator.clipboard.writeText(text),
      fallbackCopy: copyTextWithDocumentSelection,
    });
    copyState.value = 'success';
    if (copyFeedbackTimer !== null) window.clearTimeout(copyFeedbackTimer);
    copyFeedbackTimer = window.setTimeout(() => {
      copyState.value = 'idle';
      copyFeedbackTimer = null;
    }, 1800);
  } catch {
    copyState.value = 'idle';
    showEditorNotice('浏览器阻止了自动复制，请展开上方内容后手动复制，或直接保存。');
  }
}

let preflightReply: ((result: { ok: boolean; message: string; token?: string }) => void) | undefined;
function confirmUpload(characterName: string) {
  if (!session?.uploadPreflight) throw new Error('请更新酒馆脚本并刷新酒馆，再使用本地上传。');
  return new Promise<string>((resolve, reject) => {
    preflightReply = result => {
      preflightReply = undefined;
      if (result.ok && result.token) resolve(result.token);
      else reject(new Error(result.message || '未能确认酒馆保存位置。'));
    };
    port?.postMessage({ type: 'preflight', characterName });
  });
}

async function saveToEntry() {
  if (saving.value || session?.blocked) return;
  if (!profile.characterName.trim()) {
    showEditorNotice('请先填写角色全名。');
    await editCanvasText('name');
    return;
  }
  if (incompleteStory.value) {
    panel.value = 'profile';
    storyAttempted.value = true;
    await nextTick();
    storyPanel.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  const invalidVariable = parsedVariables.value.errors.findIndex(Boolean);
  if (invalidVariable !== -1) {
    panel.value = 'more';
    await nextTick();
    editorDialog.value?.querySelectorAll('.variable-row')[invalidVariable]?.querySelector('input')?.focus();
    return;
  }
  if (!hasValidProfileMedia.value || galleryStep.value?.galleryBlock) {
    panel.value = 'gallery';
    await nextTick();
    await galleryStep.value?.reportMissingMedia();
    return;
  }
  if (validationErrors.value.length) {
    showEditorNotice(validationErrors.value[0]);
    return;
  }
  saving.value = true;
  saveState.value = 'idle';
  let waitingForHost = false;
  try {
    const name = profile.characterName.trim();
    const key = prefix + name;
    const target = source.value;
    if (target?.handle) await checkWritable(target);
    const previous = port || target ? null : localStorage.getItem(key);
    if (previous !== null && previous !== opened && !confirm(`覆盖本机已有的「${name}」档案？`)) return;
    let token: string | undefined;
    const step = galleryStep.value;
    if (step?.hasUnsavedUploads) {
      panel.value = 'gallery';
      step.showUploads();
      await nextTick();
      await step.requireConnection();
      if (port) token = await confirmUpload(name);
      const remap = await step.saveUploads();
      if (!remap) throw new Error('图库未保存，请检查后重试。');
      if (profile.portraitFraming) {
        profile.portraitFraming = Object.fromEntries(Object.entries(profile.portraitFraming)
          .map(([url, frame]) => [remap.get(url) ?? url, frame] as const)
          .filter(([url]) => !url.startsWith('blob:')));
      }
      await nextTick();
    }
    const value = readProfile(toFullSerializableProfile());
    if (port) {
      submitted = draftSnapshot();
      port.postMessage({ type: 'save', profile: JSON.parse(JSON.stringify(value)), token });
      waitingForHost = true;
    } else if (target) {
      const next = updatedFile(target, value);
      if (target.handle) await writeOriginal(target, next);
      else downloadJson(next.raw, copyName(target.name));
      source.value = next;
      cleanDraft.value = draftSnapshot();
      saveState.value = 'success';
      saveMessage.value = target.handle ? '已写入并核对原文件' : '已请求下载世界书副本';
    } else {
      if (localStorage.getItem(key) !== previous) throw new Error('本机同名档案刚刚有改动，请核对后再保存。');
      const text = JSON.stringify(value);
      localStorage.setItem(key, text);
      opened = text;
      cleanDraft.value = draftSnapshot();
      saveState.value = 'success';
      saveMessage.value = `已保存「${value.characterName}」`;
      refreshNames();
    }
  } catch (error) {
    saveState.value = 'error';
    saveMessage.value = message(error);
    showEditorNotice(saveMessage.value);
  } finally {
    if (!waitingForHost) saving.value = false;
  }
}
const files = ref<HTMLDialogElement>();
const picker = ref<HTMLInputElement>();
const names = ref<string[]>([]);
const fileError = ref('');
const prefix = 'charinfo:editor:v1:';
let opened: string | null = null;
let submitted = '';
const message = (error: unknown) => error instanceof Error ? error.message : '操作未完成';
function refreshNames() {
  if (port) return;
  try {
    names.value = Object.keys(localStorage).filter(key => key.startsWith(prefix)).map(key => key.slice(prefix.length)).sort();
  } catch { fileError.value = '浏览器不允许本机存储，请导出 JSON 文件。'; }
}
async function loadFile(value: CharacterProfile, original: string | null, document?: EditorFile) {
  if (saving.value || (dirtyDraft.value && !(await confirmEdit('放弃当前未保存的修改？')))) return;
  replaceProfile(value);
  started.value = true;
  source.value = document;
  if (original === null && value.characterName && !document?.handle) cleanDraft.value = '';
  opened = original;
  saveState.value = 'idle';
  fileError.value = '';
  files.value?.close();
  panel.value = 'profile';
  if (!value.characterName) await editCanvasText('name');
}
function openLocal(name?: string) {
  if (port) return;
  try {
    if (!name) return loadFile(createEmptyProfile(), null);
    const text = localStorage.getItem(prefix + name);
    if (!text) throw new Error('未找到本机档案。');
    loadFile(readProfile(JSON.parse(text)), text);
  } catch (error) { fileError.value = message(error); }
}
function removeLocal(name: string) {
  if (port || !confirm(`删除本机的「${name}」？此操作无法撤销。`)) return;
  try {
    localStorage.removeItem(prefix + name);
    if (profile.characterName === name) cleanDraft.value = '';
    refreshNames();
  } catch (error) { fileError.value = message(error); }
}
function resetSelection() {
  exporting.value = false;
  pendingBook.value = undefined;
  entrySearch.value = '';
  fileError.value = '';
}
function dismissBackdrop(event: MouseEvent) {
  const box = files.value?.getBoundingClientRect();
  if (box && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) files.value?.close();
}
function startImport() {
  picker.value?.click();
}
function startOpen() {
  if (saving.value || port) return;
  if (pickJson) void openOriginal();
  else startImport();
}
function showExport() {
  exporting.value = true;
  files.value?.showModal();
}
function switchEntry() {
  pendingBook.value = source.value;
  if (!files.value?.open) files.value?.showModal();
}
async function saveFromMenu() {
  files.value?.close();
  await saveToEntry();
}
watch(pendingBook, async book => {
  if (!book) return;
  await nextTick();
  files.value?.querySelector<HTMLInputElement>('.entry-search')?.focus();
});
async function selectEntry(key: string) {
  if (!pendingBook.value) return;
  const selected = { ...pendingBook.value, key };
  try { await loadFile(fileProfile(selected), null, selected); }
  catch (error) { fileError.value = message(error); }
}
async function openOriginal() {
  if (port || !pickJson) return;
  try {
    const [handle] = await pickJson({ types: [{ description: '世界书或角色档案', accept: { 'application/json': ['.json'] } }] });
    if (!files.value?.open) files.value?.showModal();
    await acceptFile(await openJson(await handle.getFile(), handle));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    if (!files.value?.open) files.value?.showModal();
    fileError.value = message(error);
  }
}
async function acceptFile(doc: EditorFile) {
  if (!files.value?.open) return;
  fileError.value = '';
  if (doc.entries) {
    if (port) throw new Error('请在独立网页中打开世界书，或导入角色档案 JSON。');
    pendingBook.value = doc;
  } else await loadFile(fileProfile(doc), null, doc.handle ? doc : undefined);
}
async function importFile() {
  const file = picker.value?.files?.[0];
  if (!file || !picker.value) return;
  picker.value.value = '';
  if (!files.value?.open) files.value?.showModal();
  try {
    await acceptFile(await openJson(file));
  } catch (error) { fileError.value = `导入失败。${message(error)}`; }
}
const copyName = (name: string) => name.replace(/\.json$/i, '') + '.copy.json';
function downloadJson(text: string, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function exportFile(book = false) {
  try {
    if (validationErrors.value.length || galleryStep.value?.hasUnsavedUploads) throw new Error(validationErrors.value[0] || '请先保存档案，再导出包含图库更改的 JSON。');
    const value = readProfile(toFullSerializableProfile());
    const text = JSON.stringify({ format: 'char-info-profile', version: 1, profile: value }, null, 2);
    if (book && source.value?.entries) downloadJson(updatedFile(source.value, value).raw, copyName(source.value.name));
    else downloadJson(text, `${value.characterName}.charinfo.json`);
    files.value?.close();
  } catch (error) { fileError.value = message(error); }
}
function leave(type: 'change' | 'back' | 'close') {
  if (!saving.value) port?.postMessage({ type, dirty: dirtyDraft.value });
}
function onEscape() {
  if (viewerPreviewOpen.value) closeViewerPreview();
  else if (port) leave('back');
  else if (canvasInputOpen.value) canvasInputOpen.value = false;
}
function saveShortcut(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || !['o','s'].includes(event.key.toLowerCase())) return;
  event.preventDefault();
  if (event.repeat || event.isComposing || files.value?.open || viewerPreviewOpen.value) return;
  if (event.key.toLowerCase() === 'o') startOpen();
  else void saveToEntry();
}
function warn(event: BeforeUnloadEvent) {
  if (!dirtyDraft.value && !saving.value) return;
  event.preventDefault();
  event.returnValue = true;
}
watch(dirtyDraft, dirty => port?.postMessage({ type: 'dirty', dirty }), { flush: 'sync' });
watch(viewerPreviewSource, () => { if (viewerPreviewOpen.value) void nextTick(updateViewerPreviewScale); });
onMounted(() => {
  if (port && session) {
    port.onmessage = ({ data }) => {
      if (data?.type === 'preflight-result') preflightReply?.(data);
      if (data?.type === 'layout') forceMobile.value = !!data.mobile;
      if (data?.type !== 'result' || !saving.value) return;
      saving.value = false;
      saveState.value = data.ok ? 'success' : 'error';
      saveMessage.value = data.message;
      if (data.ok) cleanDraft.value = submitted;
    };
    replaceProfile(session.profile);
    port.postMessage({ type: 'mounted' });
  } else {
    refreshNames();
    window.addEventListener('beforeunload', warn);
    window.addEventListener('keydown', saveShortcut);
  }
  panel.value = profile.characterName ? 'gallery' : 'profile';
  if (port) void nextTick(() => editorDialog.value?.querySelector<HTMLElement>('.panel-tabs [aria-pressed="true"]')?.focus({ preventScroll: true }));
});
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', warn);
  window.removeEventListener('keydown', saveShortcut);
  viewerPreviewResizeObserver?.disconnect();
  if (copyFeedbackTimer !== null) clearTimeout(copyFeedbackTimer);
  if (editorNoticeTimer !== null) clearTimeout(editorNoticeTimer);
});
</script>
<style scoped lang="scss" src="./editor.scss"></style>
<style scoped>
.web-editor { padding: 0; background: var(--bg); }
.web-editor .manager-dialog.workspace { width: 100%; max-width: none; height: 100%; max-height: none; border-radius: 0; }
.web-editor .manager-dialog.workspace > .editor-toolbar {
  display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:14px;
  padding:9px 16px; background:var(--ci-header); min-width:0;
}
.editor-toolbar .file-tools, .editor-toolbar .header-actions { display:flex; align-items:center; gap:3px; }
.editor-toolbar .header-actions { justify-self:end; }
.editor-toolbar button:not(.close-button), .site-home, .file-commands button, .remove-local, .next-step {
  display:inline-flex; align-items:center; gap:7px; padding:8px 10px; border-radius:7px; min-height:38px;
  font-family:inherit; font-size:14px; font-weight:600; line-height:1.35;
  background:transparent; color:var(--text-secondary); border:1px solid transparent; white-space:nowrap; cursor:pointer; text-decoration:none;
}
.editor-toolbar button.file-trigger { color:var(--text); background:var(--surface-soft); font-size:15px; }
.file-trigger svg:last-child { width:13px; }
.editor-toolbar button:hover:not(:disabled), .site-home:hover, .file-commands button:hover, .next-step:hover { background:var(--primary-soft); color:var(--primary); }
.editor-toolbar button:disabled { opacity:.52; cursor:default; }
.editor-toolbar h1#manager-title { margin:0; font-size:16px; font-weight:650; text-align:center; max-width:26vw; }
.editor-toolbar h1 span { color:var(--warning); font-size:12px; }
.editor-toolbar .viewer-preview-trigger:not(:disabled) { border-color:var(--border-strong); color:var(--text); }
.web-editor .file-dialog { width:min(450px,94vw); max-height:84dvh; padding:18px; box-shadow:0 14px 50px rgb(0 0 0 / 25%); }
.web-editor .file-menu { position:fixed; inset:55px auto auto 12px; margin:0; width:min(365px,calc(100vw - 24px)); padding:12px; max-height:calc(100dvh - 74px); border-radius:12px; }
.file-menu::backdrop { background:rgb(0 0 0 / 18%); }
.file-menu .file-heading { padding-left:10px; }
.file-menu .file-heading h2,.file-menu h3 { color:var(--text-muted); font-size:13px; font-weight:600; }
.file-menu h3 { margin:12px 10px 6px; }
.file-commands { display:grid; gap:2px; margin-top:6px; }
.file-menu .exports { border-top:1px solid var(--border); padding-top:6px; }
.file-commands button { text-align:left; white-space:normal; gap:13px; color:var(--text); font-size:15px; }
.file-commands svg { flex-shrink:0; color:var(--primary); }
.file-commands small { display:block; color:var(--text-muted); font-size:13px; margin-top:3px; font-weight:400; }
.file-commands kbd { margin-left:auto; font:12px/1.2 system-ui; color:var(--text-muted); }
.remove-local { color:var(--danger); }
.remove-local:hover { background:var(--danger-soft); }
.save-feedback .next-step { color:var(--primary); padding:2px 0; min-height:28px; white-space:normal; text-align:left; }
.save-actions .primary-button { display:inline-flex; align-items:center; gap:8px; }
.save-actions.incomplete .primary-button { color:var(--text-secondary); background:transparent; border-color:var(--border-strong); }
.save-actions.incomplete .primary-button:not(:disabled):hover { background:var(--primary-soft); color:var(--primary); }
.save-actions .primary-button:disabled { color:var(--text-muted); background:var(--surface-soft); border-color:transparent; }
.web-editor .workspace .save-bar { border-top:1px solid var(--border); background:var(--ci-header); }
.web-editor .workspace .save-feedback { min-width:0; align-items:flex-start; gap:2px; }
.web-editor .workspace .save-feedback > span { max-width:100%; font-size:13px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.web-editor .workspace .save-feedback .error { font-size:13px; }
.section-hint { margin:5px 0 0; font-size:13px; line-height:1.5; color:var(--text-muted); }
.web-editor .workspace :is(#profile-fields, #extra-fields, #appearance-fields) h3 { margin:0; font-size:18px; font-weight:700; }
.web-editor .workspace :is(#profile-fields, #extra-fields) .field-label { color:var(--text-secondary); font-size:14px; font-weight:600; }
.web-editor .workspace :is(#profile-fields, #extra-fields) .field :is(input,textarea,select) { font-size:15px; border-radius:8px; padding:9px 11px; }
.web-editor .workspace :is(#profile-fields,#extra-fields) .field-guidance:not(.warning), .web-editor .workspace .story-editor-empty { font-size:13px; color:var(--text-muted); line-height:1.55; }
.web-editor .workspace :is(#profile-fields,#extra-fields) .story-editor-heading .secondary-button { color:var(--primary); background:transparent; padding:6px 8px; min-height:34px; font-size:14px; border-color:transparent; }
.web-editor .workspace :is(#profile-fields,#extra-fields) .story-editor-heading .secondary-button:hover { background:var(--primary-soft); }
.web-editor .workspace .basic-profile-panel .metadata-field-grid, .web-editor .workspace .author-metadata-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.basic-profile-panel .field:is(:first-child,:nth-child(3)) { grid-column:1/-1; }
.basic-profile-panel .field:nth-child(3) { grid-row:3; }
.appearance-settings .color-custom-toggle { margin-top:12px; }
.appearance-settings .folio-palettes { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:6px; }
.appearance-settings .folio-palettes button { flex-direction:column; padding:8px 2px; gap:4px; font-size:13px; }
.appearance-settings .folio-palettes button span { width:30px; height:24px; border-radius:6px; }
@media(min-width:380px) {
  .web-editor .workspace .appearance-settings .color-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
  .appearance-settings .color-control { grid-template-columns:38px minmax(0,1fr); gap:5px; }
  .appearance-settings .color-control input { min-width:0; width:100%; padding:6px; font-size:14px; }
}
.web-editor .profile-editor-viewer-preview-header .profile-editor-viewer-preview-toolbar { justify-content:space-between; }
.web-editor .workspace #extra-fields { display:flex; flex-direction:column; }
.web-editor .workspace #extra-fields .author-editor-panel { order:-1; margin:0 0 18px; padding:0 0 18px; border-top:0; border-bottom:1px solid var(--border); }
.web-editor #extra-fields .variable-row > button { color:var(--danger); background:transparent; }
.web-editor #extra-fields summary { color:var(--text-secondary); font-size:14px; }
.web-editor :is(button,a,input,textarea,summary,select):focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
@media(max-width:1130px) {
  .editor-toolbar .file-tools .quick-new { display:none; }
  .editor-toolbar .file-tools button:not(.file-trigger) svg { display:none; }
  .editor-toolbar .file-tools button:not(.file-trigger) { padding-inline:7px; }
}
@media(max-width:900px) {
  .web-editor .manager-dialog.workspace > .editor-toolbar { grid-template-columns:auto 1fr auto; gap:5px; padding:max(5px,env(safe-area-inset-top)) 8px 5px; }
  .editor-toolbar h1#manager-title { max-width:none; font-size:14px; }
  .editor-toolbar button:not(.close-button), .editor-toolbar .site-home { padding:6px; gap:4px; }
  .editor-toolbar .viewer-preview-trigger span { display:none; }
  .web-editor .file-menu { top:49px; }
}
@media(max-width:640px) {
  .editor-toolbar.embedded .file-tools .quick-import { display:none; }
  .editor-toolbar.with-book h1#manager-title { position:absolute; clip-path:inset(50%); width:1px; }
  .web-editor .manager-dialog.workspace > .editor-toolbar.with-book { display:flex; justify-content:space-between; }
  .editor-toolbar .file-tools button:not(.file-trigger) svg, .editor-toolbar .switch-entry svg, .editor-toolbar .file-trigger svg:first-child { display:none; }
  .editor-toolbar .header-actions .change-source { font-size:13px; }
  .editor-toolbar .header-actions,.editor-toolbar .file-tools { gap:0; }
  .editor-toolbar .header-actions .site-home { margin-left:3px; }
  .web-editor .workspace .save-feedback > span { font-size:12px; }
}
@media(max-width:440px) {
  .web-editor .manager-dialog.workspace > .editor-toolbar { display:flex; justify-content:space-between; }
  .editor-toolbar h1#manager-title { position:absolute; width:1px; height:1px; clip-path:inset(50%); }
}
@media(max-width:355px) {
  .editor-toolbar.with-book .header-actions .site-home, .editor-toolbar.embedded .file-tools .quick-export, .editor-toolbar.with-book .file-tools .quick-import { display:none; }
  .save-actions svg { display:none; }
}
.file-dialog { width: min(460px, 94vw); max-height: 85dvh; color: var(--text); background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 20px; }
.file-dialog::backdrop { background: #080b14a3; }
.file-heading { display: flex; justify-content: space-between; align-items: center; }
.file-heading h2 { margin: 0; font-size: 19px; }
.file-dialog p { font-size: 15px; line-height: 1.6; }
.file-dialog { overflow-wrap: anywhere; }
.file-dialog .entry-search, .file-dialog .open-original, .file-dialog .book-export { width: 100%; margin-top: 10px; }
.file-dialog .entry-search { padding: 10px; color: inherit; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; }
.entry-list { display: grid; gap: 6px; max-height: 38dvh; overflow: auto; padding: 3px; margin: 10px 0; }
.entry-list .secondary-button { white-space: normal; text-align: left; justify-content: flex-start; min-width: 0; height: auto; padding: 10px; }
.file-dialog [role="alert"] { color: var(--danger, currentColor); }
.file-actions, .local-row { display: flex; gap: 8px; margin-top: 10px; }
.file-actions button, .local-row button:first-child { flex: 1; overflow-wrap: anywhere; white-space: normal; }
@media (max-width: 560px) {
  .web-editor .header-title { gap: 4px; }
  .web-editor .manager-dialog.workspace .header-actions { flex-wrap: nowrap; }
  .web-editor .site-home { padding: 4px; }
  .web-editor .header-title:has(.header-back-button) h1 { display: none; }
  .web-editor .manager-dialog.workspace .header-actions .secondary-button { padding-inline: 6px; }
}
@media (max-width: 359px) { .web-editor .header-title:has(a) #manager-title { font-size: 14px; } }
</style>
