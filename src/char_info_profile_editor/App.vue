<template>
  <div class="manager-root" :class="managerThemeClass(props.themeMode)">
    <button class="backdrop" type="button" aria-label="关闭管理器" @click="requestClose"></button>

    <div v-if="editorNotice" class="editor-notice" role="alert" aria-live="assertive">
      {{ editorNotice }}
    </div>

    <main
      ref="editorDialog"
      v-dialog-focus="onEscape"
      tabindex="-1"
      class="manager-dialog"
      :class="{ onboarding: !proMode, workspace: proMode && editing }"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="modeSelection ? 'manager-title mode-question' : 'manager-title'"
    >
      <dialog ref="versionDialog" class="version-dialog" aria-labelledby="version-title" @keydown.esc.stop>
        <h2 id="version-title">检测到 v{{ blockedVersion }} 角色档案</h2>
        <p>当前管理库支持 {{ PROFILE_FORMAT_RANGE }}。为保留新版资料，已暂停保存这个角色的档案。请更新 CharInfo Manager 后再编辑。</p>
        <p v-if="updateResult" role="status">{{ updateResult }}</p>
        <p v-else-if="!props.onCheckUpdate">请前往「查看器设置 → 更新」检查更新。</p>
        <div class="version-actions">
          <button type="button" class="secondary-button" @click="versionDialog?.close()">知道了</button>
          <button v-if="props.onCheckUpdate" type="button" class="primary-button" :disabled="checkingUpdate" @click="checkUpdate">
            {{ checkingUpdate ? '正在检查…' : '检查更新' }}
          </button>
        </div>
      </dialog>

      <header v-if="!editing" class="dialog-header">
        <div class="header-title">
          <button
            v-if="editorMode"
            class="header-back-button"
            type="button"
            aria-label="返回模式选择"
            @click="returnToModeSelection"
          >
            ←
          </button>
          <div class="header-title-copy">
            <h1 id="manager-title">角色档案编辑器</h1>
            <span v-if="editorMode" class="phase-badge">
              {{ flashMode ? '快速建立' : editing ? profile.characterName || '未命名角色' : '完整编辑' }}
            </span>
          </div>
        </div>

        <div class="header-actions">
          <button
            v-if="modeSelection && props.onReturnToLibrary"
            class="secondary-button return-library-button"
            type="button"
            @click="props.onReturnToLibrary"
          >
            ← 返回角色资料库
          </button>
          <button class="close-button" type="button" aria-label="关闭" @click="requestClose">×</button>
        </div>
      </header>
      <button v-if="blockedVersion" class="version-warning" type="button" @click="versionDialog?.showModal()">
        档案 v{{ blockedVersion }} 超出支持范围 {{ PROFILE_FORMAT_RANGE }}，已暂停保存 · 查看详情
      </button>

      <div
        class="dialog-body"
        :class="{ 'mode-selection-body': modeSelection, 'flash-mode': flashMode, 'pro-mode': proMode }"
      >
        <section v-if="modeSelection" class="mode-selection">
          <div class="mode-selection-hero">
            <NameFrame :rank="3" />
            <h2 id="mode-question">{{ editorContextName ? `编辑「${editorContextName}」` : '选择建档方式' }}</h2>
            <p>{{ editorContextDescription }}</p>
          </div>
          <div class="mode-choice-grid">
            <button class="mode-choice-card flash" type="button" :disabled="hasInitialWorldbookTarget && loadingWorldbooks" @click="selectEditorMode('flash')">
              <ModeIllustration quick />
              <strong>快速建立</strong>
              <small>只加一张立绘，其他设置自动完成。</small>
              <span class="mode-choice-action">新手推荐 · 3 步完成 <span aria-hidden="true">→</span></span>
            </button>
            <button class="mode-choice-card pro" type="button" :disabled="hasInitialWorldbookTarget && loadingWorldbooks" @click="selectEditorMode('pro')">
              <ModeIllustration />
              <strong>完整编辑</strong>
              <small>用 ImgBed 在线画布编辑当前角色的资料和立绘。</small>
              <span class="mode-choice-action">{{ IMG_BED_ORIGIN === IMGBED_SITES.staging ? '测试站' : '正式站' }} · 进入画布 <span aria-hidden="true">→</span></span>
            </button>
          </div>
          <div class="mode-footnote"><span>支持档案格式 {{ PROFILE_FORMAT_RANGE }}</span></div>
        </section>

        <form v-else-if="flashMode" class="flash-mode-editor" novalidate @submit.prevent="saveFlashProfile">
          <div class="flash-mode-gallery flash-onboarding">
            <div class="flash-progress">
              <span class="flash-step-count" role="status">第 {{ flashStep }} 步，共 3 步</span>
              <ol aria-label="快速建立步骤">
                <li
                  v-for="(label, index) in ['选择角色', '添加立绘', '确认保存']" :key="label"
                  :aria-current="flashStep === index + 1 ? 'step' : undefined" :class="{ complete: flashStep > index + 1 }">
                  <span>{{ flashStep > index + 1 ? '✓' : index + 1 }}</span>{{ label }}
                </li>
              </ol>
            </div>

            <section v-if="flashStep === 1" class="flash-tutorial-step">
              <div class="flash-mode-heading">
                <h2>选择角色</h2>
                <p>以下三种方式任选一种。要修改已有条目，请选「从世界书找」。</p>
              </div>

              <div class="flash-source-grid" role="radiogroup" aria-label="角色来源，三选一">
                <label v-for="source in characterSources" :key="source.id" :class="{ active: flashSource === source.id }">
                  <input type="radio" name="character-source" :value="source.id" :checked="flashSource === source.id" @change="chooseCharacterSource(source.id)" />
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="source.path" /></svg>
                  <strong>{{ source.label }}</strong>
                </label>
              </div>

              <div v-if="flashSource === 'worldbook'" class="flash-source-panel">
                <p v-if="loadingWorldbooks || loadingEntries" role="status">正在读取世界书…</p>
                <p v-else-if="loadError" class="field-error" role="alert">{{ loadError }}</p>
                <p v-else-if="selectedWorldbookName && !filteredEntries.length">这本世界书没有可选条目，可以直接填名。</p>
                <p v-if="writeBlocked && selectedEntry && !blockedVersion" role="alert">{{ entryStateDescription }}</p>
                <label class="flash-mode-url-field">
                  <span>世界书</span>
                  <select v-model="selectedWorldbookName" :disabled="loadingWorldbooks || worldbooks.length === 0">
                    <option value="">选择世界书</option>
                    <option v-for="worldbook in worldbooks" :key="worldbook" :value="worldbook">{{ worldbook }}</option>
                  </select>
                </label>
                <label class="flash-mode-url-field">
                  <span>角色条目</span>
                  <select v-model.number="selectedEntryUid" :disabled="loadingEntries || !selectedWorldbookName">
                    <option :value="null">选择角色条目</option>
                    <option v-for="entry in filteredEntries" :key="entry.uid" :value="entry.uid">
                      {{ entry.name || `未命名条目 #${entry.uid}` }}
                    </option>
                  </select>
                </label>
              </div>

              <div v-else-if="flashSource === 'current-chat'" class="flash-source-panel">
                <label class="flash-mode-url-field">
                  <span>搜索当前聊天角色</span>
                  <input v-model="currentChatCharacterSearch" type="search" autocomplete="off" placeholder="输入角色名" />
                </label>
                <div class="flash-character-results">
                  <button
                    v-for="character in filteredCurrentChatCharacters"
                    :key="character.name"
                    type="button"
                    @click="chooseCurrentChatCharacter(character)"
                  >
                    <strong>{{ character.name }}</strong>
                    <small>{{ character.race || '点击选择' }}</small>
                  </button>
                  <p v-if="filteredCurrentChatCharacters.length === 0">{{ currentChatCharacters.length ? '没有匹配的角色，试试其他名字。' : '还没有遇到角色，可以改用「直接填名」。' }}</p>
                </div>
              </div>

              <div v-else-if="flashSource === 'manual'" class="flash-source-panel">
                <label class="flash-mode-url-field">
                  <span>角色全名</span>
                  <input
                    ref="flashNameInput"
                    v-model="flashManualName"
                    type="text"
                    maxlength="80"
                    autocomplete="off"
                    placeholder="输入角色在聊天里的名字"
                    @keydown.enter="advanceFlashInput($event, continueFlashIdentity)"
                  />
                  <small>使用聊天里的姓名，已有档案会自动带入。</small>
                </label>
              </div>

              <div v-if="flashSource !== 'current-chat'" class="flash-step-actions">
                <span>{{ flashSource === 'worldbook' ? '保存到所选条目' : '保存到当前聊天世界书' }}</span>
                <button type="button" class="primary-button" :disabled="flashSource === 'worldbook' ? !selectedEntry || loadingEntries || writeBlocked : !flashManualName.trim()" @click="continueFlashIdentity">下一步：添加图片</button>
              </div>
            </section>

            <section v-if="flashStep !== 1" v-show="flashStep === 2" class="flash-tutorial-step flash-picture-step">
              <div class="flash-mode-heading">
                <h2>为「{{ profile.characterName }}」添加立绘</h2>
                <p>这张图会作为主立绘。现有的作者资料、配色和其他图库内容都会保留。</p>
              </div>

              <div v-if="!uploadedPortrait" class="flash-source-grid flash-image-method" role="radiogroup" aria-label="图片来源">
                <label :class="{ active: !flashUpload }">
                  <input type="radio" name="image-source" :checked="!flashUpload" @click="switchFlashMethod(false, $event)" />粘贴图片直链
                </label>
                <label :class="{ active: flashUpload }">
                  <input type="radio" name="image-source" :checked="flashUpload" @click="switchFlashMethod(true, $event)" />上传本地图片
                </label>
              </div>
              <div class="flash-picture-fields">
                <template v-if="flashUpload">
                  <p v-if="uploadedPortrait" role="status">立绘已上传。再次保存档案时会沿用这张图。</p>
                  <p v-else-if="profile.remoteGalleryUrl && !parseImgbedGalleryUrl(profile.remoteGalleryUrl)" role="alert">已有其他远程图库。为保留原图库，请使用图片直链。</p>
                  <template v-else>
                    <p>现在只选图，最后确认保存时才上传。新图会排在图库第一张，旧图会保留。</p>
                    <ImgbedUploadPanel
                      ref="quickPanel" quick :bridge="props.imgbedUploadBridge"
                      :character-name="profile.characterName" :remote-gallery-url="profile.remoteGalleryUrl ?? ''"
                      @update:remote-gallery-url="useUploadedPortrait" />
                  </template>
                </template>
                <template v-else>
                  <label class="flash-mode-url-field">
                    <span>图片直链</span>
                    <input
                      ref="flashUrlInput"
                      :aria-invalid="flashUrlError"
                      :aria-describedby="flashUrlError ? 'flash-url-error' : undefined"
                      :value="primaryFlashImageUrl"
                      type="url"
                      inputmode="url"
                      autocomplete="off"
                      placeholder="https://…/portrait.webp"
                      @keydown.enter="advanceFlashInput($event, continueFlashImage)"
                      @input="updatePrimaryFlashImageUrl(($event.target as HTMLInputElement).value)"
                    />
                  </label>

                  <p v-if="flashUrlError" id="flash-url-error" class="field-error" role="alert">
                    请填写 HTTPS 图片直链，例如 https://example.com/portrait.webp。相册分享页不能用作图片。
                  </p>
                  <details class="flash-direct-link-tip">
                    <summary>什么是图片直链？</summary>
                    <p>打开后只显示图片，例如 https://example.com/portrait.png 。图床的相册页 / 分享页不能直接使用。</p>
                  </details>
                </template>
                <label class="flash-mode-url-field">
                  <span>角色别名（可选，每行一个）</span>
                  <textarea v-model="aliasText" rows="2" placeholder="例如：本名"></textarea>
                </label>
              </div>
              <div class="flash-image-preview" :class="{ ready: flashImageReady }">
                <img v-if="flashImageReady && !flashPreviewFailed" :key="flashPreviewUrl" :src="flashPreviewUrl" alt="角色图片预览" referrerpolicy="no-referrer" @error="flashPreviewFailed = true" />
                <span v-else-if="flashPreviewFailed" role="alert">图片加载失败，请检查链接或图床访问权限。</span>
                <span v-else-if="flashUpload">选择本地图片后在这里预览</span>
                <span v-else>{{ primaryFlashImageUrl.trim() ? '这个网址还不是可用的图片直链' : '贴上图片直链后会在这里预览' }}</span>
              </div>

              <div class="flash-step-actions">
                <button
                  v-if="!hasInitialWorldbookTarget && !props.initialCharacterName.trim()"
                  type="button"
                  class="secondary-button wizard-back-button"
                  @click="backToFlashIdentity"
                >
                  上一步
                </button>
                <span v-else></span>
                <button type="button" class="primary-button" :disabled="flashUpload && !flashImageReady" @click="continueFlashImage">{{ flashPreviewFailed ? '重试加载' : '下一步：确认' }}</button>
              </div>
            </section>

            <section v-if="flashStep === 3" class="flash-tutorial-step">
              <div class="flash-mode-heading">
                <h2>确认角色和保存位置</h2>
                <p v-if="quickPending">确认后会把立绘上传到 ImgBed，再保存角色档案。拿到链接的人都能查看图片。</p>
                <p v-else>确认后将保存档案，并刷新当前聊天中的角色卡。</p>
              </div>

              <div class="flash-confirm-card">
                <img v-if="flashImageReady && !flashPreviewFailed" :src="flashPreviewUrl" alt="角色图片预览" referrerpolicy="no-referrer" @error="flashPreviewFailed = true" />
                <div>
                  <strong>{{ profile.characterName }}</strong>
                  <span>{{ saveTargetLabel }}</span>
                  <span v-if="flashPreviewFailed" role="alert">图片加载失败，请返回上一步检查链接。</span>
                </div>
              </div>

              <div v-if="saveState !== 'idle' || saving || validationErrors.length" class="save-feedback flash-save-feedback" aria-live="polite">
                <strong :class="{ success: saveState === 'success', error: saveState === 'error' }">{{ saveMessage }}</strong>
                <span v-if="validationErrors.length">{{ validationErrors[0] }}</span>
                <span v-else-if="applyMessage && saveState !== 'success'">{{ applyMessage }}</span>
              </div>

              <div class="flash-step-actions">
                <button type="button" class="secondary-button wizard-back-button" :disabled="saving || flashSaveCelebrating" @click="flashStep = 2">上一步</button>
                <button
                  class="primary-button flash-save-button"
                  :class="{ 'save-success': flashSaveCelebrating }"
                  type="submit"
                  :disabled="!canFlashSave || flashSaveCelebrating"
                >
                  {{
                    flashSaveCelebrating
                      ? '✓ 已保存'
                      : saving || applyingSavedProfile
                        ? '正在保存…'
                        : quickPending ? '上传并保存角色档案'
                        : flashProfileExists
                          ? '保存并立即生效'
                          : '建立并立即生效'
                  }}
                </button>
              </div>
            </section>
          </div>
        </form>

        <aside
          v-if="proMode"
          v-show="!editing"
          id="manager-step-1"
          class="target-panel"
        >
          <div class="mobile-section-toggle mobile-target-toggle">
            <span class="step-number">1</span>
            <span class="mobile-section-copy">
              <strong>选择角色来源</strong>
              <small>选择一种方式，填写或选取角色。</small>
            </span>
          </div>

          <div id="target-panel-content" class="target-panel-content">
            <section class="target-section">
              <div class="section-title-row">
                <div>
                  <h2>选择角色来源</h2>
                  <p>三种方式任选一种。知道角色名字就可以直接填写。</p>
                </div>
              </div>
              <div class="flash-source-grid pro-sources" role="radiogroup" aria-label="角色来源，三选一">
                <label v-for="source in characterSources" :key="source.id" :class="{ active: proSource === source.id }">
                  <input type="radio" name="pro-source" :checked="proSource === source.id" @click="selectProSource(source.id, $event)" />
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="source.path" /></svg>
                  <strong>{{ source.label }}</strong>
                  <small>{{ source.hint }}</small>
                </label>
              </div>
              <div v-if="proSource === 'manual'" class="pro-source-body">
                <label class="field">
                  <span class="field-label">角色全名</span>
                  <input
                    v-model="proName" maxlength="80" autocomplete="off" placeholder="输入角色在聊天里的名字"
                    @keydown.enter="advanceFlashInput($event, continueProSource)" />
                </label>
                <p>自动带入当前聊天里的已有档案。没有档案时，最后保存才会新建。</p>
              </div>
              <div v-else-if="proSource === 'current-chat'" class="pro-source-body pro-current-chat-picker">
                <label class="field">
                  <span class="field-label">当前聊天角色</span>
                  <input v-model="currentChatCharacterSearch" type="search" autocomplete="off" placeholder="搜索角色名" />
                </label>
                <div class="flash-character-results">
                  <button
                    v-for="character in filteredCurrentChatCharacters"
                    :key="character.name"
                    type="button"
                    :aria-pressed="proChatName === character.name"
                    @click="proChatName = character.name"
                  >
                    <strong>{{ character.name }}</strong>
                    <small>{{ character.race || '选择这个角色' }}</small>
                  </button>
                  <p v-if="filteredCurrentChatCharacters.length === 0">{{ currentChatCharacterSearch ? '没有匹配的角色，请换个名字搜索。' : '当前聊天还没有角色，可以选择「直接填名」。' }}</p>
                </div>
              </div>

              <div v-else class="pro-source-body">
                <div class="worldbook-context">
                  <span>当前角色卡 · {{ currentCharacterName || '未打开角色卡' }}</span>
                  <button type="button" class="secondary-button" :disabled="loadingWorldbooks || loadingEntries" @click="loadWorldbooks">重新读取</button>
                </div>

                <div class="field">
                  <span class="field-label">搜索并选择世界书</span>
                  <div class="entry-combobox" @focusout="onWorldbookPickerFocusout">
                    <input
                      v-model="worldbookSearch"
                      aria-label="搜索并选择世界书"
                      type="search"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-controls="worldbook-options"
                      :aria-expanded="worldbookPickerOpen"
                      placeholder="输入世界书名称或点击选择"
                      :disabled="loadingWorldbooks || worldbooks.length === 0"
                      @focus="openWorldbookPicker"
                      @input="onWorldbookSearchInput"
                      @keydown.down.prevent="moveWorldbookHighlight(1)"
                      @keydown.up.prevent="moveWorldbookHighlight(-1)"
                      @keydown.enter.prevent="selectHighlightedWorldbook"
                      @keydown.esc="closeWorldbookPicker($event)"
                    />
                    <button
                      class="entry-picker-button"
                      type="button"
                      tabindex="-1"
                      aria-label="展开世界书列表"
                      :disabled="loadingWorldbooks || worldbooks.length === 0"
                      @mousedown.prevent
                      @click="toggleWorldbookPicker"
                    >
                      ⌄
                    </button>

                    <div v-if="worldbookPickerOpen" id="worldbook-options" class="entry-options" role="listbox">
                      <button
                        v-for="(worldbook, index) in filteredWorldbooks"
                        :key="worldbook"
                        type="button"
                        role="option"
                        :aria-selected="worldbook === selectedWorldbookName"
                        :class="{ highlighted: index === highlightedWorldbookIndex }"
                        @mousedown.prevent
                        @mouseenter="highlightedWorldbookIndex = index"
                        @click="selectWorldbook(worldbook)"
                      >
                        <span>{{ worldbook }}</span>
                        <small v-if="isCharacterWorldbook(worldbook)">当前角色</small>
                      </button>
                      <p v-if="filteredWorldbooks.length === 0" class="entry-empty">没有符合条件的世界书</p>
                    </div>
                  </div>
                </div>

                <div class="field">
                  <span class="field-label field-label-with-info">
                    <span>搜索并选择角色条目</span>
                    <span class="info-bubble">
                      <button type="button" class="info-bubble-button" aria-label="角色条目搜索说明">ⓘ</button>
                      <span class="info-bubble-panel" role="tooltip">
                        这里会搜索所选世界书的全部条目；带 [DLC][角色]（也兼容 [WS] 形式）的角色条目会优先排在前面。若找不到，先确认世界书和搜索词。角色资料库只收录带角色标签的条目。
                      </span>
                    </span>
                  </span>
                  <div class="entry-combobox" @focusout="onEntryPickerFocusout">
                    <input
                      v-model="entrySearch"
                      aria-label="搜索并选择角色条目"
                      type="search"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-controls="entry-options"
                      :aria-expanded="entryPickerOpen"
                      placeholder="输入名称或点击选择"
                      :disabled="loadingEntries || entries.length === 0"
                      @focus="openEntryPicker"
                      @input="onEntrySearchInput"
                      @keydown.down.prevent="moveEntryHighlight(1)"
                      @keydown.up.prevent="moveEntryHighlight(-1)"
                      @keydown.enter.prevent="selectHighlightedEntry"
                      @keydown.esc="closeEntryPicker($event)"
                    />
                    <button
                      class="entry-picker-button"
                      type="button"
                      tabindex="-1"
                      aria-label="展开角色条目列表"
                      :disabled="loadingEntries || entries.length === 0"
                      @mousedown.prevent
                      @click="toggleEntryPicker"
                    >
                      ⌄
                    </button>

                    <div v-if="entryPickerOpen" id="entry-options" class="entry-options" role="listbox">
                      <button
                        v-for="(entry, index) in filteredEntries"
                        :key="entry.uid"
                        type="button"
                        role="option"
                        :aria-selected="entry.uid === selectedEntryUid"
                        :class="{ highlighted: index === highlightedEntryIndex }"
                        @mousedown.prevent
                        @mouseenter="highlightedEntryIndex = index"
                        @click="selectEntry(entry)"
                      >
                        <span>{{ entry.name || `未命名条目 #${entry.uid}` }}</span>
                        <small v-if="!entry.enabled">已禁用</small>
                      </button>
                      <p v-if="filteredEntries.length === 0" class="entry-empty">没有符合条件的条目</p>
                    </div>
                  </div>
                </div>

                <div v-if="selectedEntry" class="target-summary">
                  <span class="status-dot" :class="entryStateClass"></span>
                  <div>
                    <strong>{{ entryStateTitle }}</strong>
                    <p>{{ entryStateDescription }}</p>
                  </div>
                </div>

                <div v-if="legacyVisualInspection.state === 'importable'" class="migration-banner">
                  <strong>检测到可迁移的旧档案格式</strong>
                  <p>已自动预填到新版编辑器；当前世界书尚未修改。</p>
                  <p>保存时会精确移除已识别的 {{ legacyVisualInspection.sourceRoot }} 写入，并升级为档案格式 v{{ CHAR_INFO_PROFILE_SCHEMA_VERSION }}。</p>
                  <ul v-if="legacyVisualInspection.warnings.length > 0">
                    <li v-for="warning in legacyVisualInspection.warnings" :key="warning">{{ warning }}</li>
                  </ul>
                </div>

                <p v-if="loadError" class="message error">{{ loadError }}</p>
                <p v-if="loadingEntries || loadingWorldbooks" role="status">正在读取世界书…</p>
                <p v-else-if="!loadError && selectedWorldbookName && !entries.length" role="status">这本世界书没有条目，请换一本或选择「直接填名」。</p>
              </div>
            </section>

            <div class="wizard-step-actions">
              <span role="status">{{ proSource === 'worldbook' ? '保存到所选条目，保留原有正文。' : '保存到当前聊天世界书' }}{{ proSource === 'current-chat' && proChatName ? ` · 已选「${proChatName}」` : '' }}</span>
              <button type="button" class="primary-button" :disabled="!proReady" @click="continueProSource">
                进入画布
              </button>
            </div>
          </div>
        </aside>

        <HostedEditor
          v-if="editing && session"
          :session="session"
          :confirm-save="confirmHostedSave"
          :save="saveHosted"
          @dirty="remoteDirty = $event"
          @leave="leaveHosted"
        />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { vDialogFocus } from '../char_info_shared/dialogFocus';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';

