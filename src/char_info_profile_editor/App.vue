<template>
  <div class="manager-root" :class="managerThemeClass(props.themeMode)">
    <button class="backdrop" type="button" aria-label="关闭管理器" @click="requestClose"></button>

    <div v-if="editorNotice" class="editor-notice" role="alert" aria-live="assertive">
      {{ editorNotice }}
    </div>

    <main
      v-dialog-focus="onEscape"
      tabindex="-1"
      class="manager-dialog"
      :class="{ onboarding: !proMode }"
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

      <header class="dialog-header">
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
              {{ flashMode ? '快速建立' : `完整编辑 · ${activeStep}/${steps.length}` }}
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
          <button
            v-if="proMode"
            class="secondary-button viewer-preview-trigger"
            type="button"
            :disabled="!canPreviewViewer"
            @click="openViewerPreview"
          >
            预览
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
              <small>用图片直链添加一张立绘。</small>
              <span class="mode-choice-action">{{ editorContextName ? '添加图片' : '选择角色' }} <span aria-hidden="true">→</span></span>
            </button>
            <button class="mode-choice-card pro" type="button" :disabled="hasInitialWorldbookTarget && loadingWorldbooks" @click="selectEditorMode('pro')">
              <ModeIllustration />
              <strong>完整编辑</strong>
              <small>上传图片，编辑相册、配色和故事。</small>
              <span class="mode-choice-action">打开编辑器 <span aria-hidden="true">→</span></span>
            </button>
          </div>
          <div class="mode-footnote"><span>支持档案格式 {{ PROFILE_FORMAT_RANGE }}</span></div>
        </section>

        <form v-else-if="flashMode" class="flash-mode-editor" novalidate @submit.prevent="saveFlashProfile">
          <div class="flash-mode-gallery flash-onboarding">
            <div class="flash-progress" aria-label="快速建立进度">
              <span :aria-current="flashStep === 1 ? 'step' : undefined" :class="{ active: flashStep === 1, complete: flashStep > 1 }">1 · 角色</span>
              <span :aria-current="flashStep === 2 ? 'step' : undefined" :class="{ active: flashStep === 2, complete: flashStep > 2 }">2 · 图片</span>
              <span :aria-current="flashStep === 3 ? 'step' : undefined" :class="{ active: flashStep === 3 }">3 · 确认</span>
            </div>

            <section v-if="flashStep === 1" class="flash-tutorial-step">
              <div class="flash-mode-heading">
                <h2>选择角色</h2>
                <p>想更新已有条目？请从世界书选择。</p>
              </div>

              <div class="flash-source-grid" role="group" aria-label="角色来源">
                <button v-for="source in characterSources" :key="source.id" type="button" :aria-pressed="flashSource === source.id" :class="{ active: flashSource === source.id }" @click="chooseCharacterSource(source.id)">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="source.path" /></svg>
                  <strong>{{ source.label }}</strong>
                </button>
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

            <section v-else-if="flashStep === 2" class="flash-tutorial-step flash-picture-step">
              <div class="flash-mode-heading">
                <h2>为「{{ profile.characterName }}」添加立绘</h2>
                <p>这张图会作为主立绘。现有的作者资料、配色和其他图库内容都会保留。</p>
              </div>

              <div class="flash-picture-fields">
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
                <label class="flash-mode-url-field">
                  <span>角色别名（可选，每行一个）</span>
                  <textarea v-model="aliasText" rows="2" placeholder="例如：本名"></textarea>
                </label>
                <div class="flash-direct-link-tip">
                  <details>
                    <summary>什么是图片直链？</summary>
                    <p>打开后只显示图片，例如 https://example.com/portrait.png 。图床的相册页 / 分享页不能直接使用。</p>
                  </details>
                  <button type="button" class="upload-shortcut" @click="openFlashUpload">只有本地图片？转到完整编辑上传 →</button>
                </div>
              </div>
              <div class="flash-image-preview" :class="{ ready: flashImageReady }">
                <img v-if="flashImageReady && !flashPreviewFailed" :key="primaryFlashImageUrl" :src="primaryFlashImageUrl" alt="角色图片预览" referrerpolicy="no-referrer" @error="flashPreviewFailed = true" />
                <span v-else-if="flashPreviewFailed" role="alert">图片加载失败，请检查链接或图床访问权限。</span>
                <span v-else>{{ primaryFlashImageUrl.trim() ? '这个网址还不是可用的图片直链' : '贴上图片直链后会在这里预览' }}</span>
              </div>

              <div class="flash-step-actions">
                <button
                  v-if="!hasInitialWorldbookTarget && !props.initialCharacterName.trim()"
                  type="button"
                  class="secondary-button wizard-back-button"
                  @click="flashStep = 1"
                >
                  上一步
                </button>
                <span v-else></span>
                <button type="button" class="primary-button" @click="continueFlashImage">{{ flashPreviewFailed ? '重试加载' : '下一步：确认' }}</button>
              </div>
            </section>

            <section v-else class="flash-tutorial-step">
              <div class="flash-mode-heading">
                <span class="mode-eyebrow">快速建立 · 3 / 3</span>
                <h2>确认角色和保存位置</h2>
                <p>确认后将保存档案，并刷新当前聊天中的角色卡。</p>
              </div>

              <div class="flash-confirm-card">
                <img v-if="flashImageReady && !flashPreviewFailed" :src="primaryFlashImageUrl" alt="角色图片预览" referrerpolicy="no-referrer" @error="flashPreviewFailed = true" />
                <div>
                  <strong>{{ profile.characterName }}</strong>
                  <span>{{ flashTargetLabel }}</span>
                  <span v-if="flashPreviewFailed" role="alert">图片加载失败，请返回上一步检查链接。</span>
                </div>
              </div>

              <div v-if="saveState !== 'idle' || saving || validationErrors.length" class="save-feedback flash-save-feedback" aria-live="polite">
                <strong :class="{ success: saveState === 'success', error: saveState === 'error' }">{{ saveMessage }}</strong>
                <span v-if="validationErrors.length">{{ validationErrors[0] }}</span>
                <span v-else-if="applyMessage && saveState !== 'success'">{{ applyMessage }}</span>
              </div>

              <div class="flash-step-actions">
                <button type="button" class="secondary-button wizard-back-button" @click="flashStep = 2">上一步</button>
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
                        : flashProfileExists
                          ? '保存并立即生效'
                          : '建立并立即生效'
                  }}
                </button>
              </div>
            </section>
          </div>
        </form>

        <nav v-else-if="proMode" class="wizard-step-nav" aria-label="角色档案编辑步骤">
          <div class="wizard-nav-header">
            <span>配置流程</span>
            <strong>{{ activeStep }} / {{ steps.length }}</strong>
          </div>

          <button
            v-for="step in steps"
            :key="step.id"
            type="button"
            :class="{ active: activeStep === step.id, complete: isStepComplete(step.id) }"
            :disabled="!canVisitStep(step.id)"
            :aria-current="activeStep === step.id ? 'step' : undefined"
            @click="goToStep(step.id)"
          >
            <span class="wizard-step-index">{{ isStepComplete(step.id) ? '✓' : step.id }}</span>
            <span class="wizard-step-copy">
              <strong>{{ step.title }}</strong>
            </span>
            <small class="wizard-step-short-label">{{ step.shortLabel }}</small>
          </button>

          <div class="wizard-nav-context">
            <strong>{{ profile.characterName || selectedEntry?.name || '尚未选择角色' }}</strong>
          </div>
        </nav>

        <aside
          v-if="proMode"
          id="manager-step-1"
          class="target-panel wizard-step-section"
          :class="{ 'is-collapsed': activeStep !== 1 }"
        >
          <div class="mobile-section-toggle mobile-target-toggle">
            <span class="step-number">1</span>
            <span class="mobile-section-copy">
              <strong>这个角色在哪里？</strong>
              <small>{{ selectedEntry?.name || (proAutoTarget ? '稍后自动建立保存位置' : '尚未选择角色') }}</small>
            </span>
          </div>

          <div id="target-panel-content" class="target-panel-content">
            <section class="target-section">
              <div class="section-title-row">
                <div>
                  <span class="step-label">步骤 1</span>
                  <h2>这个角色在哪里？</h2>
                </div>
                <button
                  class="icon-button"
                  type="button"
                  title="重新读取"
                  :disabled="loadingWorldbooks"
                  @click="loadWorldbooks"
                >
                  ↻
                </button>
              </div>

              <div class="current-character">
                <span>当前角色卡</span>
                <strong>{{ currentCharacterName || '未打开角色卡' }}</strong>
              </div>

              <div class="pro-source-shortcuts">
                <button type="button" class="secondary-button" @click="toggleProCurrentChatPicker">
                  从当前聊天选角色
                </button>
                <button type="button" class="secondary-button" @click="useAutomaticProfileTarget">
                  直接填名，自动建档
                </button>
              </div>

              <div v-if="proCurrentChatPickerOpen" class="pro-current-chat-picker">
                <label class="field">
                  <span class="field-label">当前聊天角色</span>
                  <input v-model="currentChatCharacterSearch" type="search" autocomplete="off" placeholder="搜索角色名" />
                </label>
                <div class="flash-character-results">
                  <button
                    v-for="character in filteredCurrentChatCharacters"
                    :key="character.name"
                    type="button"
                    @click="chooseCurrentChatCharacter(character)"
                  >
                    <strong>{{ character.name }}</strong>
                    <small>{{ character.race || '点击选择并自动预填' }}</small>
                  </button>
                  <p v-if="filteredCurrentChatCharacters.length === 0">当前聊天没有可读取的角色关系资料。</p>
                </div>
              </div>

              <div class="target-divider"><span>或选择已有世界书角色</span></div>

              <div class="field">
                <span class="field-label">搜索并选择世界书</span>
                <div class="entry-combobox" @focusout="onWorldbookPickerFocusout">
                  <input
                    v-model="worldbookSearch"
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
                    type="search"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-controls="entry-options"
                    :aria-expanded="entryPickerOpen"
                    placeholder="输入名称或点击选择"
                    :disabled="entries.length === 0"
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
                    :disabled="entries.length === 0"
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
            </section>

            <section class="safety-note">
              <strong>档案保存范围</strong>
              <p>保存时会写入立绘、配色和展示文案等档案资料。选择已有世界书条目时，原有角色设定正文会保留。</p>
            </section>

            <div class="wizard-step-actions">
              <span></span>
              <button type="button" class="primary-button" @click="goToStep(2)">
                下一步：角色档案
              </button>
            </div>
          </div>
        </aside>

        <form v-if="proMode" v-show="activeStep !== 1" class="editor-panel" novalidate @submit.prevent="saveToEntry">
          <section
            id="manager-step-2"
            class="form-section wizard-step-section"
            :class="{ 'is-collapsed': activeStep !== 2 }"
          >
            <div class="mobile-section-toggle">
              <span class="step-number">2</span>
              <span class="mobile-section-copy">
                <strong>角色档案</strong>
                <small>{{ profile.characterName || '填写姓名、性别与种族' }}</small>
              </span>
            </div>

            <div class="section-heading">
              <span class="step-number">2</span>
              <div>
                <h2>角色档案</h2>
              </div>
            </div>

            <div id="manager-step-2-content" class="mobile-step-content">
              <section class="metadata-editor-panel basic-profile-panel">
                <div class="metadata-editor-heading">
                  <div>
                    <h3>基本资料</h3>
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
                    <span class="field-label">角色别名（可选，每行一个）</span>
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
                    建议 12–32 字；超过 48 字时，首页最多显示三行，完整内容仍会保存。
                  </small>
                </label>
                <div ref="storyPanel" class="story-editor-panel">
                  <div class="story-editor-heading">
                    <h4>角色故事</h4>
                    <button type="button" class="secondary-button story-add-button" @click="addStorySection">＋ 添加故事段落</button>
                  </div>

                  <p v-if="profile.metadata.storySections.length === 0" class="story-editor-empty">
                    故事选填。添加段落后请填写标题和内容，不需要的段落可以删除。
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

              <section class="metadata-editor-panel">
                <div class="story-editor-heading">
                  <h3>自定义变量</h3>
                  <button type="button" class="secondary-button" @click="variables.push({ name: '', type: 'text', raw: '' })">＋ 添加变量</button>
                </div>
                <p class="story-editor-empty">供其他脚本读取。比如填入 role_color，选择文本，值填 #A9DBC3。</p>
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
                        作者、版本和作者说明都可选，不影响角色卡显示。填写后会保存到角色档案 metadata；角色资料库会优先读取这里的作者和版本，再回退到可解析的世界书条目标题，因此比只依赖条目名更稳定。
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

              <div class="wizard-step-actions">
                <button type="button" class="secondary-button wizard-back-button" @click="goToStep(1)">上一步</button>
                <button
                  type="button"
                  class="primary-button"
                  @click="goToStep(3)"
                >
                  下一步：主题颜色
                </button>
              </div>
            </div>
          </section>

          <section
            id="manager-step-3"
            class="form-section wizard-step-section"
            :class="{ 'is-collapsed': activeStep !== 3 }"
          >
            <div class="mobile-section-toggle">
              <span class="step-number">3</span>
              <span class="mobile-section-copy">
                <strong>主题颜色</strong>
                <small>{{ customizeColors ? '已启用自定义配色' : '使用默认配色' }}</small>
              </span>
            </div>

            <div class="section-heading">
              <span class="step-number">3</span>
              <div>
                <h2>配色与纹章</h2>
              </div>
            </div>

            <div id="manager-step-3-content" class="mobile-step-content">
              <label class="color-custom-toggle">
                <input v-model="customizeColors" type="checkbox" @change="onCustomizeColorsChange" />
                <span>
                  <strong>启用自定义主题颜色</strong>
                  <small>{{ customizeColors ? '正在使用自定义颜色' : '使用默认配色' }}</small>
                </span>
              </label>

              <p v-if="customizeColors" class="color-guidance">
                默认立绘卡直接使用所选背景色，装饰色用于藤纹与挂旗刺绣。字号跟随玩家设置。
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
              <div class="wizard-step-actions">
                <button type="button" class="secondary-button wizard-back-button" @click="goToStep(2)">上一步</button>
                <button type="button" class="primary-button" @click="goToStep(4)">下一步：相册与头像</button>
              </div>
            </div>
          </section>

          <section
            id="manager-step-4"
            class="form-section wizard-step-section"
            :class="{ 'is-collapsed': activeStep !== 4 }"
          >
            <div class="mobile-section-toggle">
              <span class="step-number">4</span>
              <span class="mobile-section-copy">
                <strong>相册与头像</strong>
                <small>{{ configuredGalleryCount }} 张已填写图片</small>
              </span>
            </div>

            <div class="section-heading">
              <span class="step-number">4</span>
              <div>
                <h2>相册与头像</h2>
                <p>第一张图片会作为主立绘；状态栏头像可直接从相册选择，或单独使用一张头像图片。</p>
              </div>
            </div>

            <div id="manager-step-4-content" class="mobile-step-content">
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
                @previous="goToStep(3)"
                @next="goToStep(5)"
              />
            </div>
          </section>

          <section
            id="manager-step-5"
            class="output-section wizard-step-section"
            :class="{ 'is-collapsed': activeStep !== 5 }"
          >
            <div class="mobile-section-toggle">
              <span class="step-number">5</span>
              <span class="mobile-section-copy">
                <strong>确认写入</strong>
              </span>
            </div>

            <div class="output-heading">
              <div>
                <h2>写入预览</h2>
                <p>{{ generatedCode ? `${generatedCode.split('\n').length} 行内容` : '填写完整后生成' }}</p>
              </div>
              <button
                type="button"
                class="secondary-button"
                :class="{ 'copy-success': copyState === 'success' }"
                :disabled="!generatedCode"
                @click="copyEjs"
              >
                {{ copyState === 'success' ? '✓ 已复制' : '复制写入内容' }}
              </button>
            </div>

            <details>
              <summary>查看写入内容</summary>
              <pre>{{ generatedCode || '尚未生成可写入内容。' }}</pre>
            </details>

            <div class="wizard-step-actions wizard-step-actions-final">
              <button type="button" class="secondary-button" :disabled="!canPreviewViewer" @click="openViewerPreview">预览角色卡</button>
              <button type="button" class="secondary-button wizard-back-button" @click="goToStep(4)">上一步</button>
            </div>

            <div class="save-bar">
              <div class="save-feedback" aria-live="polite">
                <strong :class="{ success: saveState === 'success', error: saveState === 'error' }">
                  {{ saveMessage }}
                </strong>
                <span v-if="validationErrors.length">{{ validationErrors[0] }}</span>
                <span v-if="applyMessage">{{ applyMessage }}</span>
              </div>
              <div class="save-actions">
                <button
                  class="primary-button"
                  type="submit"
                  :disabled="!canSave"
                  title="保存角色档案，并立即同步当前聊天变量、状态栏与角色卡"
                >
                  {{
                    saving || applyingSavedProfile
                      ? '正在保存并应用…'
                      : legacyVisualInspection.state === 'importable'
                        ? '升级、保存并立即生效'
                        : '保存并立即生效'
                  }}
                </button>
              </div>
            </div>
          </section>
        </form>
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
import ReadingColors from './components/ReadingColors.vue';
import FlagPicker from './components/FlagPicker.vue';
import EmblemPicker from './components/EmblemPicker.vue';
import { DEFAULT_CHAR_INFO_THEME_MODE, managerThemeClass, type CharInfoThemeMode } from '../char_info_shared/managerTheme';
import {
  DEFAULT_VIEWER_DEBUG_ENABLED,
  DEFAULT_VIEWER_FONT_SIZE_ADJUSTMENT,
} from '../char_info_shared/viewerUiDefaults';
import { copyTextWithDocumentSelection, copyTextWithFallback } from './clipboard';
import ModeIllustration from './components/ModeIllustration.vue';
import NameFrame from '../char_info_viewer/folio/NameFrame.vue';
import GalleryStep from './components/GalleryStep.vue';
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
  DEFAULT_RACE_COLOR,
  DEFAULT_TIER_COLOR,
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
import { isSupportedRemoteImageUrl, isSupportedRemoteMediaUrl } from '../char_info_shared/remoteMediaUrl';
import { buildCurrentWorldbookList, buildWorldbookList } from '../char_info_shared/worldbookList';
import { parseVariableRows, variableRows, type VariableRow } from '../char_info_shared/customVariables';
import { resolveCharacterProfileMatch } from '../char_info_viewer/services/themeService';
import ViewerApp from '../char_info_viewer/App.vue';
import { evaluateManagedEjs } from './ejsRuntime';
import {
  readFlashProfileFromChatVariables,
  saveFlashProfileToCurrentChatWorldbook,
} from './flashProfile';
import {
  chatPreviewData,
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

type StepId = 1 | 2 | 3 | 4 | 5;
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
const galleryStep = ref<InstanceType<typeof GalleryStep> | null>(null);
const steps: { id: StepId; shortLabel: string; title: string }[] = [
  { id: 1, shortLabel: '来源', title: '选择角色来源' },
  { id: 2, shortLabel: '档案', title: '填写角色档案' },
  { id: 3, shortLabel: '配色', title: '配色与纹章' },
  { id: 4, shortLabel: '相册', title: '整理相册与头像' },
  { id: 5, shortLabel: '保存', title: '确认并保存' },
];
const editorMode = ref<EditorMode | null>(null);
const modeSelection = computed(() => editorMode.value === null);
const flashMode = computed(() => editorMode.value === 'flash');
const proMode = computed(() => editorMode.value === 'pro');
const flashProfileExists = ref(false);
const flashStep = ref<FlashStep>(1);
const flashManualName = ref('');
const flashSource = ref<CharacterSource | null>(null);
const currentChatCharacters = ref<EncounteredCharacterRecord[]>([]);
const currentChatCharacterSearch = ref('');
const proAutoTarget = ref(false);
const proCurrentChatPickerOpen = ref(false);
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
const activeStep = ref<StepId>(1);
const furthestStep = ref<StepId>(1);
const folioPalettes = [
  { name: '月桂', thread: '#AFCDA9', dye: '#247462' },
  { name: '鸢尾', thread: '#D7B8FF', dye: '#6747A6' },
  { name: '蔷薇', thread: '#F8ABB3', dye: '#AD354E' },
  { name: '琥珀', thread: '#F3CD84', dye: '#B07427' },
  { name: '潮汐', thread: '#8DE1EC', dye: '#1867AE' },
];
const customizeColors = ref(false);
const saving = ref(false);
const applyingSavedProfile = ref(false);
const flashSaveCelebrating = ref(false);
const saveState = ref<'idle' | 'success' | 'error'>('idle');
const copyState = ref<'idle' | 'success'>('idle');
const saveMessage = ref('选择世界书条目后即可写入。');
const applyMessage = ref('');
const editorNotice = ref('');
let flashSaveSuccessTimer: number | null = null;
let copyFeedbackTimer: number | null = null;
let editorNoticeTimer: number | null = null;
let nextImageId = 1;
let nextStorySectionId = 1;
const loadError = ref('');

const viewerPreviewOpen = ref(false);
const viewerPreviewSource = ref<ProfileEditorViewerPreviewSource>('sample');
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
const chatPreviewName = ref('');
const profileRevision = ref(0);
const variables = ref<VariableRow[]>([]);
const parsedVariables = computed(() => parseVariableRows(variables.value));
let originalVariables: CharacterProfile['customVariables'];
let originalAliases: string[] = [];

function normalizeVariableType(row: VariableRow) {
  if (row.type === 'boolean' && row.raw !== 'true') row.raw = 'false';
}

function loadVariables(value: CharacterProfile) {
  variables.value = variableRows(value.customVariables);
  originalVariables = value.customVariables;
  originalAliases = value.aliases ?? [];
}

function saveAutomaticEntry(value: CharacterProfile) {
  return saveFlashProfileToCurrentChatWorldbook(value, originalVariables, originalAliases);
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
    manualName: flashManualName.value,
    aliasText: aliasText.value,
    variables: variables.value,
    gallery: profile.gallery.map(({ title, sources, thumbnail, viewerVisible }) => ({ title, sources, thumbnail, viewerVisible })),
  });
}
const cleanDraft = ref(draftSnapshot());
const dirtyDraft = computed(() => !!galleryStep.value?.hasUnsavedUploads || draftSnapshot() !== cleanDraft.value);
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
defineExpose({ confirmDiscard });