import {
  collectEncounteredCharacters,
  isWorldbookCharacterEntryName,
  parseWorldbookCharacterDisplayName,
  parseWorldbookCharacterEntryTitle,
  readStaticCharacterFields,
  type EncounteredCharacterRecord,
} from '../char_info_shared/characterEntryLibrary';
import { DEFAULT_CHAR_INFO_THEME_MODE, managerThemeClass, type CharInfoThemeMode } from '../char_info_shared/managerTheme';
import {
  DEFAULT_VIEWER_DEBUG_ENABLED,
  DEFAULT_VIEWER_FONT_SIZE_ADJUSTMENT,
} from '../char_info_shared/viewerUiDefaults';
import ModeIllustration from './components/ModeIllustration.vue';
import NameFrame from '../char_info_viewer/folio/NameFrame.vue';
import ImgbedUploadPanel from './components/ImgbedUploadPanel.vue';
import { IMGBED_SITES } from '../char_info_shared/imgbedSite';
import { IMG_BED_ORIGIN, parseImgbedGalleryUrl } from './services/imgbedBridge';
import type { RemoteGalleryPayload } from '../char_info_shared/remoteGallery';
import type { ImgbedUploadBridge } from './services/imgbedUploadBridge';
import type { createImgbedBridge } from './services/imgbedBridge';
import { preferredStaticImageUrl, type EditableGalleryImage } from './galleryEditor';
import { matchCharacterProfile } from '../char_info_shared/characterName';
import { currentChatId } from '../char_info_shared/currentChatId';
import {
  CHAR_INFO_PROFILE_SCHEMA_VERSION,
  PROFILE_FORMAT_RANGE,
  newerProfileVersion,
  NewerProfileError,
  buildManagedEjsBlock,
  buildStatusGalleryImages,
  countUnsupportedStatusGalleryItems,
  createEmptyProfile,
  extractManagedEjsBlock,
  hasUnmanagedVisualEjs,
  inspectManagedBlock,
  isHttpsUrl,
  normalizeProfile,
  normalizeProfileMetadata,
  validateProfile,
  type CharacterProfileMetadata,
  type CharacterStorySection,
  type CharacterProfile,
} from '../char_info_shared/characterProfile';
import {
  inspectLegacyVisualProfile,
  upsertManagedEjsBlockWithLegacyMigration,
} from '../char_info_shared/legacyVisualProfile';
import { isSupportedRemoteImageUrl } from '../char_info_shared/remoteMediaUrl';
import { buildCurrentWorldbookList, buildWorldbookList } from '../char_info_shared/worldbookList';
import { parseVariableRows, variableRows, type VariableRow } from '../char_info_shared/customVariables';
import { resolveCharacterProfileMatch } from '../char_info_viewer/services/themeService';
import { evaluateManagedEjs } from './ejsRuntime';
import {
  readFlashProfileFromChatVariables,
  saveFlashProfileToCurrentChatWorldbook,
} from './flashProfile';
import HostedEditor from './HostedEditor.vue';
import { chatPreviewData } from './viewerPreview';
import type { EditorSession } from './web/protocol';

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

type EditorMode = 'flash' | 'pro';
type FlashStep = 1 | 2 | 3;
type CharacterSource = 'worldbook' | 'current-chat' | 'manual';

const props = withDefaults(
  defineProps<{
    initialWorldbookName?: string;
    initialEntryUid?: number;
    initialCharacterName?: string;
    themeMode?: CharInfoThemeMode;
    fontSizeAdjustment?: number;
    debugEnabled?: boolean;
    imgbedBridge?: ReturnType<typeof createImgbedBridge>;
    imgbedUploadBridge?: ImgbedUploadBridge;
    onCheckUpdate?: () => Promise<string>;
    onForceRefresh?: () => void | Promise<void>;
    onReturnToLibrary?: () => void;
  }>(),
  {
    initialWorldbookName: '',
    initialEntryUid: undefined,
    initialCharacterName: '',
    themeMode: DEFAULT_CHAR_INFO_THEME_MODE,
    fontSizeAdjustment: DEFAULT_VIEWER_FONT_SIZE_ADJUSTMENT,
    debugEnabled: DEFAULT_VIEWER_DEBUG_ENABLED,
    imgbedBridge: undefined,
    imgbedUploadBridge: undefined,
    onCheckUpdate: undefined,
    onForceRefresh: undefined,
    onReturnToLibrary: undefined,
  },
);
const emit = defineEmits<{ close: [] }>();
const editorMode = ref<EditorMode | null>(null);
const modeSelection = computed(() => editorMode.value === null);
const flashMode = computed(() => editorMode.value === 'flash');
const proMode = computed(() => editorMode.value === 'pro');
const flashProfileExists = ref(false);
const flashStep = ref<FlashStep>(1);
const quickPanel = ref<InstanceType<typeof ImgbedUploadPanel> | null>(null);
const flashUpload = ref(false);
const uploadedPortrait = ref('');
let originalFlashImage: { url: string; avatar: string; cover: string } | undefined;
const flashManualName = ref('');
const flashSource = ref<CharacterSource | null>(null);
const currentChatCharacters = ref<EncounteredCharacterRecord[]>([]);
const currentChatCharacterSearch = ref('');
const proAutoTarget = ref(false);
const proSource = ref<CharacterSource>('manual');
const proName = ref('');
let proLoadedName = '';
const proChatName = ref('');
const proReady = computed(() => {
  if (proSource.value === 'manual') return !!proName.value.trim();
  if (proSource.value === 'current-chat') return !!proChatName.value;
  return !!selectedEntry.value && !loadingEntries.value && !loadingWorldbooks.value && !writeBlocked.value;
});
const currentCharacterName = ref('');
const worldbooks = ref<string[]>([]);
const characterWorldbooks = ref<string[]>([]);
const entries = ref<WorldbookEntry[]>([]);
const selectedWorldbookName = ref('');
const worldbookSearch = ref('');
const worldbookPickerOpen = ref(false);
const highlightedWorldbookIndex = ref(-1);
const selectedEntryUid = ref<number | null>(null);
const entrySearch = ref('');
const entryPickerOpen = ref(false);
const highlightedEntryIndex = ref(-1);
const loadingWorldbooks = ref(false);
const loadingEntries = ref(false);
let selectedWorldbookEntriesLoad: Promise<void> = Promise.resolve();
let entriesLoadRevision = 0;
const editorDialog = ref<HTMLElement | null>(null);
const editing = ref(false);
const session = ref<EditorSession>();
const remoteDirty = ref(false);
let openedChat = '';
let openedTarget = '';
const saving = ref(false);
const applyingSavedProfile = ref(false);
const flashSaveCelebrating = ref(false);
const saveState = ref<'idle' | 'success' | 'error'>('idle');
const saveMessage = ref('选择世界书条目后即可写入。');
const applyMessage = ref('');
const editorNotice = ref('');
let flashSaveSuccessTimer: number | null = null;
let editorNoticeTimer: number | null = null;
let nextImageId = 1;
let nextStorySectionId = 1;
const loadError = ref('');