function replaceProfile(value: CharacterProfile) {
  profileRevision.value += 1;
  chatPreviewName.value = '';
  loadVariables(value);
  const editable = toEditableProfile(value);
  profile.characterName = editable.characterName;
  aliasText.value = (editable.aliases ?? []).join('\n');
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
  return '从当前聊天或世界书选角色，也可以直接填名。';
});
const characterSources = [
  { id: 'manual', label: '直接填名', path: 'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3M12 20h9' },
  { id: 'current-chat', label: '当前聊天', path: 'M4 4h16a1 1 0 011 1v11a1 1 0 01-1 1H10l-6 4v-4H3V5a1 1 0 011-1ZM7 9h10M7 13h6' },
  { id: 'worldbook', label: '从世界书找', path: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14' },
] as const;
const flashNameInput = ref<HTMLInputElement | null>(null);
const flashPreviewFailed = ref(false);
const flashUrlInput = ref<HTMLInputElement | null>(null);
const flashUrlAttempted = ref(false);
const primaryFlashImageUrl = computed(() => profile.gallery[0]?.sources[0] ?? '');
watch(primaryFlashImageUrl, () => { flashPreviewFailed.value = false; });
const flashImageReady = computed(() => {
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
const hasValidProfileMedia = computed(
  () =>
    profile.gallery.some(image => image.sources.some(source => isSupportedRemoteMediaUrl(source))) ||
    (!!profile.remoteGalleryUrl?.trim() && isHttpsUrl(profile.remoteGalleryUrl)),
);
const flashTargetLabel = computed(() => {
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
const canPreviewViewer = computed(() => proMode.value && profile.characterName.trim().length > 0 && !galleryStep.value?.galleryBlock);
const viewerPreviewProfile = computed(() => toFullSerializableProfile());
const viewerChatData = computed(() => chatPreviewData(profile.characterName, currentChatCharacters.value, chatPreviewName.value, viewerPreviewProfile.value.aliases));
const viewerPreviewData = computed(() => {
  if (viewerPreviewSource.value === 'chat') return viewerChatData.value;
  if (viewerPreviewSource.value === 'sample') return buildProfileEditorViewerPreviewData(viewerPreviewProfile.value);
  return undefined;
});
const viewerPreviewYaml = computed(() =>
  viewerPreviewSource.value === 'pasted' ? resolveProfileEditorViewerPreviewYaml(viewerPreviewProfile.value, 'pasted', viewerPreviewPastedText.value) : '',
);
const viewerPreviewVisualOverride = computed(() => buildProfileEditorViewerVisualOverride(viewerPreviewProfile.value));
const viewerPreviewKey = computed(
  () => `${selectedEntryUid.value ?? 'none'}:${profile.characterName.trim()}:${viewerPreviewSource.value}`,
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
const configuredGalleryCount = computed(
  () => profile.gallery.filter(image => image.sources.some(source => isHttpsUrl(source))).length,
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

const storyPanel = ref<HTMLElement | null>(null);
const storyAttempted = ref(false);
const incompleteStory = computed(() => profile.metadata.storySections.some(section => !section.title.trim() || !section.content.trim()));
const validationErrors = computed(() => [
  ...(galleryStep.value?.galleryBlock ? [galleryStep.value.galleryBlock] : []),
  ...(incompleteStory.value ? ['请补全故事段落的标题和内容，或删除未完成的段落。'] : []),
  ...(!hasSelectedWorldbookTarget.value && profile.characterName && matchCharacterProfile(profile.characterName, getVariables({ type: 'chat' }).char_info?.profiles).kind === 'ambiguous'
    ? ['该姓名或别名对应多个档案，请选择一个完整档案姓名。'] : []),
  ...parsedVariables.value.errors.filter(Boolean),
  ...new Set(
    validateProfile(toFullSerializableProfile(), {
      pendingRemoteUpload: !!galleryStep.value?.hasPendingUploadMedia,
    }),
  ),
]);

const generatedCode = computed(() => {
  if (validationErrors.value.length > 0) return '';
  try {
    return buildManagedEjsBlock(toSerializableProfile());
  } catch {
    return '';
  }
});

const writeBlocked = computed(
  () =>
    !!blockedVersion.value ||
    entryInspection.value.state === 'malformed' ||
    entryInspection.value.state === 'multiple' ||
    (hasLegacyVisualEjs.value && legacyVisualInspection.value.state !== 'importable'),
);

const canSave = computed(
  () =>
    (proAutoTarget.value || hasSelectedWorldbookTarget.value) &&
    !writeBlocked.value &&
    validationErrors.value.length === 0 &&
    !galleryStep.value?.hasPendingUploadMedia &&
    !saving.value &&
    !applyingSavedProfile.value,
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

async function toggleProCurrentChatPicker() {
  proCurrentChatPickerOpen.value = !proCurrentChatPickerOpen.value;
  if (proCurrentChatPickerOpen.value) await refreshCurrentChatCharacters();
}

function loadProfileFromCurrentChat(characterName: string): boolean {
  const name = characterName.trim();
  if (!name) return false;
  const manualBaseline = flashSource.value === 'manual' ? cleanDraft.value : null;
  const chat = getVariables({ type: 'chat' });
  const existingProfile = checkTargetVersion(name, chat) ? readFlashProfileFromChatVariables(name, chat) : null;
  replaceProfile(existingProfile ?? createEmptyProfile(name));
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
  if (source === 'manual') {
    await nextTick();
    flashNameInput.value?.focus();
  }
}

function chooseCurrentChatCharacter(character: EncounteredCharacterRecord) {
  flashSource.value = 'current-chat';
  proAutoTarget.value = true;
  proCurrentChatPickerOpen.value = false;
  selectedEntryUid.value = null;
  selectedWorldbookName.value = '';
  loadProfileFromCurrentChat(character.name);
  ensureFlashRows();
  syncFlashRoleUrls();
  if (flashMode.value) {
    flashStep.value = 2;
    return;
  }
  furthestStep.value = Math.max(furthestStep.value, 2) as StepId;
  goToStep(2);
}

function useAutomaticProfileTarget() {
  proAutoTarget.value = true;
  selectedEntryUid.value = null;
  selectedWorldbookName.value = '';
  if (!profile.characterName.trim()) replaceProfile(createEmptyProfile());
  furthestStep.value = Math.max(furthestStep.value, 2) as StepId;
  goToStep(2);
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

async function openFlashUpload() {
  proAutoTarget.value = !hasSelectedWorldbookTarget.value;
  editorMode.value = 'pro';
  goToStep(4);
  await nextTick();
  galleryStep.value?.openUpload();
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
  refreshCurrentChatCharacters();
  if (hasInitialWorldbookTarget.value) {
    if (worldbooks.value.length === 0 || !selectedEntry.value) await loadWorldbooks();
    if (selectedEntry.value) {
      await loadSelectedEntryProfile();
      furthestStep.value = Math.max(furthestStep.value, 2) as StepId;
      goToStep(2);
      return;
    }
  }

  const characterName = props.initialCharacterName.trim();
  if (characterName) {
    proAutoTarget.value = true;
    loadProfileFromCurrentChat(characterName);
    furthestStep.value = Math.max(furthestStep.value, 2) as StepId;
    goToStep(2);
    return;
  }

  if (profile.characterName.trim() && (hasSelectedWorldbookTarget.value || flashSource.value)) {
    proAutoTarget.value = !hasSelectedWorldbookTarget.value;
    furthestStep.value = Math.max(furthestStep.value, 2) as StepId;
    goToStep(2);
    return;
  }

  if (!selectedWorldbookName.value) await loadWorldbooks();
  goToStep(1);
}

function returnToModeSelection() {
  if (!confirmDiscard()) return;
  closeViewerPreview();
  editorMode.value = null;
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
    if (props.initialEntryUid !== undefined) {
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

function isNarrowViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches;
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
  try {
    await refreshCurrentChatCharacters();
  } catch (error) {
    currentChatCharacters.value = [];
    console.warn('[CharInfo] 预览无法读取当前聊天角色', error);
    showEditorNotice('未能读取聊天变量，已使用示例资料。');
  }
  viewerPreviewSource.value = viewerChatData.value && !hasSelectedWorldbookTarget.value ? 'chat' : 'sample';
  viewerPreviewOpen.value = true;
  void initializeViewerPreviewScale();
}

function closeViewerPreview() {
  viewerPreviewResizeObserver?.disconnect();
  viewerPreviewResizeObserver = null;
  viewerPreviewOpen.value = false;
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

function canVisitStep(step: StepId): boolean {
  if (step === 1) return true;
  if (step === 2) return hasSelectedWorldbookTarget.value || proAutoTarget.value;
  if (!profile.characterName.trim()) return false;
  if (step === 5) return hasValidProfileMedia.value && !galleryStep.value?.galleryBlock;
  return true;
}

function isStepComplete(step: StepId): boolean {
  if (step === 1) return hasSelectedWorldbookTarget.value || proAutoTarget.value;
  if (step === 2) return profile.characterName.trim().length > 0 && !incompleteStory.value;
  if (step === 3) return furthestStep.value > 3;
  if (step === 4) return hasValidProfileMedia.value && !galleryStep.value?.galleryBlock && furthestStep.value > 4;
  return saveState.value === 'success';
}

function showEditorNotice(message: string) {
  editorNotice.value = message;
  if (editorNoticeTimer !== null) window.clearTimeout(editorNoticeTimer);
  editorNoticeTimer = window.setTimeout(() => {
    editorNotice.value = '';
    editorNoticeTimer = null;
  }, 3600);
}

function goToStep(step: StepId) {
  if (step > 2 && profile.characterName.trim() && incompleteStory.value) {
    storyAttempted.value = true;
    activeStep.value = 2;
    void nextTick(() => storyPanel.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    return;
  }
  if (step > 2 && parsedVariables.value.errors.some(Boolean)) {
    activeStep.value = 2;
    showEditorNotice('请先修正角色档案中的自定义变量。');
    return;
  }
  if (!canVisitStep(step)) {
    if (step === 2) showEditorNotice('请选择角色，或点「直接填名，自动建档」。');
    else if (!profile.characterName.trim()) showEditorNotice('请先填写角色全名。');
    else if (step === 5) {
      activeStep.value = 4;
      galleryStep.value?.reportMissingMedia();
    }
    return;
  }
  editorNotice.value = '';
  activeStep.value = step;
  furthestStep.value = Math.max(furthestStep.value, step) as StepId;
  if (!isNarrowViewport()) return;

  void nextTick(() => {
    document.getElementById(`manager-step-${step}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  });
}

function addStorySection() {
  profile.metadata.storySections.push({
    id: nextStorySectionId++,
    title: '',
    content: '',
  });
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
    const variables = (block: typeof before) => block.state === 'valid' ? [block.profile.aliases, block.profile.customVariables] : undefined;
    if (JSON.stringify(variables(before)) !== JSON.stringify(variables(after))) {
      throw new Error('世界书中的别名或自定义变量已改变，请重新打开该条目后再保存。');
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

async function saveToEntry() {
  if (!canSave.value) return;
  await saveProfile(false);
}

async function saveProfile(flash: boolean) {
  if (!checkTargetVersion(profile.characterName)) return;
  const worldbookName = selectedWorldbookName.value;
  const entry = hasSelectedWorldbookTarget.value ? selectedEntry.value : null;
  if (!flash && entry) {
    const migration = legacyVisualInspection.value;
    const notice = migration.state === 'importable' ? `\n\n旧版 ${migration.sourceRoot} 写入将升级为 char_info.profiles。` : '';
    if (!window.confirm(`确定更新这个角色条目？\n\n世界书：${worldbookName}\n条目：${entry.name || '#' + entry.uid}${notice}`)) return;
  }

  const chatId = currentChatId();
  const checkChat = () => {
    if (!chatId || chatId !== currentChatId()) {
      throw new Error('当前聊天已切换，未继续写入。');
    }
  };
  saving.value = true;
  saveState.value = 'idle';
  applyMessage.value = '';
  saveMessage.value = '正在保存角色档案…';
  try {
    let submittedDraft = draftSnapshot();
    checkChat();
    let normalizedProfile = normalizeProfile(toFullSerializableProfile());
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
      if (draftSnapshot() === submittedDraft) {
        aliasText.value = (result.profile.aliases ?? []).join('\n');
        loadVariables(result.profile);
        submittedDraft = draftSnapshot();
      }
      normalizedProfile = result.profile;
      persistenceSummary = result.created ? '已建立角色档案条目' : '已更新角色档案条目';
    }
    cleanDraft.value = submittedDraft;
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
    furthestStep.value = 1;
    if (proMode.value) goToStep(1);
    return;
  }

  if (proMode.value) proAutoTarget.value = false;
  void loadSelectedEntryProfile();
  furthestStep.value = 2;
  if (proMode.value) goToStep(2);
});
watch(viewerPreviewSource, () => {
  if (!viewerPreviewOpen.value) return;
  void nextTick(() => updateViewerPreviewScale());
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
  viewerPreviewResizeObserver?.disconnect();
  viewerPreviewResizeObserver = null;
  if (flashSaveSuccessTimer !== null) {
    window.clearTimeout(flashSaveSuccessTimer);
    flashSaveSuccessTimer = null;
  }
  if (copyFeedbackTimer !== null) {
    window.clearTimeout(copyFeedbackTimer);
    copyFeedbackTimer = null;
  }
  if (editorNoticeTimer !== null) {
    window.clearTimeout(editorNoticeTimer);
    editorNoticeTimer = null;
  }
});
</script>

<style scoped lang="scss">
:global(#char-info-profile-editor) {
  width: 100%;
  height: 100%;
}

:global(#char-info-profile-editor),
:global(#char-info-profile-editor *) {
  box-sizing: border-box;
}

button,
input,
select,
textarea {
  font: inherit;
}

button {
  color: inherit;
}

.manager-root {
  --bg: var(--ci-bg);
  --surface: var(--ci-surface);
  --surface-raised: var(--ci-surface-raised);
  --surface-soft: var(--ci-surface-soft);
  --border: var(--ci-border);
  --border-strong: var(--ci-border-strong);
  --text: var(--ci-text);
  --text-secondary: var(--ci-text-secondary);
  --text-muted: var(--ci-text-muted);
  --primary: var(--ci-primary);
  --primary-strong: var(--ci-primary-strong);
  --primary-soft: var(--ci-primary-soft);
  --danger: var(--ci-danger);
  --danger-soft: var(--ci-danger-soft);
  --warning: var(--ci-warning);
  --success: var(--ci-success);
  --ci-mobile-safe-top: max(env(safe-area-inset-top, 0px), 28px);
  --ci-mobile-safe-bottom: max(env(safe-area-inset-bottom, 0px), 18px);
  --ci-mobile-safe-left: env(safe-area-inset-left, 0px);
  --ci-mobile-safe-right: env(safe-area-inset-right, 0px);

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  padding: 24px;
  overflow: auto;
  place-items: center;
  grid-template-rows: minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  color: var(--text);
  font-family:
    Inter,
    'Noto Sans SC',
    'Microsoft YaHei',
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
}

.backdrop {
  position: fixed;
  z-index: 0;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  background: var(--ci-overlay);
  border: 0;
  backdrop-filter: blur(9px);
  cursor: default;
}

.editor-notice {
  position: fixed;
  z-index: 20;
  top: max(calc(env(safe-area-inset-top, 0px) + 14px), 18px);
  left: 50%;
  width: min(560px, calc(100% - 32px));
  padding: 11px 14px;
  color: var(--text);
  background: color-mix(in srgb, var(--warning) 18%, var(--surface-raised));
  border: 1px solid color-mix(in srgb, var(--warning) 58%, var(--border));
  border-radius: 12px;
  box-shadow: 0 14px 34px rgb(0 0 0 / 28%);
  font-size: 12px;
  font-weight: 750;
  line-height: 1.5;
  text-align: center;
  transform: translateX(-50%);
  pointer-events: none;
}

.version-dialog {
  width: min(420px, calc(100% - 32px));
  box-sizing: border-box;
  padding: 22px;
  background: var(--surface-raised);
  color: var(--text);
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  box-shadow: 0 16px 48px rgb(0 0 0 / 32%);
  overflow-wrap: anywhere;
}
.version-dialog::backdrop { background: rgb(0 0 0 / 54%); }
.version-dialog h2 { margin: 0; font-size: 18px; }
.version-dialog p { font-size: 14px; line-height: 1.65; }
.version-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
.version-warning {
  padding: 10px 14px;
  border: 0;
  background: color-mix(in srgb, var(--warning) 16%, var(--surface-raised));
  color: var(--text);
  cursor: pointer;
}

.manager-dialog {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(1900px, 100%);
  height: 92%;
  max-height: calc(100% - 8px);
  overflow: hidden;
  flex-direction: column;
  background: radial-gradient(circle at 0 0, rgb(var(--ci-primary-rgb) / 8%), transparent 28rem), var(--bg);
  border: 1px solid var(--border-strong);
  border-radius: 20px;
  box-shadow: 0 28px 90px rgb(0 0 0 / 55%);
}

.dialog-header {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 22px 26px;
  background: var(--ci-header);
  border-bottom: 1px solid var(--border);
}

.dialog-header h1 {
  margin: 0;
}

.header-title {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  align-items: center;
  gap: 10px;
}

.header-title-copy {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.dialog-header h1 {
  overflow: hidden;
  font-size: clamp(22px, 3vw, 31px);
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.header-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 10px;
}

.header-back-button {
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  flex: 0 0 auto;
  place-items: center;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid var(--border);
  border-radius: 10px;
  font-size: 20px;
  cursor: pointer;
}

.header-back-button:hover {
  color: var(--text);
  background: var(--surface-soft);
}

.viewer-preview-trigger,
.return-library-button {
  min-height: 40px;
}

.return-library-button {
  white-space: nowrap;
}

.profile-editor-viewer-preview {
  position: fixed;
  z-index: 20;
  top: 50%;
  left: 50%;
  display: flex;
  width: min(1400px, calc(100vw - 24px));
  height: calc(100dvh - 24px);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  flex-direction: column;
  transform: translate(-50%, -50%);
  background: var(--bg);
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  box-shadow: 0 24px 70px rgb(0 0 0 / 48%);
}

.profile-editor-viewer-preview-header {
  flex: 0 0 auto;
  gap: 16px;
  padding: 12px 14px 12px 18px;
}

.profile-editor-viewer-preview-toolbar {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.profile-editor-viewer-preview-source-state {
  display: grid;
  min-width: 92px;
  gap: 1px;
  text-align: right;
}

.profile-editor-viewer-preview-source-state span {
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 700;
}

.profile-editor-viewer-preview-source-state select {
  padding: 6px 9px;
  background: var(--ci-input);
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text);
  font-size: 12px;
}

.profile-editor-viewer-preview-source-toggle {
  min-height: 34px;
  padding: 7px 10px;
}

.profile-editor-viewer-preview-source {
  display: grid;
  flex: 0 0 auto;
  gap: 8px;
  padding: 10px 14px;
  background: var(--surface-soft);
  border-bottom: 1px solid var(--border);
}

.profile-editor-viewer-preview-input {
  display: grid;
  gap: 6px;
}

.profile-editor-viewer-preview-input textarea {
  min-height: 110px;
  max-height: 220px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.profile-editor-viewer-preview-stage {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  padding: 12px;
  overflow: hidden;
  align-items: center;
  justify-content: center;
}

.profile-editor-viewer-preview-frame {
  position: relative;
  flex: 0 0 auto;
  min-width: 1px;
  min-height: 1px;
}

.profile-editor-viewer-preview-canvas {
  width: 1200px;
  max-width: none;
  transform-origin: top left;
  will-change: transform;
}

.profile-editor-viewer-preview-empty {
  display: grid;
  min-height: 800px;
  place-items: center;
  padding: 32px;
  color: var(--text-muted);
  text-align: center;
}

.phase-badge {
  padding: 5px 8px;
  color: var(--primary);
  background: var(--primary-soft);
  border: 1px solid rgb(var(--ci-primary-rgb) / 25%);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
}
.close-button,
.icon-button {
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  place-items: center;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
}

.close-button {
  font-size: 25px;
  line-height: 1;
}

.dialog-body {
  display: grid;
  min-height: 0;
  overflow: hidden;
  flex: 1 1 auto;
  grid-template-columns: 272px minmax(0, 1fr);
}

.dialog-body.mode-selection-body,
.dialog-body.flash-mode {
  display: flex;
  overflow: hidden;
}

.manager-dialog.onboarding {
  width: min(1024px, 100%);
  height: auto;
  max-height: 100%;
  background: radial-gradient(ellipse at 50% 0%, rgb(var(--ci-primary-rgb) / 8%), transparent 74%), var(--bg);
  &:focus { outline: none; }
  .dialog-header { padding: 15px 24px; }
  .dialog-header h1 { font-size: 21px; }
  .dialog-body { flex: 0 1 auto; }
}
.mode-selection {
  display: grid;
  width: 100%;
  min-height: 0;
  padding: 32px clamp(24px, 5vw, 64px) 30px;
  overflow-y: auto;
  gap: 26px;
  text-align: center;
}
.mode-selection-hero {
  --tint: var(--primary);
  display: grid;
  justify-items: center;
  gap: 9px;
  min-width: 0;
  .name-frame { width: 210px; opacity: .88; }
}
.mode-eyebrow { font-size: 12px; letter-spacing: .07em; color: var(--primary); }
.mode-selection-hero h2, .flash-mode-heading h2 {
  margin: 0;
  font: 700 clamp(24px, 3.2vw, 34px)/1.35 'Noto Serif SC', 'Songti SC', SimSun, serif;
  letter-spacing: .06em;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.mode-selection-hero p, .flash-mode-heading p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.mode-choice-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 24px; }
.mode-choice-card {
  --art-base: #302639;
  --art-light: #885377;
  --mode-accent: #f8d99b;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  padding: 14px 22px 30px;
  color: #fff8eb;
  background: radial-gradient(ellipse at 50% -15%, color-mix(in srgb,var(--art-light) 68%,transparent), transparent 79%), linear-gradient(180deg,var(--art-base), #161922);
  border: 1px solid color-mix(in srgb, var(--mode-accent) 54%, transparent);
  border-radius: 13px;
  cursor: pointer;
  text-align: center;
  transition: transform .17s, border-color .17s, box-shadow .17s;
  &::before {
    content: '';
    position: absolute;
    inset: 6px;
    border: 1px solid color-mix(in srgb, var(--mode-accent) 26%, transparent);
    clip-path: polygon(0 12px,12px 0,calc(100% - 12px) 0,100% 12px,100% calc(100% - 12px),calc(100% - 12px) 100%,12px 100%,0 calc(100% - 12px));
    pointer-events: none;
  }
  &.flash { --art-base: #15343c; --art-light: #357f83; --mode-accent: #afe9d9; }
  .mode-art { display: block; width: 100%; max-width: 420px; color: var(--mode-accent); }
  strong { font: 700 26px/1.4 'Noto Serif SC', 'Songti SC', SimSun, serif; letter-spacing: .08em; }
  small { color: #e3e3e6; font-size: 14px; line-height: 1.55; }
  &:is(:hover,:focus-visible):not(:disabled) {
    border-color: var(--mode-accent);
    box-shadow: 0 6px 26px rgb(0 0 0 / 18%), inset 0 0 30px color-mix(in srgb, var(--mode-accent) 12%, transparent);
    transform: translateY(-3px);
  }
  &:focus-visible { outline: 2px solid var(--primary); outline-offset: 4px; }
  &:disabled { opacity: .65; cursor: wait; }
}
.mode-choice-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: var(--mode-accent);
  width: 100%;
  margin-top: auto;
  padding-top: 20px;
  font-size: 15px;
  font-weight: 700;
  &::before, &::after { content: ''; width: 17%; height: 1px; background: linear-gradient(90deg,transparent,currentColor); opacity: .6; }
  &::after { transform: scaleX(-1); }
  span { font-size: 20px; }
}
.mode-footnote { color: var(--text-muted); font-size: 12px; }
@media (prefers-reduced-motion: reduce) {
  .mode-choice-card { transition: none; transform: none !important; }
}

.flash-mode-editor {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
}

.flash-mode-gallery {
  display: grid;
  width: 100%;
  min-height: 0;
  padding: 30px clamp(26px, 5vw, 72px) 38px;
  overflow-y: auto;
  align-content: start;
  gap: 28px;
}
.flash-mode-heading { display: grid; gap: 7px; text-align: center; }
.flash-tutorial-step { display: grid; grid-template-columns: minmax(0,1fr); gap: 18px; }
.flash-progress {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font: 600 14px/1.5 'Noto Serif SC', SimSun, serif;
  gap: 14px;
  span { display: flex; align-items: center; gap: 12px; white-space: nowrap; }
  span::before { content: ''; width: 6px; height: 6px; border: 1px solid currentColor; transform: rotate(45deg); }
  span:not(:last-child)::after { content: ''; width: clamp(30px, 8vw, 90px); height: 1px; background: linear-gradient(90deg,currentColor, var(--border-strong)); }
  .active, .complete { color: var(--primary); }
  .active::before, .complete::before { background: currentColor; }
  .active::before { outline: 1px solid currentColor; outline-offset: 3px; }
}
.flash-source-grid {
  display: flex;
  align-items: stretch;
  border-block: 1px solid var(--border);
  background: var(--ci-header);
  button {
    position: relative;
    display: flex;
    flex: 1;
    justify-content: center;
    align-items: center;
    min-height: 62px;
    padding: 10px;
    background: none;
    color: var(--text-secondary);
    border: 0;
    cursor: pointer;
    gap: 10px;
    font-size: 16px;
    &:hover, &.active { color: var(--primary); }
    &.active { background: radial-gradient(ellipse at center bottom, var(--primary-soft), transparent 80%); }
    &.active::before, &.active::after { content: ''; position: absolute; }
    &.active::before { inset: auto 12% 5px; height: 1px; background: linear-gradient(90deg,transparent,currentColor 44%,transparent 45% 55%,currentColor 56%,transparent); }
    &.active::after { bottom: 3px; width: 5px; height: 5px; background: currentColor; transform: rotate(45deg); }
    &:focus-visible { outline: 2px solid var(--primary); outline-offset: -3px; }
  }
  svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
}

.flash-character-results button {
  display: grid;
  min-width: 0;
  padding: 13px 14px;
  gap: 4px;
  color: var(--text-secondary);
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  cursor: pointer;
}

.flash-character-results button:hover {
  color: var(--text);
  background: var(--primary-soft);
  border-color: var(--primary-strong);
}

.flash-character-results button strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flash-character-results button small {
  color: var(--text-muted);
  font-size: 10px;
  line-height: 1.4;
}

.flash-source-panel,
.pro-current-chat-picker {
  display: grid;
  gap: 12px;
  padding: 14px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.flash-character-results {
  display: grid;
  max-height: 260px;
  overflow-y: auto;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.flash-character-results p {
  grid-column: 1 / -1;
  margin: 0;
  padding: 14px;
  color: var(--text-muted);
  text-align: center;
  font-size: 11px;
}

.field-error {
  margin: 4px 0;
  color: var(--ci-danger);
  font-weight: 600;
}

.flash-mode-url-field {
  display: grid;
  gap: 7px;
}

.flash-mode-url-field > span,
.flash-target-note > span {
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 800;
}

.flash-mode-url-field input,
.flash-mode-url-field select {
  width: 100%;
  min-height: 50px;
  padding: 11px 13px;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  outline: none;
}

.flash-mode-url-field input:focus,
.flash-mode-url-field select:focus {
  border-color: rgb(var(--ci-primary-rgb) / 68%);
  box-shadow: 0 0 0 3px rgb(var(--ci-primary-rgb) / 10%);
}

.flash-source-panel p, .flash-mode-url-field small, .flash-step-actions > span {
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.55;
  margin: 0;
}
.flash-direct-link-tip summary { cursor: pointer; font-size: 14px; }
.upload-shortcut {
  background: transparent;
  border: 0;
  color: var(--primary);
  font-weight: 700;
  font-size: 14px;
  padding: 6px 0;
  justify-self: start;
  text-align: left;
  cursor: pointer;
}
.flash-picture-fields { display: grid; gap: 14px; align-content: start; min-width: 0; }
.flash-picture-step { grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 24px; }
.flash-picture-step > :is(.flash-mode-heading, .flash-step-actions) { grid-column: 1 / -1; }
.flash-picture-step .flash-image-preview { margin: 0; padding: 10px; font-size: 13px; }
.flash-picture-step .flash-image-preview img { height: 282px; }
.flash-picture-fields textarea { min-width: 0; }
.flash-picture-fields details { overflow-wrap: anywhere; }
.flash-direct-link-tip {
  display: grid;
  gap: 6px;
  padding: 13px 14px;
  background: var(--primary-soft);
  border: 1px solid color-mix(in srgb, var(--primary) 28%, var(--border));
  border-radius: 12px;
}

.flash-direct-link-tip p,
.flash-direct-link-tip small {
  margin: 0;
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.55;
}

.flash-image-preview {
  display: grid;
  min-height: 124px;
  overflow: hidden;
  place-items: center;
  color: var(--text-muted);
  background: var(--surface-soft);
  border: 1px dashed var(--border-strong);
  border-radius: 16px;
  text-align: center;
}

.flash-image-preview.ready {
  border-style: solid;
}

.flash-image-preview img {
  display: block;
  width: 100%;
  height: clamp(162px, 30vh, 320px);
  object-fit: contain;
}

.flash-step-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 4px;
}

.flash-step-actions > span {
  flex: 1;
}

.flash-confirm-card {
  display: grid;
  grid-template-columns: 104px minmax(0, 1fr);
  gap: 14px;
  padding: 14px;
  align-items: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
}

.flash-confirm-card img {
  width: 104px;
  height: 132px;
  object-fit: cover;
  border-radius: 10px;
}

.flash-confirm-card > div {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.flash-confirm-card strong {
  overflow: hidden;
  color: var(--text);
  font-size: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flash-confirm-card span {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
}


.flash-save-feedback {
  padding: 12px 14px;
  background: var(--surface-soft);
  border-radius: 10px;
}

.pro-source-shortcuts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  margin-bottom: 16px;
}

.pro-source-shortcuts .secondary-button {
  width: 100%;
}

.target-divider {
  display: flex;
  margin: 18px 0 14px;
  align-items: center;
  gap: 10px;
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 800;
}

.target-divider::before,
.target-divider::after {
  height: 1px;
  flex: 1;
  content: '';
  background: var(--border);
}

.flash-target-note {
  display: grid;
  padding: 13px 14px;
  gap: 4px;
  background: var(--surface-soft);
  border-radius: 12px;
}

.flash-target-note strong {
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flash-mode-save-bar {
  display: flex;
  padding: 14px 22px max(14px, env(safe-area-inset-bottom, 0px));
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  background: var(--ci-header);
  border-top: 1px solid var(--border);
}

.flash-mode-save-bar .primary-button {
  min-width: 180px;
}

.flash-save-button {
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms ease;
}

.flash-save-button.save-success,
.flash-save-button.save-success:disabled {
  color: var(--ci-on-primary);
  background: var(--success);
  border-color: var(--success);
  box-shadow: 0 8px 26px color-mix(in srgb, var(--success) 34%, transparent);
  opacity: 1;
  cursor: default;
  animation: flash-save-success-pop 560ms cubic-bezier(0.2, 0.85, 0.35, 1);
}

@keyframes flash-save-success-pop {
  0% {
    transform: scale(1);
  }
  42% {
    transform: scale(1.035);
  }
  100% {
    transform: scale(1);
  }
}

.target-panel,
.editor-panel {
  min-height: 0;
  overflow-y: auto;
}

.wizard-step-nav {
  display: flex;
  min-height: 0;
  padding: 22px 16px 18px;
  overflow-y: auto;
  flex-direction: column;
  gap: 8px;
  background: color-mix(in srgb, var(--surface) 78%, transparent);
  border-right: 1px solid var(--border);
}

.wizard-nav-header {
  display: flex;
  margin-bottom: 7px;
  padding: 0 7px 12px;
  align-items: center;
  justify-content: space-between;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.wizard-nav-header strong {
  color: var(--primary);
}

.wizard-step-nav button {
  display: grid;
  width: 100%;
  min-height: 66px;
  padding: 10px;
  align-items: center;
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 11px;
  color: var(--text-secondary);
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 12px;
  cursor: pointer;
}

.wizard-step-nav button:hover:not(:disabled) {
  background: rgb(255 255 255 / 4%);
  border-color: var(--border);
}

.wizard-step-nav button.active {
  color: var(--text);
  background: linear-gradient(110deg, var(--primary-soft), rgb(var(--ci-primary-rgb) / 4%));
  border-color: rgb(var(--ci-primary-rgb) / 35%);
  box-shadow: inset 3px 0 0 var(--primary);
}

.wizard-step-index {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  color: var(--text-muted);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 9px;
  font-size: 12px;
  font-weight: 900;
}

.wizard-step-nav button.active .wizard-step-index {
  color: var(--ci-on-primary);
  background: var(--primary);
  border-color: var(--primary);
}

.wizard-step-nav button.complete:not(.active) .wizard-step-index {
  color: var(--success);
  background: color-mix(in srgb, var(--success) 9%, transparent);
  border-color: color-mix(in srgb, var(--success) 30%, transparent);
}

.wizard-step-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 3px;
}

.wizard-step-copy strong,
.wizard-step-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wizard-step-copy strong {
  font-size: 13px;
}

.wizard-step-copy small {
  color: var(--text-muted);
  font-size: 10px;
}

.wizard-step-short-label {
  display: none;
}

.wizard-nav-context {
  display: flex;
  margin-top: auto;
  padding: 13px;
  flex-direction: column;
  gap: 4px;
  background: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.wizard-nav-context small,
.wizard-nav-context span {
  color: var(--text-muted);
  font-size: 10px;
}

.wizard-nav-context strong {
  overflow: hidden;
  color: var(--text);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-section-toggle {
  display: none;
}

.wizard-step-section.is-collapsed {
  display: none;
}

.target-panel,
.editor-panel {
  grid-column: 2;
  grid-row: 1;
}

.target-panel {
  padding: 32px 40px 36px;
  background: transparent;
  border-right: 0;
}

.target-panel-content {
  width: min(100%, 820px);
  margin: 0 auto;
}

.editor-panel {
  padding: 0;
}

.editor-panel > .wizard-step-section {
  width: min(100%, 1520px);
  min-height: 100%;
  margin: 0 auto;
  padding: 32px 40px 0;
}

.wizard-step-actions {
  display: flex;
  margin-top: 30px;
  padding-top: 20px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid var(--border);
}

.wizard-step-actions > span {
  flex: 1;
}

.section-title-row,
.output-heading,
.save-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.save-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.step-label {
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

h2 {
  margin: 0;
  font-size: 17px;
}

.section-title-row h2,
.section-heading h2,
.output-heading h2 {
  font-size: 22px;
}

.current-character,
.target-summary,
.safety-note {
  padding: 14px;
  background: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.current-character {
  display: flex;
  margin: 18px 0;
  flex-direction: column;
  gap: 3px;
}

.current-character span {
  color: var(--text-muted);
  font-size: 11px;
}

.current-character strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.field {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 7px;
}

.target-panel .field + .field {
  margin-top: 15px;
}

.field-label {
  display: flex;
  min-height: 18px;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
}

.field-label-main {
  justify-content: flex-start;
  gap: 4px;
}

.field-label-main b {
  flex: 0 0 auto;
  color: var(--ci-danger);
  font-size: 14px;
  line-height: 1;
}

.field-guidance.warning {
  color: var(--warning);
}

.field-label-with-info,
.metadata-heading-with-info {
  justify-content: flex-start;
}

.metadata-heading-with-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.manager-root :deep(.info-bubble) {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
}

.manager-root :deep(.info-bubble-button) {
  display: grid;
  width: 20px;
  height: 20px;
  padding: 0;
  place-items: center;
  color: var(--text-muted);
  background: color-mix(in srgb, var(--surface-soft) 78%, transparent);
  border: 1px solid var(--border);
  border-radius: 50%;
  font-size: 12px;
  line-height: 1;
  cursor: help;
}

.manager-root :deep(.info-bubble-button:hover),
.manager-root :deep(.info-bubble-button:focus-visible) {
  color: var(--primary);
  border-color: color-mix(in srgb, var(--primary) 48%, var(--border));
  outline: none;
}

.manager-root :deep(.info-bubble-panel) {
  position: absolute;
  z-index: 40;
  top: calc(100% + 7px);
  left: 0;
  width: min(330px, calc(100vw - 56px));
  padding: 10px 11px;
  visibility: hidden;
  color: var(--text-secondary);
  background: var(--surface-raised);
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  box-shadow: 0 12px 34px rgb(0 0 0 / 32%);
  font-size: 11px;
  font-weight: 550;
  line-height: 1.55;
  opacity: 0;
  transform: translateY(-3px);
  transition:
    opacity 120ms ease,
    transform 120ms ease,
    visibility 120ms ease;
  pointer-events: none;
}

.manager-root :deep(.info-bubble:hover .info-bubble-panel),
.manager-root :deep(.info-bubble:focus-within .info-bubble-panel) {
  visibility: visible;
  opacity: 1;
  transform: translateY(0);
}

.field-guidance {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.45;
}

.metadata-editor-panel {
  margin-top: 22px;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--surface-raised) 74%, transparent);
}

.variable-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(78px, 0.5fr) auto;
  align-items: end;
  gap: 10px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}
.variable-value { grid-column: 1 / -1; }
.variable-row select { min-width: 0; }
.variable-row .secondary-button { padding-inline: 10px; }
@media (max-width: 480px) {
  .variable-row { grid-template-columns: minmax(0, 1fr) auto; }
  .variable-row > :first-child { grid-column: 1 / -1; }
}

.presentation-editor-panel > .field {
  margin-top: 12px;
}

.story-editor-panel {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}

.metadata-editor-heading,
.story-editor-heading,
.story-section-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.metadata-editor-heading h3,
.story-editor-heading h4 {
  margin: 0;
  font-size: 15px;
}

.metadata-editor-heading p,
.story-editor-heading p,
.story-editor-empty {
  margin: 5px 0 0;
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.metadata-field-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 16px;
}

.author-metadata-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.avatar-source-panel {
  display: grid;
  gap: 14px;
  margin-bottom: 18px;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--surface-raised) 74%, transparent);
}

.avatar-source-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.avatar-source-option {
  display: flex;
  min-height: 64px;
  padding: 12px 13px;
  align-items: flex-start;
  gap: 10px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--surface);
  cursor: pointer;
}

.avatar-source-option.active {
  border-color: var(--primary-strong);
  background: var(--primary-soft);
}

.avatar-source-option input {
  width: 18px;
  height: 18px;
  margin: 2px 0 0;
  padding: 0;
  accent-color: var(--primary-strong);
}

.avatar-source-option span {
  display: grid;
  gap: 3px;
}

.avatar-source-option strong {
  color: var(--text-secondary);
  font-size: 12px;
}

.avatar-source-option small {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.45;
}

.avatar-gallery-picker,
.avatar-custom-url {
  max-width: 620px;
}

.story-section-list {
  display: grid;
  gap: 14px;
  margin-top: 16px;
}

.story-section-card {
  display: grid;
  gap: 13px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-raised);
}

.story-section-card-header strong {
  color: var(--text-secondary);
  font-size: 12px;
}

.story-section-actions {
  display: flex;
  gap: 6px;
}

.story-section-actions button {
  width: 34px;
  min-height: 34px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text-secondary);
  cursor: pointer;
}

.story-section-actions button:hover:not(:disabled) {
  border-color: var(--primary-strong);
  color: var(--text);
}

.story-section-actions button:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.story-section-actions button.danger {
  color: var(--danger);
}

.story-section-card textarea {
  min-height: 132px;
}

input,
select,
textarea {
  width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  color: var(--text);
  background: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: 10px;
  outline: none;
}

textarea {
  resize: vertical;
}

input:focus,
select:focus,
textarea:focus {
  border-color: var(--primary-strong);
  box-shadow: 0 0 0 3px var(--primary-soft);
}

.entry-combobox {
  position: relative;
}

.entry-combobox > input {
  padding-right: 44px;
}

.entry-picker-button {
  position: absolute;
  top: 2px;
  right: 2px;
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  place-items: center;
  color: var(--text-secondary);
  background: transparent;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.entry-options {
  position: absolute;
  z-index: 10;
  top: calc(100% + 7px);
  right: 0;
  left: 0;
  max-height: min(27vh, 260px);
  padding: 6px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--surface-raised);
  border: 1px solid var(--border-strong);
  border-radius: 11px;
  box-shadow: 0 18px 44px rgb(0 0 0 / 48%);
}

.entry-options button {
  display: flex;
  width: 100%;
  min-height: 44px;
  padding: 9px 10px;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.entry-options button:hover,
.entry-options button.highlighted,
.entry-options button[aria-selected='true'] {
  background: var(--primary-soft);
}

.entry-options button[aria-selected='true'] {
  color: var(--primary);
}

.entry-options button span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.entry-options button small {
  flex: 0 0 auto;
  padding: 2px 5px;
  color: var(--warning);
  background: color-mix(in srgb, var(--warning) 10%, transparent);
  border-radius: 5px;
  font-size: 9px;
}

.entry-empty {
  margin: 0;
  padding: 18px 10px;
  color: var(--text-muted);
  text-align: center;
  font-size: 12px;
}

button:disabled,
input:disabled,
select:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.target-summary {
  display: flex;
  margin-top: 18px;
  align-items: flex-start;
  gap: 10px;
}

.target-summary p,
.safety-note p,
.section-heading p,
.output-heading p {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: 12px;
}

.status-dot {
  flex: 0 0 auto;
  width: 9px;
  height: 9px;
  margin-top: 5px;
  background: var(--text-muted);
  border-radius: 50%;
}

.status-dot.managed {
  background: var(--success);
  box-shadow: 0 0 10px rgb(120 213 156 / 55%);
}

.status-dot.new {
  background: var(--primary);
}

.status-dot.blocked {
  background: var(--danger);
}

.status-dot.legacy-importable {
  background: var(--primary);
  box-shadow: 0 0 10px rgb(var(--ci-primary-rgb) / 45%);
}

.migration-banner {
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid rgb(var(--ci-primary-rgb) / 24%);
  border-radius: 10px;
  background: rgb(var(--ci-primary-rgb) / 7%);
}

.migration-banner strong {
  color: var(--primary);
  font-size: 12px;
}

.migration-banner p,
.migration-banner ul {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.55;
}

.migration-banner ul {
  padding-left: 18px;
}

.safety-note {
  margin-top: 16px;
  border-color: rgb(var(--ci-primary-rgb) / 22%);
}

.safety-note strong {
  color: var(--primary);
  font-size: 12px;
}

.message.error,
.save-feedback .error {
  color: var(--danger);
}

.form-section + .form-section,
.output-section {
  margin-top: 0;
  padding-top: 32px;
  border-top: 0;
}

.section-heading {
  display: flex;
  margin-bottom: 17px;
  align-items: flex-start;
  gap: 12px;
}

.step-number {
  display: grid;
  flex: 0 0 30px;
  width: 30px;
  height: 30px;
  place-items: center;
  color: var(--ci-on-primary);
  background: var(--primary);
  border-radius: 9px;
  font-size: 12px;
  font-weight: 900;
}

.section-heading p {
  margin-top: 2px;
}

code {
  color: var(--primary);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
}

.field-grid,
.folio-palettes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  button {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 42px;
    padding: 6px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
    cursor: pointer;
  }
  button:is([aria-pressed='true'], :hover) {border-color: var(--primary);background: var(--primary-soft);}
  span {width: 20px;height: 20px;border-radius: 50%;box-shadow: inset 0 0 0 1px #0002;}
}

.color-guidance { margin: 12px 0; color: var(--text-secondary); font-size: 14px; line-height: 1.65; }

.color-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.field-full {
  grid-column: 1 / -1;
}

.color-custom-toggle {
  display: flex;
  min-height: 58px;
  margin-bottom: 14px;
  padding: 11px 13px;
  align-items: center;
  gap: 11px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 11px;
  cursor: pointer;
}

.color-custom-toggle input {
  width: 19px;
  min-height: 19px;
  height: 19px;
  margin: 0;
  padding: 0;
  accent-color: var(--primary-strong);
}

.color-custom-toggle span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.color-custom-toggle strong {
  color: var(--text-secondary);
  font-size: 12px;
}

.color-custom-toggle small {
  color: var(--text-muted);
  font-size: 11px;
}

.color-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
}

.color-control {
  display: grid;
  grid-template-columns: 48px 1fr;
  gap: 9px;
}

.color-control input[type='color'] {
  padding: 5px;
  cursor: pointer;
}

.gallery-storage-panel {
  display: grid;
  gap: 12px;
  margin-bottom: 12px;
  padding: 13px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-soft);
}

.gallery-storage-toggle {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.gallery-storage-toggle input {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  accent-color: var(--primary);
}

.gallery-storage-toggle span {
  display: grid;
  gap: 3px;
}

.gallery-storage-toggle strong {
  color: var(--text-secondary);
  font-size: 12px;
}

.gallery-storage-toggle small,
.gallery-storage-message {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.gallery-storage-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.gallery-storage-fields .field-full {
  grid-column: 1 / -1;
}

.gallery-storage-message {
  margin: 0;
}

.gallery-storage-errors {
  margin: 0;
  padding: 10px 12px 10px 30px;
  border: 1px solid color-mix(in srgb, var(--ci-danger) 48%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--ci-danger) 9%, transparent);
  color: var(--ci-danger);
  font-size: 11px;
  line-height: 1.55;
}

.image-host-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 11px 12px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.035);
}

.image-host-links > div {
  display: grid;
  flex: 1 1 260px;
  gap: 2px;
}

.image-host-links strong {
  color: var(--text);
  font-size: 0.82rem;
}

.image-host-links small {
  color: var(--muted);
  font-size: 0.7rem;
}

.image-host-links a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 7px 11px;
  border: 1px solid var(--border-strong);
  border-radius: 9px;
  color: var(--primary);
  font-size: 0.75rem;
  text-decoration: none;
}

.image-host-links a:hover,
.image-host-links a:focus-visible {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.gallery-list {
  display: grid;
  gap: 12px;
}

.gallery-card {
  display: grid;
  padding: 12px;
  grid-template-columns: 92px minmax(0, 1fr) auto;
  gap: 13px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 13px;
}

.image-preview {
  position: relative;
  display: grid;
  min-height: 104px;
  overflow: hidden;
  place-items: center;
  color: var(--text-muted);
  background: var(--surface-soft);
  border-radius: 9px;
}

.image-preview img,
.image-preview video {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 104px;
  object-fit: cover;
}

.image-preview video {
  pointer-events: none;
}

.image-preview .gallery-media-kind {
  position: absolute;
  right: 6px;
  bottom: 6px;
  padding: 3px 6px;
  color: var(--text);
  background: var(--ci-header);
  border-radius: 999px;
  font-size: 9px;
  font-weight: 700;
}

.image-preview b {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 3px 6px;
  color: var(--ci-on-primary);
  background: var(--primary);
  border-radius: 999px;
  font-size: 9px;
}

.image-preview .gallery-location-badge {
  color: var(--text);
  background: var(--ci-header);
}

.image-preview .gallery-location-badge.is-extension {
  color: var(--ci-on-primary);
  background: var(--primary);
}

.gallery-fields {
  display: grid;
  grid-template-columns: minmax(140px, 0.42fr) minmax(220px, 1fr);
  gap: 10px;
}

.source-list {
  display: grid;
  gap: 9px;
}

.source-input-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 7px;
}

.source-order-actions {
  display: flex;
  gap: 5px;
}

.source-order-button,
.remove-source-button,
.add-source-button {
  color: var(--text-secondary);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
}

.source-order-button,
.remove-source-button {
  width: 34px;
  min-height: 42px;
}

.source-order-button:disabled,
.remove-source-button:disabled {
  opacity: 0.45;
  cursor: default;
}

.remove-source-button {
  color: var(--danger);
}

.add-source-button {
  min-height: 36px;
  padding: 7px 10px;
  justify-self: start;
  color: var(--primary);
}

.gallery-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.gallery-actions button {
  width: 38px;
  height: 32px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
}

.gallery-actions .danger {
  color: var(--danger);
}

.add-image-button,
.secondary-button,
.primary-button {
  min-height: 42px;
  padding: 9px 15px;
  border-radius: 10px;
  font-weight: 800;
  cursor: pointer;
}

.add-image-button {
  width: 100%;
  margin-top: 11px;
  color: var(--primary);
  background: transparent;
  border: 1px dashed var(--border-strong);
}

.secondary-button {
  background: var(--surface-soft);
  border: 1px solid var(--border);
}

.primary-button {
  color: var(--ci-on-primary);
  background: var(--primary);
  border: 1px solid var(--primary);
}

.primary-button:hover:not(:disabled),
.add-image-button:hover {
  background: var(--primary-strong);
}

.output-section {
  padding-bottom: 20px;
}

.output-heading p {
  margin-top: 1px;
}

details {
  margin-top: 12px;
  overflow: hidden;
  background: var(--ci-input);
  border: 1px solid var(--border);
  border-radius: 11px;
}

summary {
  padding: 11px 13px;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
}

pre {
  max-height: 280px;
  margin: 0;
  padding: 14px;
  overflow: auto;
  color: var(--text-secondary);
  border-top: 1px solid var(--border);
  font:
    11px/1.65 ui-monospace,
    SFMono-Regular,
    Consolas,
    monospace;
  white-space: pre;
}

.gallery-pack-download-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 18px;
  margin-top: 14px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: linear-gradient(120deg, var(--primary-soft), rgb(255 255 255 / 2%));
}

.gallery-pack-download-panel h3,
.gallery-pack-download-panel p {
  margin: 0;
}

.gallery-pack-download-panel h3 {
  margin-top: 3px;
  font-size: 15px;
}

.gallery-pack-download-panel p {
  margin-top: 5px;
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.6;
}

.gallery-pack-download-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 7px;
}

.gallery-pack-download-status,
.gallery-pack-download-message {
  grid-column: 1 / -1;
  margin: 0 !important;
  border-radius: 8px;
  padding: 9px 11px;
  font-weight: 700;
}

.gallery-pack-download-status {
  border: 1px solid color-mix(in srgb, var(--primary) 35%, transparent);
  background: color-mix(in srgb, var(--primary) 9%, transparent);
  color: var(--primary) !important;
}

.gallery-pack-download-status.error {
  border: 1px solid color-mix(in srgb, var(--ci-danger) 48%, transparent);
  background: color-mix(in srgb, var(--ci-danger) 9%, transparent);
  color: var(--ci-danger) !important;
}

.gallery-pack-download-message {
  color: var(--primary) !important;
}

.save-bar {
  position: sticky;
  bottom: 0;
  margin: 28px -40px 0;
  padding: 15px 40px;
  background: var(--ci-header);
  border-top: 1px solid var(--border);
  backdrop-filter: blur(14px);
}

.save-feedback {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
  color: var(--text-muted);
  font-size: 11px;
}

.save-feedback strong {
  overflow: hidden;
  color: var(--text-secondary);
  text-overflow: ellipsis;
}

.save-feedback .success {
  color: var(--success);
}

@media (max-width: 900px) {
  .manager-root {
    padding: 10px;
    overflow: hidden;
  }
  .gallery-pack-download-panel {
    grid-template-columns: 1fr;
  }

  .gallery-pack-download-actions {
    justify-content: flex-start;
  }

  .manager-dialog {
    height: calc(100% - 2px);
    max-height: calc(100% - 2px);
    border-radius: 14px;
  }

  .dialog-header {
    padding: 17px;
  }

  .profile-editor-viewer-preview {
    inset: 0;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    max-width: none;
    max-height: none;
    box-sizing: border-box;
    transform: none;
    border: 0;
    border-radius: 0;
  }

  .profile-editor-viewer-preview-header {
    align-items: stretch;
    flex-direction: column;
    gap: 10px;
    padding: calc(12px + var(--ci-mobile-safe-top)) calc(14px + var(--ci-mobile-safe-right)) 12px calc(14px + var(--ci-mobile-safe-left));
  }

  .profile-editor-viewer-preview-toolbar {
    display: grid;
    width: 100%;
    grid-template-columns: minmax(0, 1fr) minmax(126px, auto) 40px;
    gap: 8px;
  }

  .profile-editor-viewer-preview-source-state {
    min-width: 0;
    text-align: left;
  }

  .profile-editor-viewer-preview-source-toggle {
    min-width: 0;
    max-width: 164px;
    white-space: normal;
  }

  .profile-editor-viewer-preview-stage {
    padding: 0;
    overflow-x: hidden;
    overflow-y: auto;
    align-items: flex-start;
    justify-content: flex-start;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  .profile-editor-viewer-preview-frame,
  .profile-editor-viewer-preview-canvas {
    max-width: 100%;
  }

  .phase-badge {
    display: none;
  }

  .dialog-body {
    display: block;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  .dialog-body.mode-selection-body,
  .dialog-body.flash-mode {
    display: flex;
    overflow: hidden;
  }


  .flash-mode-editor {
    min-height: 0;
    height: 100%;
    flex: 1 1 auto;
  }

  .flash-mode-gallery {
    width: 100%;
    min-height: 0;
    margin: 0;
    padding: 24px 18px 20px;
    overflow-y: auto;
    align-content: start;
    flex: 1 1 auto;
    -webkit-overflow-scrolling: touch;
  }

  .flash-character-results,
  .pro-source-shortcuts {
    grid-template-columns: 1fr;
  }

  .flash-character-results {
    max-height: 220px;
  }

  .flash-image-preview {
    min-height: 100px;
  }

  .flash-image-preview img {
    height: min(27vh, 260px);
  }

  .flash-step-actions {
    display: grid;
    grid-template-columns: minmax(104px, auto) minmax(0, 1fr);
    align-items: stretch;
  }

  .flash-step-actions .primary-button,
  .flash-step-actions .secondary-button {
    min-height: 46px;
  }

  .flash-step-actions .wizard-back-button {
    min-width: 104px;
    width: auto;
    padding-inline: 16px;
    white-space: nowrap;
    word-break: keep-all;
  }

  .flash-confirm-card {
    grid-template-columns: 82px minmax(0, 1fr);
  }

  .flash-confirm-card img {
    width: 82px;
    height: 104px;
  }

  .flash-mode-save-bar {
    position: sticky;
    z-index: 6;
    bottom: 0;
    padding: 10px calc(14px + var(--ci-mobile-safe-right)) calc(10px + var(--ci-mobile-safe-bottom)) calc(14px + var(--ci-mobile-safe-left));
    align-items: stretch;
    flex-direction: column;
    gap: 8px;
  }

  .flash-mode-save-bar .primary-button {
    width: 100%;
    min-height: 48px;
  }

  .wizard-step-nav {
    position: sticky;
    z-index: 5;
    top: 0;
    display: grid;
    padding: 8px 10px;
    background: var(--ci-header);
    border-bottom: 1px solid var(--border);
    box-shadow: 0 8px 24px rgb(0 0 0 / 24%);
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .wizard-nav-header,
  .wizard-step-copy,
  .wizard-nav-context {
    display: none;
  }

  .wizard-step-nav button {
    display: flex;
    min-width: 0;
    min-height: 48px;
    padding: 5px 2px;
    align-items: center;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    color: var(--text-muted);
    background: transparent;
    border: 0;
    border-radius: 9px;
    cursor: pointer;
  }

  .wizard-step-index {
    display: grid;
    width: 22px;
    height: 22px;
    place-items: center;
    background: var(--surface-soft);
    border: 1px solid var(--border);
    border-radius: 7px;
    font-size: 11px;
    font-weight: 900;
  }

  .wizard-step-short-label {
    display: block;
    overflow: hidden;
    max-width: 100%;
    font-size: 10px;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .wizard-step-nav button.active {
    color: var(--primary);
    background: var(--primary-soft);
  }

  .wizard-step-nav button.active .wizard-step-index {
    color: var(--ci-on-primary);
    background: var(--primary);
    border-color: var(--primary);
  }

  .target-panel,
  .editor-panel {
    overflow: visible;
  }

  .target-panel {
    padding: 0;
    border-right: 0;
  }

  .wizard-step-section {
    scroll-margin-top: 65px;
  }

  .wizard-step-section.is-collapsed {
    display: none;
  }

  .mobile-section-toggle {
    display: flex;
    width: 100%;
    min-height: 76px;
    padding: 16px 17px 12px;
    align-items: center;
    gap: 12px;
    text-align: left;
    background: linear-gradient(180deg, rgb(var(--ci-primary-rgb) / 8%), transparent);
    border-bottom: 1px solid var(--border);
  }

  .mobile-section-copy {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 4px;
  }

  .mobile-section-copy strong {
    overflow: hidden;
    color: var(--text);
    font-size: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .mobile-section-copy small {
    overflow: hidden;
    color: var(--text-muted);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .target-panel-content {
    padding: 17px;
  }

  .target-panel .section-title-row,
  .form-section > .section-heading {
    display: none;
  }

  .entry-options {
    max-height: min(46vh, 320px);
  }

  .editor-panel {
    padding: 0;
  }

  .editor-panel > .wizard-step-section {
    width: 100%;
    min-height: 0;
    padding: 0;
  }

  .form-section + .form-section,
  .output-section {
    margin-top: 0;
    padding-top: 0;
    border-top: 0;
  }

  .mobile-step-content,
  .output-section details {
    margin-right: 17px;
    margin-left: 17px;
  }

  .output-section > .output-heading {
    margin: 17px;
  }

  .output-section > .output-heading h2 {
    font-size: 15px;
  }

  .mobile-step-content {
    padding-top: 17px;
    padding-bottom: 18px;
  }

  .wizard-step-actions {
    display: grid;
    grid-template-columns: minmax(104px, auto) minmax(0, 1fr);
    margin-top: 22px;
    align-items: center;
    gap: 12px;
  }

  .wizard-step-actions > span {
    flex: 1;
  }

  .wizard-step-actions .primary-button,
  .wizard-step-actions .secondary-button {
    min-height: 44px;
  }

  .wizard-step-actions .wizard-back-button {
    min-width: 104px;
    width: auto;
    padding-inline: 16px;
    white-space: nowrap;
    word-break: keep-all;
  }

  .wizard-step-actions .primary-button {
    min-width: 0;
    width: 100%;
  }

  .wizard-step-actions-final {
    display: flex;
    margin: 20px 17px 0;
  }

  .save-bar {
    position: static;
    margin: 16px 0 0;
    padding: 16px calc(17px + var(--ci-mobile-safe-right)) calc(16px + var(--ci-mobile-safe-bottom)) calc(17px + var(--ci-mobile-safe-left));
    background: var(--surface);
    backdrop-filter: none;
  }
}

@mixin mobile-manager-layout($root: '.manager-root') {
  #{$root} {
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    max-width: 100%;
    max-height: 100%;
    padding: 0;
    overflow: hidden;
  }

  #{$root} :deep(.info-bubble-panel) {
    position: fixed;
    z-index: 60;
    top: 50%;
    right: calc(16px + var(--ci-mobile-safe-right));
    left: calc(16px + var(--ci-mobile-safe-left));
    width: auto;
    max-width: none;
    max-height: min(60dvh, 420px);
    box-sizing: border-box;
    overflow-y: auto;
    overscroll-behavior: contain;
    transform: translateY(calc(-50% - 3px));
    pointer-events: auto;
    touch-action: pan-y;
    -webkit-overflow-scrolling: touch;
  }

  #{$root} :deep(.info-bubble:hover .info-bubble-panel),
  #{$root} :deep(.info-bubble:focus-within .info-bubble-panel) {
    transform: translateY(-50%);
  }

  .manager-dialog {
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    max-width: none;
    max-height: none;
    box-sizing: border-box;
    border-width: 0;
    border-radius: 0;
  }

  .manager-dialog.onboarding {
    height: 100%;
    .dialog-body { flex: 1 1 auto; }
    .dialog-header { padding: calc(10px + var(--ci-mobile-safe-top)) 14px 10px; }
    .dialog-header h1 { font-size: 18px; }
    .phase-badge { display: none; }
  }
  .mode-selection {
    padding: 18px 16px calc(20px + var(--ci-mobile-safe-bottom));
    gap: 16px;
    align-content: safe center;
    .name-frame { width: 142px; }
    .mode-selection-hero p { font-size: 13px; }
  }
  .mode-choice-grid { grid-template-columns: 1fr; gap: 14px; }
  .mode-choice-card {
    display: grid;
    grid-template-columns: 32% minmax(0,1fr);
    gap: 5px 10px;
    min-height: 154px;
    padding: 18px 19px 18px 8px;
    text-align: left;
    .mode-art { grid-row: 1 / 4; width: 100%; height: 100%; }
    strong { font-size: 21px; }
    small { font-size: 13px; }
  }
  .mode-choice-action { justify-content: flex-start; gap: 10px; padding-top: 0; font-size: 14px; }
  .mode-choice-action::before, .mode-choice-action::after { display: none; }
  .flash-picture-step { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .flash-picture-step .flash-image-preview img { height: 182px; }
  .flash-step-actions > span { align-self: center; font-size: 12px; white-space: normal; }
  .flash-source-grid button { padding-inline: 3px; font-size: 13px; flex-direction: column; gap: 4px; min-height: 76px; }
  .flash-source-grid svg { width: 18px; height: 18px; }
  .flash-progress { font-size: 13px; gap: 9px; font-family: inherit; }
  .flash-progress span { gap: 7px; }
  .flash-progress span:not(:last-child)::after { width: clamp(8px, 6vw, 25px); }
  .dialog-header {
    position: sticky;
    z-index: 3;
    top: 0;
    align-items: center;
    gap: 8px;
    padding: calc(12px + var(--ci-mobile-safe-top)) calc(14px + var(--ci-mobile-safe-right)) 12px calc(14px + var(--ci-mobile-safe-left));
  }

  .header-title {
    flex: 1 1 auto;
    gap: 8px;
  }

  .header-title-copy {
    display: block;
    min-width: 0;
  }

  .dialog-header h1 {
    font-size: 19px;
  }

  .header-actions {
    gap: 8px;
  }

  .header-back-button,
  .close-button {
    width: 42px;
    height: 42px;
    flex: 0 0 42px;
  }

  .return-library-button {
    width: 42px;
    min-width: 42px;
    height: 42px;
    padding: 0;
    overflow: hidden;
    font-size: 0;
  }

  .return-library-button::before {
    content: '←';
    font-size: 20px;
  }

  .viewer-preview-trigger {
    min-height: 42px;
    padding: 0 10px;
  }


  .flash-mode-gallery {
    width: 100%;
    margin: 0;
    padding: 24px 18px 20px;
    align-content: start;
  }

  .flash-character-results,
  .pro-source-shortcuts {
    grid-template-columns: 1fr;
  }

  .flash-character-results {
    max-height: 220px;
  }

  .flash-image-preview {
    min-height: 100px;
  }

  .flash-image-preview img {
    height: min(27vh, 260px);
  }

  .flash-step-actions {
    align-items: stretch;
  }

  .flash-confirm-card {
    grid-template-columns: 82px minmax(0, 1fr);
  }

  .flash-confirm-card img {
    width: 82px;
    height: 104px;
  }

  .field-grid,
  .metadata-field-grid,
  .color-grid,
  .gallery-storage-fields,
  .gallery-fields {
    grid-template-columns: 1fr;
  }

  .metadata-editor-panel,
  .avatar-source-panel {
    padding: 14px;
  }

  .avatar-source-options {
    grid-template-columns: 1fr;
  }

  .story-editor-heading {
    align-items: stretch;
    flex-direction: column;
  }

  .story-add-button {
    width: 100%;
  }

  .story-section-card {
    padding: 14px;
  }

  .story-section-actions button {
    width: 40px;
    min-height: 40px;
  }

  .gallery-card {
    grid-template-columns: 76px minmax(0, 1fr);
  }

  .image-preview,
  .image-preview img,
  .image-preview video {
    min-height: 112px;
  }

  .gallery-actions {
    grid-column: 1 / -1;
    flex-direction: row;
    justify-content: flex-end;
  }

  .gallery-actions button {
    width: 44px;
    height: 44px;
  }

  .save-bar {
    align-items: stretch;
    flex-direction: column;
  }

  .output-heading {
    align-items: flex-start;
  }

  .primary-button {
    width: 100%;
  }
}

@media (max-width: 720px) {
  @include mobile-manager-layout;
}

.manager-root.force-mobile-layout {
  @include mobile-manager-layout('&');
}
</style>