const profile = reactive<EditableProfile>(toEditableProfile(createEmptyProfile()));
const aliasText = ref('');
const chatPreviewName = ref('');
const variables = ref<VariableRow[]>([]);
const parsedVariables = computed(() => parseVariableRows(variables.value));
let originalVariables: CharacterProfile['customVariables'];
let originalAliases: string[] = [];
let originalPortraitFraming = '{}';

function loadVariables(value: CharacterProfile) {
  variables.value = variableRows(value.customVariables);
  originalVariables = value.customVariables;
  originalAliases = value.aliases ?? [];
  originalPortraitFraming = JSON.stringify(value.portraitFraming ?? {});
}

function saveAutomaticEntry(value: CharacterProfile) {
  return saveFlashProfileToCurrentChatWorldbook(value, originalVariables, originalAliases, originalPortraitFraming);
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

// Keep only an in-memory comparison. Include incomplete stories, which serialization omits.
function draftSnapshot() {
  return JSON.stringify({
    ...profile,
    manualName: flashManualName.value,
    aliasText: aliasText.value,
    variables: variables.value,
    gallery: profile.gallery.map(({ title, sources, thumbnail, viewerVisible }) => ({ title, sources, thumbnail, viewerVisible })),
  });
}
const cleanDraft = ref(draftSnapshot());
const dirtyDraft = computed(() => remoteDirty.value || !!quickPanel.value?.hasUnsavedChanges || draftSnapshot() !== cleanDraft.value);
function confirmDiscard() {
  if (saving.value || applyingSavedProfile.value) {
    showEditorNotice('正在保存角色档案，请稍候。');
    return false;
  }
  return !dirtyDraft.value || window.parent.confirm('角色档案还有未保存的更改。确定放弃草稿？选择“取消”可继续编辑。');
}
function requestClose() {
  if (confirmDiscard()) emit('close');
}
function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (!dirtyDraft.value) return;
  event.preventDefault();
  event.returnValue = true;
}
watch(dirtyDraft, (dirty, _, onCleanup) => {
  if (!dirty) return;
  window.parent.addEventListener('beforeunload', warnBeforeUnload);
  onCleanup(() => window.parent.removeEventListener('beforeunload', warnBeforeUnload));
});
function setForceMobileLayout(value: boolean) {
  if (session.value) session.value.forceMobileLayout = value;
}
defineExpose({ confirmDiscard, setForceMobileLayout });

function replaceProfile(value: CharacterProfile) {
  flashUpload.value = false;
  uploadedPortrait.value = '';
  originalFlashImage = undefined;
  chatPreviewName.value = '';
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
  profile.entranceQuote = editable.entranceQuote;
  profile.remoteGalleryUrl = editable.remoteGalleryUrl;
  profile.gallery.splice(0, profile.gallery.length, ...editable.gallery);
  profile.metadata.author = editable.metadata.author;
  profile.metadata.version = editable.metadata.version;
  profile.metadata.authorNote = editable.metadata.authorNote;
  profile.metadata.sex = editable.metadata.sex;
  profile.metadata.race = editable.metadata.race;
  profile.metadata.storySections.splice(0, profile.metadata.storySections.length, ...editable.metadata.storySections);
  cleanDraft.value = draftSnapshot();
}

const selectedEntry = computed(() => entries.value.find(entry => entry.uid === selectedEntryUid.value) ?? null);
const hasInitialWorldbookTarget = computed(
  () => !!props.initialWorldbookName.trim() && props.initialEntryUid !== undefined,
);
const editorContextName = computed(() => {
  const profileName = profile.characterName.trim();
  if (profileName && (hasInitialWorldbookTarget.value || props.initialCharacterName.trim())) return profileName;
  const initialName = props.initialCharacterName.trim();
  if (initialName) return initialName;
  const entry = selectedEntry.value;
  if (entry && hasInitialWorldbookTarget.value) return parseWorldbookCharacterDisplayName(entry.name) || entry.name || `条目 #${entry.uid}`;
  return '';
});
const editorContextDescription = computed(() => {
  if (hasInitialWorldbookTarget.value) {
    if (loadingWorldbooks.value) return '正在读取世界书…';
    return selectedEntry.value ? `世界书 · ${selectedWorldbookName.value}` : loadError.value || '没有找到原条目，请重新选择角色。';
  }
  if (editorContextName.value) return '已选好角色，可直接编辑。';
  return '第一次使用？选「快速建立」，只需角色名和一张图。';
});
const characterSources = [
  { id: 'manual', label: '直接填名', hint: '按名字新建或读取档案', path: 'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3M12 20h9' },
  { id: 'current-chat', label: '当前聊天', hint: '从已遇到的角色中选择', path: 'M4 4h16a1 1 0 011 1v11a1 1 0 01-1 1H10l-6 4v-4H3V5a1 1 0 011-1ZM7 9h10M7 13h6' },
  { id: 'worldbook', label: '从世界书找', hint: '编辑指定的已有条目', path: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14' },
] as const;
const flashNameInput = ref<HTMLInputElement | null>(null);
const flashPreviewFailed = ref(false);
const flashUrlInput = ref<HTMLInputElement | null>(null);
const flashUrlAttempted = ref(false);
const primaryFlashImageUrl = computed(() => flashUpload.value ? uploadedPortrait.value : (profile.gallery[0]?.sources[0] ?? ''));
const quickPending = computed(() => flashUpload.value && !uploadedPortrait.value && !!quickPanel.value?.hasPendingMedia);
const flashPreviewUrl = computed(() => quickPending.value ? quickPanel.value?.pendingPreview ?? '' : primaryFlashImageUrl.value);
watch(flashPreviewUrl, () => { flashPreviewFailed.value = false; });
const flashImageReady = computed(() => {
  if (quickPending.value) return !!flashPreviewUrl.value;
  const url = primaryFlashImageUrl.value.trim();
  return isHttpsUrl(url) && isSupportedRemoteImageUrl(url);
});
const flashUrlError = computed(() => flashUrlAttempted.value && !flashImageReady.value);
const hasSelectedWorldbookTarget = computed(() => !!selectedWorldbookName.value && !!selectedEntry.value);
const filteredCurrentChatCharacters = computed(() => {
  const query = currentChatCharacterSearch.value.trim().toLocaleLowerCase();
  if (!query) return currentChatCharacters.value;
  return currentChatCharacters.value.filter(character => character.name.toLocaleLowerCase().includes(query));
});
const saveTargetLabel = computed(() => {
  if (hasSelectedWorldbookTarget.value) {
    const entry = selectedEntry.value;
    return entry
      ? `${selectedWorldbookName.value} · ${entry.name || `#${entry.uid}`}`
      : `${selectedWorldbookName.value} · 正在读取条目`;
  }
  return '当前聊天世界书 · 自动建立或更新同名档案';
});
const versionDialog = ref<HTMLDialogElement>();
const blockedVersion = ref<number>();
const checkingUpdate = ref(false);
const updateResult = ref('');

async function checkUpdate() {
  if (!props.onCheckUpdate || checkingUpdate.value) return;
  checkingUpdate.value = true;
  try {
    updateResult.value = await props.onCheckUpdate();
  } catch (error) {
    updateResult.value = error instanceof Error ? error.message : '检查更新失败，请稍后重试。';
  } finally {
    checkingUpdate.value = false;
  }
}

function setBlockedVersion(version?: number) {
  if (blockedVersion.value === version) return;
  blockedVersion.value = version;
  updateResult.value = '';
  if (!version) versionDialog.value?.close();
  else if (!versionDialog.value?.open) versionDialog.value?.showModal();
}

function checkTargetVersion(name: string, chat = getVariables({ type: 'chat' })) {
  const entry = entryInspection.value;
  const match = name.trim() ? resolveCharacterProfileMatch(name, chat) : undefined;
  const chatVersion = match?.kind === 'matched' ? newerProfileVersion(match.profile) : undefined;
  const entryVersion = entry.state === 'malformed' ? entry.newerVersion : undefined;
  setBlockedVersion(Math.max(entryVersion ?? 0, chatVersion ?? 0) || undefined);
  return !blockedVersion.value;
}

const canApplyCurrentProfile = computed(() => !blockedVersion.value && validationErrors.value.length === 0 && !applyingSavedProfile.value);
const canFlashSave = computed(
  () =>
    flashMode.value &&
    flashStep.value === 3 &&
    !writeBlocked.value &&
    flashImageReady.value &&
    !flashPreviewFailed.value &&
    (flashSource.value !== 'worldbook' || hasSelectedWorldbookTarget.value) &&
    canApplyCurrentProfile.value &&
    !saving.value &&
    !flashSaveCelebrating.value,
);
const filteredWorldbooks = computed(() => {
  const query = worldbookSearch.value.trim().toLocaleLowerCase();
  const isShowingSelectedName = !!selectedWorldbookName.value && worldbookSearch.value === selectedWorldbookName.value;
  if (!query || isShowingSelectedName) return worldbooks.value;
  return worldbooks.value.filter(worldbook => worldbook.toLocaleLowerCase().includes(query));
});

const filteredEntries = computed(() => {
  const query = entrySearch.value.trim().toLocaleLowerCase();
  const selectedName = selectedEntry.value?.name || '';
  const isShowingSelectedName = selectedEntryUid.value !== null && entrySearch.value === selectedName;
  const matches =
    !query || isShowingSelectedName
      ? entries.value
      : entries.value.filter(entry => (entry.name || '').toLocaleLowerCase().includes(query));

  return matches
    .map((entry, originalIndex) => ({
      entry,
      originalIndex,
      preferred: isWorldbookCharacterEntryName(entry.name || ''),
    }))
    .sort((left, right) => Number(right.preferred) - Number(left.preferred) || left.originalIndex - right.originalIndex)
    .map(item => item.entry);
});

const entryInspection = computed(() =>
  selectedEntry.value ? inspectManagedBlock(selectedEntry.value.content) : { state: 'absent' as const },
);

const selectedEntryCharacterName = computed(() => {
  const entry = selectedEntry.value;
  if (!entry) return '';
  const title = parseWorldbookCharacterEntryTitle(entry.name, { content: entry.content });
  return title.entryKind === 'character' ? (title.displayName?.trim() ?? '') : '';
});

const legacyVisualInspection = computed(() => {
  const entry = selectedEntry.value;
  if (!entry || entryInspection.value.state !== 'absent') return { state: 'absent' as const };
  return inspectLegacyVisualProfile(entry.content, selectedEntryCharacterName.value || undefined);
});

const hasLegacyVisualEjs = computed(() => !!selectedEntry.value && hasUnmanagedVisualEjs(selectedEntry.value.content));

const entryStateClass = computed(() => {
  if (entryInspection.value.state === 'valid') return 'managed';
  if (entryInspection.value.state === 'malformed' || entryInspection.value.state === 'multiple') return 'blocked';
  if (legacyVisualInspection.value.state === 'importable') return 'legacy-importable';
  if (legacyVisualInspection.value.state === 'unsupported') return 'blocked';
  if (hasLegacyVisualEjs.value) return 'blocked';
  return 'new';
});

const entryStateTitle = computed(() => {
  if (entryInspection.value.state === 'valid') return '已有角色档案';
  if (entryInspection.value.state === 'malformed' || entryInspection.value.state === 'multiple')
    return '角色档案需要修复';
  if (legacyVisualInspection.value.state === 'importable') return '可升级旧档案格式';
  if (legacyVisualInspection.value.state === 'unsupported') return '旧档案格式无法自动读取';
  if (hasLegacyVisualEjs.value) return '检测到旧档案格式';
  return '可以添加角色档案';
});

const entryStateDescription = computed(() => {
  if (entryInspection.value.state === 'valid') return '保存时只更新现有角色档案。';
  if (entryInspection.value.state === 'malformed' || entryInspection.value.state === 'multiple') {
    return entryInspection.value.reason;
  }
  if (legacyVisualInspection.value.state === 'importable') return '已安全读取并预填；当前世界书尚未修改。';
  if (legacyVisualInspection.value.state === 'unsupported') return legacyVisualInspection.value.reason;
  if (hasLegacyVisualEjs.value) return '旧版视觉代码无法安全自动读取，原内容不会被修改。';
  return '保存后不会改动角色原有设定。';
});

const incompleteStory = computed(() => profile.metadata.storySections.some(section => !section.title.trim() || !section.content.trim()));
const validationErrors = computed(() => [
  ...(incompleteStory.value ? ['请补全故事段落的标题和内容，或删除未完成的段落。'] : []),
  ...(!hasSelectedWorldbookTarget.value && profile.characterName && matchCharacterProfile(profile.characterName, getVariables({ type: 'chat' }).char_info?.profiles).kind === 'ambiguous'
    ? ['该姓名或别名对应多个档案，请选择一个完整档案姓名。'] : []),
  ...parsedVariables.value.errors.filter(Boolean),
  ...new Set(
    validateProfile(toFullSerializableProfile(), { pendingRemoteUpload: quickPending.value }),
  ),
]);

const writeBlocked = computed(
  () =>
    !!blockedVersion.value ||
    entryInspection.value.state === 'malformed' ||
    entryInspection.value.state === 'multiple' ||
    (hasLegacyVisualEjs.value && legacyVisualInspection.value.state !== 'importable'),
);

function isCharacterWorldbook(worldbookName: string): boolean {
  return characterWorldbooks.value.includes(worldbookName);
}

function openWorldbookPicker() {
  worldbookPickerOpen.value = true;
  const selectedIndex = filteredWorldbooks.value.indexOf(selectedWorldbookName.value);
  highlightedWorldbookIndex.value = selectedIndex >= 0 ? selectedIndex : filteredWorldbooks.value.length > 0 ? 0 : -1;
}

function toggleWorldbookPicker() {
  if (worldbookPickerOpen.value) {
    worldbookPickerOpen.value = false;
    return;
  }
  openWorldbookPicker();
}

function onWorldbookSearchInput() {
  if (selectedWorldbookName.value && worldbookSearch.value !== selectedWorldbookName.value) {
    selectedWorldbookName.value = '';
  }
  worldbookPickerOpen.value = true;
  highlightedWorldbookIndex.value = filteredWorldbooks.value.length > 0 ? 0 : -1;
}

function onWorldbookPickerFocusout(event: FocusEvent) {
  const currentTarget = event.currentTarget as HTMLElement;
  const relatedTarget = event.relatedTarget as Node | null;
  if (!relatedTarget || !currentTarget.contains(relatedTarget)) worldbookPickerOpen.value = false;
}

function selectWorldbook(worldbookName: string) {
  selectedWorldbookName.value = worldbookName;
  worldbookSearch.value = worldbookName;
  worldbookPickerOpen.value = false;
}

function moveWorldbookHighlight(offset: -1 | 1) {
  if (!worldbookPickerOpen.value) openWorldbookPicker();
  const count = filteredWorldbooks.value.length;
  if (count === 0) return;
  highlightedWorldbookIndex.value = (highlightedWorldbookIndex.value + offset + count) % count;
}

function selectHighlightedWorldbook() {
  const worldbook = filteredWorldbooks.value[highlightedWorldbookIndex.value];
  if (worldbook) selectWorldbook(worldbook);
}

function openEntryPicker() {
  entryPickerOpen.value = true;
  const selectedIndex = filteredEntries.value.findIndex(entry => entry.uid === selectedEntryUid.value);
  highlightedEntryIndex.value = selectedIndex >= 0 ? selectedIndex : filteredEntries.value.length > 0 ? 0 : -1;
}

function toggleEntryPicker() {
  if (entryPickerOpen.value) {
    entryPickerOpen.value = false;
    return;
  }
  openEntryPicker();
}

function onEntrySearchInput() {
  if (selectedEntry.value && entrySearch.value !== (selectedEntry.value.name || '')) {
    selectedEntryUid.value = null;
  }
  entryPickerOpen.value = true;
  highlightedEntryIndex.value = filteredEntries.value.length > 0 ? 0 : -1;
}

function onEntryPickerFocusout(event: FocusEvent) {
  const currentTarget = event.currentTarget as HTMLElement;
  const relatedTarget = event.relatedTarget as Node | null;
  if (!relatedTarget || !currentTarget.contains(relatedTarget)) entryPickerOpen.value = false;
}

function selectEntry(entry: WorldbookEntry) {
  selectedEntryUid.value = entry.uid;
  entrySearch.value = entry.name || `未命名条目 #${entry.uid}`;
  entryPickerOpen.value = false;
  if (proMode.value) proAutoTarget.value = false;
}

function moveEntryHighlight(offset: -1 | 1) {
  if (!entryPickerOpen.value) openEntryPicker();
  const count = filteredEntries.value.length;
  if (count === 0) return;
  highlightedEntryIndex.value = (highlightedEntryIndex.value + offset + count) % count;
}

function selectHighlightedEntry() {
  const entry = filteredEntries.value[highlightedEntryIndex.value];
  if (entry) selectEntry(entry);
}

function ensureFlashRows() {
  if (profile.gallery.length === 0) {
    profile.gallery.push({ id: nextImageId++, title: '主立绘', sources: [''], previewSourceIndex: 0 });
  }
  for (const image of profile.gallery) {
    if (image.sources.length === 0) image.sources.push('');
  }
}

function firstFlashStaticImageUrl(): string {
  for (const image of profile.gallery) {
    const url = preferredStaticImageUrl(image);
    if (url) return url;
  }
  return '';
}

function syncFlashRoleUrls(previousUrl = '') {
  const fallbackUrl = firstFlashStaticImageUrl();
  const previous = previousUrl.trim();
  if (!profile.avatarUrl.trim() || (previous && profile.avatarUrl.trim() === previous)) profile.avatarUrl = fallbackUrl;
  if (!profile.coverUrl.trim() || (previous && profile.coverUrl.trim() === previous)) profile.coverUrl = fallbackUrl;
}

function updatePrimaryFlashImageUrl(value: string) {
  ensureFlashRows();
  const image = profile.gallery[0];
  const previousUrl = image.sources[0] ?? '';
  originalFlashImage ??= { url: previousUrl, avatar: profile.avatarUrl, cover: profile.coverUrl };
  if (image.sources.length === 0) image.sources.push(value);
  else image.sources[0] = value;
  syncFlashRoleUrls(previousUrl);
}

async function refreshCurrentChatCharacters() {
  if (typeof Mvu === 'undefined') {
    currentChatCharacters.value = [];
    return;
  }
  await waitGlobalInitialized('Mvu');
  currentChatCharacters.value = collectEncounteredCharacters(Mvu.getMvuData({ type: 'message', message_id: 'latest' }));
}

async function selectProSource(source: CharacterSource, event: Event) {
  if (source === proSource.value) return;
  if (!confirmDiscard()) return event.preventDefault();
  proSource.value = source;
  proChatName.value = '';
  currentChatCharacterSearch.value = '';
  proAutoTarget.value = false;
  selectedEntryUid.value = null;
  entrySearch.value = '';
  replaceProfile(createEmptyProfile());
  if (source === 'worldbook' && !selectedWorldbookName.value) await loadWorldbooks();
  if (source === 'current-chat') await refreshCurrentChatCharacters();
}

function changeCharacter() {
  if (!confirmDiscard()) return;
  if (dirtyDraft.value) {
    if (proSource.value === 'worldbook') void loadSelectedEntryProfile();
    else loadProfileFromCurrentChat(proLoadedName);
  }
  editing.value = false;
  void nextTick(() => editorDialog.value?.querySelector<HTMLInputElement>('.pro-sources input:checked')?.focus());
}

function continueProSource() {
  if (!proReady.value) return;
  if (proSource.value !== 'worldbook') {
    const name = proSource.value === 'manual' ? proName.value.trim() : proChatName.value;
    if (!proAutoTarget.value || name !== proLoadedName) {
      if (!confirmDiscard()) return;
      proAutoTarget.value = true;
      selectedEntryUid.value = null;
      selectedWorldbookName.value = '';
      loadProfileFromCurrentChat(name);
      proLoadedName = name;
    }
  }
  enterCanvas();
}

function loadProfileFromCurrentChat(characterName: string): boolean {
  const name = characterName.trim();
  if (!name) return false;
  const manualBaseline = flashSource.value === 'manual' ? cleanDraft.value : null;
  const chat = getVariables({ type: 'chat' });
  const existingProfile = checkTargetVersion(name, chat) ? readFlashProfileFromChatVariables(name, chat) : null;
  replaceProfile(existingProfile ?? createEmptyProfile(name));
  if (proMode.value) {
    saveState.value = 'idle';
    saveMessage.value = '';
    applyMessage.value = '';
  }
  if (existingProfile) chatPreviewName.value = name;
  if (manualBaseline !== null) cleanDraft.value = manualBaseline;
  flashProfileExists.value = !!existingProfile;
  return !!existingProfile;
}

async function chooseCharacterSource(source: CharacterSource) {
  if (flashSource.value === source) return;
  if (source === 'worldbook' || flashSource.value === 'worldbook') replaceProfile(createEmptyProfile());
  flashSource.value = source;
  saveState.value = 'idle';
  saveMessage.value = '';
  if (source !== 'worldbook') {
    selectedEntryUid.value = null;
    selectedWorldbookName.value = '';
  }
  if (source === 'worldbook' && !selectedWorldbookName.value) await loadWorldbooks();
  if (source === 'current-chat') await refreshCurrentChatCharacters();
}

function chooseCurrentChatCharacter(character: EncounteredCharacterRecord) {
  flashSource.value = 'current-chat';
  proAutoTarget.value = true;
  selectedEntryUid.value = null;
  selectedWorldbookName.value = '';
  loadProfileFromCurrentChat(character.name);
  ensureFlashRows();
  syncFlashRoleUrls();
  flashStep.value = 2;
}

function advanceFlashInput(event: KeyboardEvent, advance: () => void) {
  if (event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  advance();
}

function continueFlashIdentity() {
  if (flashSource.value === 'worldbook') {
    if (loadingEntries.value || writeBlocked.value) return;
    if (!selectedEntry.value) {
      showEditorNotice('请先选择一个角色条目。');
      return;
    }
    flashProfileExists.value = entryInspection.value.state === 'valid';
  }

  const characterName = flashSource.value === 'manual' ? flashManualName.value.trim() : profile.characterName.trim();
  if (!characterName) {
    showEditorNotice('请先填写角色全名。');
    return;
  }
  if (flashSource.value === 'manual' && characterName !== (chatPreviewName.value || profile.characterName.trim())) {
    loadProfileFromCurrentChat(characterName);
  }
  ensureFlashRows();
  syncFlashRoleUrls();
  flashStep.value = 2;
}

function canLeaveQuickUpload() {
  return !quickPanel.value?.hasUnsavedChanges || window.parent.confirm('离开会丢失待上传的图片，已上传的文件会保留。确定离开吗？');
}

function backToFlashIdentity() {
  if (canLeaveQuickUpload()) flashStep.value = 1;
}

function switchFlashMethod(upload: boolean, event: Event) {
  if (upload === flashUpload.value) return;
  if (!canLeaveQuickUpload()) return event.preventDefault();
  flashUpload.value = upload;
  flashUrlAttempted.value = false;
  flashPreviewFailed.value = false;
}

function useUploadedPortrait(url: string, verified: RemoteGalleryPayload) {
  if (originalFlashImage) {
    profile.gallery[0].sources[0] = originalFlashImage.url;
    profile.avatarUrl = originalFlashImage.avatar;
    profile.coverUrl = originalFlashImage.cover;
    originalFlashImage = undefined;
  }
  profile.remoteGalleryUrl = url;
  uploadedPortrait.value = preferredStaticImageUrl(verified.gallery[0]);
  profile.avatarUrl ||= uploadedPortrait.value;
  profile.coverUrl ||= uploadedPortrait.value;
}

function continueFlashImage() {
  if (!flashImageReady.value) {
    flashUrlAttempted.value = true;
    void nextTick(() => flashUrlInput.value?.focus());
    return;
  }
  if (flashPreviewFailed.value) {
    flashPreviewFailed.value = false;
    flashUrlInput.value?.focus();
    return;
  }
  flashUrlAttempted.value = false;
  flashStep.value = 3;
}

async function initializeFlashMode() {
  flashUrlAttempted.value = false;
  saveState.value = 'idle';
  applyMessage.value = '';
  flashStep.value = 1;
  flashSource.value = 'manual';
  flashManualName.value = '';
  currentChatCharacterSearch.value = '';
  flashPreviewFailed.value = false;

  if (hasInitialWorldbookTarget.value) {
    flashSource.value = 'worldbook';
    if (!selectedEntry.value) await loadWorldbooks();
    if (!selectedEntry.value) {
      saveState.value = 'error';
      saveMessage.value = '无法读取从世界书角色库带入的目标条目。';
      return;
    }
    await loadSelectedEntryProfile();
    flashProfileExists.value = entryInspection.value.state === 'valid';
    ensureFlashRows();
    syncFlashRoleUrls();
    flashStep.value = 2;
    saveMessage.value = flashProfileExists.value
      ? `已读取「${profile.characterName || editorContextName.value}」现有角色档案。`
      : `已找到「${profile.characterName || editorContextName.value}」，现在只需要一张图片。`;
    return;
  }

  const characterName = props.initialCharacterName.trim();
  if (characterName) {
    flashSource.value = 'current-chat';
    loadProfileFromCurrentChat(characterName);
    ensureFlashRows();
    syncFlashRoleUrls();
    flashStep.value = 2;
    saveMessage.value = `已找到「${characterName}」，现在只需要确认图片。`;
    return;
  }

  replaceProfile(createEmptyProfile());
  ensureFlashRows();
  saveMessage.value = '';
  await nextTick();
  flashNameInput.value?.focus();
}

async function selectEditorMode(mode: EditorMode) {
  editorMode.value = mode;
  if (mode === 'flash') {
    await initializeFlashMode();
    return;
  }

  proAutoTarget.value = false;
  proSource.value = hasInitialWorldbookTarget.value ? 'worldbook' : 'manual';
  proName.value = props.initialCharacterName.trim();
  proLoadedName = proName.value;
  proChatName.value = '';
  currentChatCharacterSearch.value = '';
  if (hasInitialWorldbookTarget.value) {
    if (worldbooks.value.length === 0 || !selectedEntry.value) await loadWorldbooks();
    if (selectedEntry.value) {
      await loadSelectedEntryProfile();
      enterCanvas();
      return;
    }
  }

  const characterName = props.initialCharacterName.trim();
  if (characterName) {
    proAutoTarget.value = true;
    loadProfileFromCurrentChat(characterName);
    enterCanvas();
    return;
  }

  if (profile.characterName.trim() && (hasSelectedWorldbookTarget.value || flashSource.value)) {
    proAutoTarget.value = !hasSelectedWorldbookTarget.value;
    enterCanvas();
    return;
  }

  editing.value = false;
}

function returnToModeSelection() {
  if (!confirmDiscard()) return;
  remoteDirty.value = false;
  editing.value = false;
  editorMode.value = null;
  void nextTick(() => {
    // Removing the focused cross-origin frame sends keyboard focus back to ST.
    editorDialog.value?.ownerDocument.defaultView?.focus();
    editorDialog.value?.focus({ preventScroll: true });
  });
  flashSource.value = null;
  flashManualName.value = '';
  proAutoTarget.value = false;
  if (!hasInitialWorldbookTarget.value) {
    selectedEntryUid.value = null;
    selectedWorldbookName.value = '';
    replaceProfile(createEmptyProfile(props.initialCharacterName.trim()));
  } else if (selectedEntry.value) {
    void loadSelectedEntryProfile();
  }
  cleanDraft.value = draftSnapshot();
  saveState.value = 'idle';
  applyMessage.value = '';
}

async function loadWorldbooks() {
  loadingWorldbooks.value = true;
  loadError.value = '';
  saveState.value = 'idle';
  let initialEntriesLoaded = false;
  try {
    currentCharacterName.value = getCurrentCharacterName() || '';
    if (!currentCharacterName.value) throw new Error('请先在 SillyTavern 打开一张角色卡。');

    const binding = getCharWorldbookNames('current');
    characterWorldbooks.value = buildWorldbookList([binding.primary, ...binding.additional], []);
    const globalWorldbooks = getGlobalWorldbookNames();
    const chatWorldbook = getChatWorldbookName('current');
    worldbooks.value = buildCurrentWorldbookList(binding, globalWorldbooks, chatWorldbook);
    if (worldbooks.value.length === 0) throw new Error('酒馆中没有可用的世界书。');

    const requestedWorldbook = props.initialWorldbookName.trim();
    const nextWorldbook = worldbooks.value.includes(requestedWorldbook)
      ? requestedWorldbook
      : worldbooks.value.includes(selectedWorldbookName.value)
        ? selectedWorldbookName.value
        : worldbooks.value[0];
    if (selectedWorldbookName.value !== nextWorldbook) {
      selectWorldbook(nextWorldbook);
      await nextTick();
      await selectedWorldbookEntriesLoad;
    } else {
      worldbookSearch.value = selectedWorldbookName.value;
      await loadEntries(selectedWorldbookName.value);
    }
    if (props.initialEntryUid !== undefined && (!proMode.value || proSource.value === 'worldbook')) {
      const requestedEntry = entries.value.find(entry => entry.uid === props.initialEntryUid);
      if (requestedEntry) selectEntry(requestedEntry);
    }
    initialEntriesLoaded = true;
  } catch (error) {
    worldbooks.value = [];
    characterWorldbooks.value = [];
    entries.value = [];
    selectedWorldbookName.value = '';
    worldbookSearch.value = '';
    worldbookPickerOpen.value = false;
    selectedEntryUid.value = null;
    loadError.value = error instanceof Error ? error.message : String(error);
  } finally {
    loadingWorldbooks.value = false;
  }
}

async function loadEntries(worldbookName: string) {
  const loadRevision = ++entriesLoadRevision;
  if (!worldbookName) {
    entries.value = [];
    selectedEntryUid.value = null;
    entrySearch.value = '';
    entryPickerOpen.value = false;
    loadingEntries.value = false;
    return;
  }

  loadingEntries.value = true;
  loadError.value = '';
  try {
    const loadedEntries = await getWorldbook(worldbookName);
    if (loadRevision !== entriesLoadRevision || selectedWorldbookName.value !== worldbookName) return;
    entries.value = loadedEntries;
    if (!entries.value.some(entry => entry.uid === selectedEntryUid.value)) {
      selectedEntryUid.value = null;
      entrySearch.value = '';
    }
  } catch (error) {
    if (loadRevision !== entriesLoadRevision || selectedWorldbookName.value !== worldbookName) return;
    entries.value = [];
    selectedEntryUid.value = null;
    loadError.value = `无法读取世界书：${error instanceof Error ? error.message : String(error)}`;
  } finally {
    if (loadRevision === entriesLoadRevision) loadingEntries.value = false;
  }
}

async function loadSelectedEntryProfile() {
  saveState.value = 'idle';
  const entry = selectedEntry.value;
  if (!entry) {
    replaceProfile(createEmptyProfile());
    saveMessage.value = '选择世界书条目后即可写入。';
    return;
  }

  const inspection = inspectManagedBlock(entry.content);
  if (inspection.state === 'valid') {
    replaceProfile(inspection.profile);
    saveMessage.value = '已读取该条目的现有角色档案。';
    return;
  }

  const legacyInspection = inspection.state === 'absent' ? legacyVisualInspection.value : { state: 'absent' as const };
  if (legacyInspection.state === 'importable') {
    replaceProfile(legacyInspection.profile);
    saveMessage.value = `已从旧版 ${legacyInspection.sourceRoot} 安全预填；当前世界书尚未修改。`;
    return;
  }

  const title = parseWorldbookCharacterEntryTitle(entry.name, { content: entry.content });
  const staticFields = readStaticCharacterFields(entry.content);
  const fallbackProfile = createEmptyProfile(title.displayName ?? staticFields.姓名 ?? parseWorldbookCharacterDisplayName(entry.name));
  fallbackProfile.metadata = {
    ...(staticFields.性别 ? { sex: staticFields.性别 } : {}),
    ...(staticFields.种族 || title.raceText ? { race: staticFields.种族 || title.raceText || '' } : {}),
    ...(title.authorText ? { author: title.authorText } : {}),
    ...(title.descriptionText ? { author_note: title.descriptionText } : {}),
  };
  replaceProfile(fallbackProfile);
  saveMessage.value =
    inspection.state === 'malformed' || inspection.state === 'multiple'
      ? inspection.reason
      : legacyInspection.state === 'unsupported'
        ? legacyInspection.reason
        : hasUnmanagedVisualEjs(entry.content)
          ? '检测到旧版视觉代码，但无法安全自动读取；原内容不会被修改。'
          : '该角色尚未建立角色档案；已从条目名称预填姓名。';
}

function closeWorldbookPicker(event: KeyboardEvent) {
  if (worldbookPickerOpen.value) event.stopPropagation();
  worldbookPickerOpen.value = false;
}

function closeEntryPicker(event: KeyboardEvent) {
  if (entryPickerOpen.value) event.stopPropagation();
  entryPickerOpen.value = false;
}

function onEscape() {
  if (editorMode.value) {
    returnToModeSelection();
    return;
  }
  requestClose();
}

function showEditorNotice(message: string) {
  editorNotice.value = message;
  if (editorNoticeTimer !== null) window.clearTimeout(editorNoticeTimer);
  editorNoticeTimer = window.setTimeout(() => {
    editorNotice.value = '';
    editorNoticeTimer = null;
  }, 3600);
}


function targetKey() {
  return JSON.stringify([selectedWorldbookName.value, selectedEntryUid.value, proAutoTarget.value, hasSelectedWorldbookTarget.value]);
}
watch(flashStep, (step, previous) => {
  if (step === 2 && previous === 1) {
    openedChat = currentChatId();
    openedTarget = targetKey();
  }
}, { flush: 'sync' });
async function enterCanvas() {
  openedChat = currentChatId();
  openedTarget = targetKey();
  const revision = ++opening;
  const value = toFullSerializableProfile();
  if (!hasSelectedWorldbookTarget.value) {
    try { await refreshCurrentChatCharacters(); }
    catch { currentChatCharacters.value = []; }
  }
  if (revision !== opening || !proMode.value || openedTarget !== targetKey() || openedChat !== currentChatId()) return;
  session.value = {
    uploadPreflight: true,
    profile: value,
    target: saveTargetLabel.value,
    themeMode: props.themeMode,
    fontSizeAdjustment: props.fontSizeAdjustment,
    debugEnabled: props.debugEnabled,
    forceMobileLayout: !!editorDialog.value?.closest('.force-mobile-layout'),
    migration: legacyVisualInspection.value.state === 'importable',
    blocked: writeBlocked.value,
    chat: hasSelectedWorldbookTarget.value ? undefined : chatPreviewData(value.characterName, currentChatCharacters.value, chatPreviewName.value, value.aliases),
  };
  remoteDirty.value = false;
  editing.value = true;
}
let opening = 0;
watch(editing, open => { if (!open) { session.value = undefined; remoteDirty.value = false; } });
function leaveHosted(action: 'back' | 'change' | 'close') {
  if (action === 'close') requestClose();
  else if (action === 'change') changeCharacter();
  else returnToModeSelection();
}
function checkHostedTarget(characterName: string) {
  if (!session.value || !editing.value || !openedChat || openedChat !== currentChatId() || openedTarget !== targetKey()) {
    throw new Error('聊天或保存位置已切换，请导出档案后重新打开编辑器。');
  }
  if (!characterName || saving.value || applyingSavedProfile.value || writeBlocked.value || !checkTargetVersion(characterName)) {
    throw new Error('当前档案暂时无法写入，请核对版本和保存位置。');
  }
  if (!hasSelectedWorldbookTarget.value && matchCharacterProfile(characterName, getVariables({ type: 'chat' }).char_info?.profiles).kind === 'ambiguous') {
    throw new Error('姓名或别名对应多个档案，请选择一个完整档案姓名。');
  }
}
function confirmHostedSave(characterName: string, uploading: boolean) {
  checkHostedTarget(characterName);
  const info = uploading ? '将先同步 ImgBed 图库，拿到链接的人都能查看文件。\n\n' : '';
  const entry = hasSelectedWorldbookTarget.value ? selectedEntry.value : null;
  if (!entry) return window.parent.confirm(`${info}保存「${characterName}」到当前聊天世界书并立即应用？`);
  const migration = legacyVisualInspection.value;
  const notice = migration.state === 'importable' ? `\n\n旧版 ${migration.sourceRoot} 写入将升级为 char_info.profiles。` : '';
  return window.parent.confirm(`${info}确定用「${characterName}」更新这个角色条目？\n\n世界书：${selectedWorldbookName.value}\n条目：${entry.name || '#' + entry.uid}${notice}`);
}
async function saveHosted(value: CharacterProfile) {
  checkHostedTarget(value.characterName);
  saveState.value = 'idle';
  await saveProfile(false, value);
  return { ok: String(saveState.value) === 'success', message: String(saveState.value) === 'idle' ? '已取消，修改仍保留在画布中。' : saveMessage.value };
}
function readStatusGallerySnapshotFromCurrentChat(characterName: string): unknown[] | null {
  const chatVariables = getVariables({ type: 'chat' });
  const chatRecord = chatVariables && typeof chatVariables === 'object' ? (chatVariables as Record<string, unknown>) : {};
  const status = chatRecord.status;
  const externalGalleries =
    status && typeof status === 'object' ? (status as Record<string, unknown>).externalGalleries : undefined;
  const partners =
    externalGalleries && typeof externalGalleries === 'object'
      ? (externalGalleries as Record<string, unknown>).partners
      : undefined;
  const gallery =
    partners && typeof partners === 'object' ? (partners as Record<string, unknown>)[characterName] : undefined;
  return gallery && typeof gallery === 'object' && Array.isArray((gallery as Record<string, unknown>).images)
    ? ((gallery as Record<string, unknown>).images as unknown[])
    : null;
}

function scheduleFlashReturn() {
  flashSaveCelebrating.value = true;
  if (flashSaveSuccessTimer !== null) window.clearTimeout(flashSaveSuccessTimer);
  flashSaveSuccessTimer = window.setTimeout(() => {
    flashSaveSuccessTimer = null;
    if (dirtyDraft.value) return;
    if (props.onReturnToLibrary) {
      props.onReturnToLibrary();
      return;
    }
    emit('close');
  }, 700);
}

function updateSelectedContent(original: string, latest: string, value: CharacterProfile) {
  if (original !== latest) {
    const before = inspectManagedBlock(original);
    const after = inspectManagedBlock(latest);
    if (after.state === 'malformed' && after.newerVersion) throw new NewerProfileError(after.newerVersion);
    const variables = (block: typeof before) => block.state === 'valid' ? [block.profile.aliases, block.profile.customVariables, block.profile.portraitFraming] : undefined;
    if (JSON.stringify(variables(before)) !== JSON.stringify(variables(after))) {
      throw new Error('世界书中的别名、自定义变量或立绘构图已改变，请重新打开该条目后再保存。');
    }
  }
  return upsertManagedEjsBlockWithLegacyMigration(latest, value);
}

async function saveFlashProfile() {
  if (!canFlashSave.value) return;
  ensureFlashRows();
  syncFlashRoleUrls();
  await saveProfile(true);
}


async function saveProfile(flash: boolean, incoming?: CharacterProfile) {
  if (!checkTargetVersion(incoming?.characterName ?? profile.characterName)) return;
  const worldbookName = selectedWorldbookName.value;
  const entry = hasSelectedWorldbookTarget.value ? selectedEntry.value : null;

  const chatId = currentChatId();
  const checkChat = () => {
    if (!chatId || chatId !== currentChatId() || chatId !== openedChat || openedTarget !== targetKey()) {
      throw new Error('当前聊天已切换，未继续写入。');
    }
  };
  saving.value = true;
  saveState.value = 'idle';
  applyMessage.value = '';
  saveMessage.value = '正在保存角色档案…';
  try {
    checkChat();
    if (flash && quickPending.value) {
      saveMessage.value = '正在上传立绘…';
      await quickPanel.value!.save();
      checkChat();
      if (!uploadedPortrait.value || !profile.remoteGalleryUrl) throw new Error('立绘上传尚未完成，请返回上一步检查。');
      if (!checkTargetVersion(profile.characterName)) throw new Error('档案版本已改变，请重新打开编辑器。');
    }
    let submittedDraft = draftSnapshot();
    let normalizedProfile = normalizeProfile(incoming ?? toFullSerializableProfile());
    if (!entry) {
      const match = matchCharacterProfile(normalizedProfile.characterName, getVariables({ type: 'chat' }).char_info?.profiles);
      if (match.kind === 'ambiguous') throw new Error('姓名或别名对应多个档案，请选择一个完整档案姓名。');
      if (match.kind === 'matched') normalizedProfile.characterName = match.key;
    }
    let persistenceSummary: string;
    if (entry) {
      const updated = await updateWorldbookWith(worldbookName, items => {
        if (!items.some(item => item.uid === entry.uid)) throw new Error(`找不到世界书条目 #${entry.uid}。`);
        return items.map(item => item.uid === entry.uid
          ? { ...item, content: updateSelectedContent(entry.content, item.content, normalizedProfile) }
          : item);
      }, { render: 'immediate' });
      const saved = updated.find(item => item.uid === entry.uid);
      const inspection = saved && inspectManagedBlock(saved.content);
      if (inspection?.state !== 'valid' || JSON.stringify(inspection.profile) !== JSON.stringify(normalizedProfile)) {
        throw new Error('角色档案写入后的读回验证失败。');
      }
      if (selectedWorldbookName.value === worldbookName) entries.value = updated;
      persistenceSummary = '已更新原世界书角色条目';
    } else {
      const result = await saveAutomaticEntry(normalizedProfile);
      if (!incoming && draftSnapshot() === submittedDraft) {
        aliasText.value = (result.profile.aliases ?? []).join('\n');
        profile.portraitFraming = result.profile.portraitFraming;
        loadVariables(result.profile);
        submittedDraft = draftSnapshot();
      }
      normalizedProfile = result.profile;
      persistenceSummary = result.created ? '已建立角色档案条目' : '已更新角色档案条目';
    }
    if (incoming) replaceProfile(normalizedProfile);
    else cleanDraft.value = submittedDraft;
    const applied = await applyCurrentProfileToCurrentChat(normalizedProfile, checkChat);
    if (flash) flashProfileExists.value = true;
    saveState.value = 'success';
    if (!applied) {
      saveMessage.value = `✓ ${persistenceSummary}，但当前聊天即时应用失败；世界书中的保存内容不会丢失。`;
      showEditorNotice(applyMessage.value);
      return;
    }
    saveMessage.value = `✓ 「${normalizedProfile.characterName}」角色档案已保存并立即生效。`;
    if (flash) scheduleFlashReturn();
  } catch (error) {
    saveState.value = 'error';
    if (error instanceof NewerProfileError) setBlockedVersion(error.version);
    saveMessage.value = `保存失败：${error instanceof Error ? error.message : String(error)}`;
  } finally {
    saving.value = false;
  }
}

async function applyCurrentProfileToCurrentChat(currentProfile: CharacterProfile, checkChat: () => void): Promise<boolean> {
  applyingSavedProfile.value = true;
  applyMessage.value = '正在即时写入当前编辑资料、状态栏头像与状态栏相簿…';
  try {
    checkChat();
    const managedCode = buildManagedEjsBlock(currentProfile);
    const expectedStatusGalleryImages = buildStatusGalleryImages(currentProfile.gallery);
    const unsupportedStatusGalleryItems = countUnsupportedStatusGalleryItems(currentProfile.gallery);

    await evaluateManagedEjs(managedCode, props.debugEnabled, checkChat);
    checkChat();
    const appliedStatusGalleryImages = readStatusGallerySnapshotFromCurrentChat(currentProfile.characterName);
    if (JSON.stringify(appliedStatusGalleryImages) !== JSON.stringify(expectedStatusGalleryImages)) {
      throw new Error('status.externalGalleries 中的状态栏相簿没有正确写入。');
    }

    const chatVariables = getVariables({ type: 'chat' });
    const chatRecord = chatVariables && typeof chatVariables === 'object' ? (chatVariables as Record<string, unknown>) : {};
    const charInfo = chatRecord.char_info;
    const profiles = charInfo && typeof charInfo === 'object' ? (charInfo as { profiles?: unknown }).profiles : undefined;
    const appliedProfile =
      profiles && typeof profiles === 'object'
        ? (profiles as Record<string, unknown>)[currentProfile.characterName]
        : undefined;
    if (!appliedProfile || typeof appliedProfile !== 'object') {
      throw new Error('即时写入已执行，但当前聊天变量中没有读回该角色的 CharInfo profile。');
    }

    const appliedRecord = appliedProfile as Record<string, unknown>;
    if (JSON.stringify(appliedRecord.portrait_framing ?? {}) !== JSON.stringify(currentProfile.portraitFraming ?? {})) {
      throw new Error('即时写入后的立绘构图与档案不一致。');
    }
    if (JSON.stringify(appliedRecord.aliases ?? []) !== JSON.stringify(currentProfile.aliases ?? [])) {
      throw new Error('即时写入后的角色别名与档案不一致。');
    }
    for (const [key, value] of Object.entries(currentProfile.customVariables ?? {})) {
      if (JSON.stringify(appliedRecord[key]) !== JSON.stringify(value)) throw new Error(`自定义变量“${key}”写入后不一致。`);
    }
    const expectedGallery = currentProfile.gallery.map(image => ({
      title: image.title,
      sources: [...image.sources],
      ...(image.thumbnail ? { thumbnail: image.thumbnail } : {}),
      ...(image.viewerVisible === false ? { viewer_visible: false } : {}),
    }));
    if (JSON.stringify(appliedRecord.gallery ?? null) !== JSON.stringify(expectedGallery)) {
      throw new Error('即时写入已执行，但 char_info.profiles 中的 gallery 与当前编辑内容不一致。');
    }

    const status = chatRecord.status;
    const expectedAvatarUrl = currentProfile.avatarUrl.trim();
    if (expectedAvatarUrl) {
      const externalAvatars = status && typeof status === 'object' ? (status as Record<string, unknown>).externalAvatars : undefined;
      const partners =
        externalAvatars && typeof externalAvatars === 'object'
          ? (externalAvatars as Record<string, unknown>).partners
          : undefined;
      const avatar =
        partners && typeof partners === 'object'
          ? (partners as Record<string, unknown>)[currentProfile.characterName]
          : undefined;
      const appliedAvatarUrl =
        avatar && typeof avatar === 'object' && typeof (avatar as Record<string, unknown>).url === 'string'
          ? ((avatar as Record<string, unknown>).url as string)
          : '';
      if (appliedAvatarUrl !== expectedAvatarUrl) {
        throw new Error('即时写入已执行，但 status.externalAvatars 中的状态栏头像没有正确写入。');
      }
    }

    if (unsupportedStatusGalleryItems > 0) {
      showEditorNotice(
        `状态栏相簿已同步 ${expectedStatusGalleryImages.length} 张图片；另有 ${unsupportedStatusGalleryItems} 项视频或无法识别为图片的媒体未同步到状态栏（仍保留在 CharInfo 相簿）。`,
      );
    }

    await props.onForceRefresh?.();
    const appliedParts = [`CharInfo 图库 ${currentProfile.gallery.length} 张`, `状态栏相簿 ${expectedStatusGalleryImages.length} 张`];
    if (expectedAvatarUrl) appliedParts.push('状态栏头像');
    applyMessage.value = `已即时写入「${currentProfile.characterName}」（${appliedParts.join('、')}）并刷新 CharInfo。`;
    console.info('[CharInfo Profile Editor] Current profile applied to current chat', {
      character: currentProfile.characterName,
      statusGalleryImages: expectedStatusGalleryImages.length,
    });
    return true;
  } catch (error) {
    console.error('[CharInfo Profile Editor] Failed to apply current profile:', error);
    applyMessage.value = `即时写入失败：${error instanceof Error ? error.message : String(error)}`;
    return false;
  } finally {
    applyingSavedProfile.value = false;
  }
}

watch([entryInspection, () => profile.characterName], ([entry, name], [, oldName]) => {
  if (entry.state === 'malformed' && entry.newerVersion) setBlockedVersion(entry.newerVersion);
  else if (blockedVersion.value || name !== oldName && entry.state === 'valid') checkTargetVersion(name);
});

watch(selectedWorldbookName, worldbookName => {
  // Entry IDs are only unique within one worldbook.
  selectedEntryUid.value = null;
  entrySearch.value = '';
  entryPickerOpen.value = false;
  selectedWorldbookEntriesLoad = loadEntries(worldbookName);
});
watch(selectedEntryUid, uid => {
  if (uid === null) {
    if (modeSelection.value || proAutoTarget.value || (flashMode.value && flashSource.value !== 'worldbook')) return;
    void loadSelectedEntryProfile();
    if (proMode.value) editing.value = false;
    return;
  }

  if (proMode.value && proSource.value !== 'worldbook') return;
  if (proMode.value) proAutoTarget.value = false;
  void loadSelectedEntryProfile();
});

onMounted(() => {
  const initialCharacterName = props.initialCharacterName.trim();
  if (initialCharacterName) {
    profile.characterName = initialCharacterName;
    checkTargetVersion(initialCharacterName);
  }
  cleanDraft.value = draftSnapshot();
  if (hasInitialWorldbookTarget.value) void loadWorldbooks();
});

onBeforeUnmount(() => {
  if (flashSaveSuccessTimer !== null) {
    window.clearTimeout(flashSaveSuccessTimer);
    flashSaveSuccessTimer = null;
  }
  if (editorNoticeTimer !== null) {
    window.clearTimeout(editorNoticeTimer);
    editorNoticeTimer = null;
  }
});
</script>

<style scoped lang="scss" src="./editor.scss"></style>
