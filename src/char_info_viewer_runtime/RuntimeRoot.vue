<template>
  <template v-for="message in state.messages" :key="message.messageId">
    <Teleport v-for="card in message.cards" :key="card.key" :to="isolatedSurface(card.host)">
      <div
        class="char-info-runtime-message"
        :class="managerThemeClass(state.settings.themeMode)"
        :data-char-info-message-id="message.messageId"
        :data-char-info-render-key="card.renderKey"
      >
        <ViewerApp
          :key="`${card.renderKey}:${state.visualRevision}`"
          :yaml-text="card.yamlText"
          :message-id="message.messageId"
          :normal-card-style="state.settings.normalCardStyle"
          :light="lightAppearance"
          :effects-enabled="state.settings.effectsEnabled"
          :force-mobile-layout="state.settings.forceMobileLayout"
          :font-size-adjustment="state.settings.fontSizeAdjustment"
          :debug-enabled="state.settings.debugEnabled"
          :image-source-priority="activeImageSourcePriority"
          :collapse-mode-enabled="state.settings.collapseModeEnabled"
          :always-expand-rules="state.settings.alwaysExpandRules"
          :auto-collapse-rules="state.settings.autoCollapseRules"
          :level-gap-collapse-enabled="state.settings.levelGapCollapseEnabled"
          :level-gap-collapse-threshold="state.settings.levelGapCollapseThreshold"
          :player-level="readPlayerLevel(message.messageId)"
          :generated-portrait-url="storyPortraitViews.get(card.key)?.url"
          :on-generated-portrait-load-error="() => reportPortraitLoadError(storyPortraitViews.get(card.key)?.target)"
          :save-state="state.saveStateByCard[card.saveKey]"
          :save-feedback="feedback => props.saveFeedbackHandler(card.saveKey, feedback)"
          embedded
        >
          <template #portrait-actions="{ authored }">
            <PortraitControls
              v-if="portraitControlsEnabled && !authored && storyPortraitViews.get(card.key)"
              :key="storyPortraitViews.get(card.key)!.target.key"
              :target="storyPortraitViews.get(card.key)!.target"
              :job="portraitJobsByKey.get(storyPortraitViews.get(card.key)!.target.key)"
              :previous-request="portraitRequestsByImage.get(storyPortraitViews.get(card.key)!.url)"
              :image-url="storyPortraitViews.get(card.key)!.url"
              :availability="state.portraitAvailability"
              :active-format="state.portraitFormat"
              :prepare-prompt="portraits.preparePrompt"
              @prepare="portraits.updateAvailability"
              @submit="(description, prompt) => portraits.submit(storyPortraitViews.get(card.key)!.target, description, prompt)"
            />
          </template>
        </ViewerApp>
      </div>
    </Teleport>
  </template>

  <Teleport v-if="state.library?.activityTarget" :to="state.library.activityTarget">
    <div ref="feedHost" class="ci-feed-host" data-char-info-runtime-owned=""></div>
    <Teleport v-if="feedHost" :to="isolatedSurface(feedHost)">
      <LibraryActivity
        :key="state.library.messageId"
        :library="state.library"
        :collapse="activityCollapse"
        :class="managerThemeClass(state.settings.themeMode)"
        data-char-info-runtime-owned=""
        @read="readActivity"
        @open="openActivityCharacter"
      />
    </Teleport>
  </Teleport>

  <Teleport v-if="state.library" :to="isolatedSurface(state.library.host)">
    <button
      v-if="!characterLibraryOpen"
      ref="libraryEntry"
      :title="floatingButtonAriaLabel"
      aria-haspopup="dialog"
      class="char-info-library-floating-button"
      :class="managerThemeClass(state.settings.themeMode)"
      type="button"
      :style="floatingButtonStyle"
      :aria-label="floatingButtonAriaLabel"
      @click="openLibraryFromFloatingButton"
      @pointerdown="beginFloatingButtonDrag"
      @pointermove="moveFloatingButton"
      @pointerup="endFloatingButtonDrag"
      @pointercancel="cancelFloatingButtonDrag"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6.5-1a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2 20.5c0-4 3.1-7 7-7s7 3 7 7v.5H2v-.5Zm13.2-7.1c3.8.3 6.8 3.2 6.8 7.1v.5h-4v-.5c0-2.8-1-5.2-2.8-7.1Z"
        />
      </svg>
      <span
        v-if="state.library.unreadCharacterNames.length || unreadThoughtCount"
        class="char-info-library-notification-dot"
        aria-hidden="true"
      ></span>
    </button>

    <div v-if="characterLibraryOpen" class="char-info-character-library-backdrop">
      <section
        ref="viewerWindowRef"
        v-dialog-focus="dismissLibraryLayer"
        tabindex="-1"
        :inert="!!state.settingsView"
        class="char-info-library-overlay char-info-character-library"
        :class="[
          managerThemeClass(state.settings.themeMode),
          {
            'worldbook-mode': state.library.worldbookOpen,
            'force-mobile-layout': state.settings.forceMobileLayout,
          },
        ]"
        :style="viewerWindowStyle"
        role="dialog"
        aria-modal="false"
        aria-label="角色资料库"
      >
        <header
          class="char-info-character-library-header"
          @pointerdown="beginViewerWindowDrag"
          @pointermove="moveViewerWindow"
          @pointerup="endViewerWindowDrag"
          @pointercancel="cancelViewerWindowDrag"
        >
          <div class="char-info-character-library-title">
            <button v-if="state.library.viewerOpen" class="ci-folio-back" type="button" @click="showLibraryListFromViewer">‹ 角色列表</button>
            <h2>角色资料库</h2>
            <div v-if="state.library.worldbookOpen" class="char-info-character-library-summary">
              <span>世界书角色</span>
              <span class="char-info-character-library-count" role="status">
                <strong>{{ worldbookLibrarySummary.filtered }}</strong>
                <span>{{ worldbookLibrarySummary.filtered === worldbookLibrarySummary.total ? '个角色' : `/ ${worldbookLibrarySummary.total} 个角色` }}</span>
              </span>
            </div>
            <p v-else-if="showActivity">第 {{ state.library.messageId }} 楼</p>
            <p v-else>
              当前聊天角色 · 筛选：{{ activeFilterLabel }} · {{ filteredCharacters.length }}/{{ libraryCharacterCount }} 位角色
            </p>
          </div>

          <div class="char-info-library-source-switch char-info-character-library-switch" role="group" aria-label="角色资料来源">
            <button
              v-if="popupActivity"
              type="button"
              :class="{ active: showActivity }"
              :aria-pressed="showActivity"
              @click="openActivityPage"
            >动态</button>
            <button
              type="button"
              :class="{ active: !showActivity && !state.library.worldbookOpen }"
              :aria-pressed="!showActivity && !state.library.worldbookOpen"
              @click="openRosterPage"
            >
              角色图鉴
            </button>
            <button
              type="button"
              :class="{ active: state.library.worldbookOpen }"
              :aria-pressed="state.library.worldbookOpen"
              @click="props.onOpenWorldbookLibrary"
            >
              世界书
            </button>
          </div>

          <div class="char-info-character-library-actions">
          <button
            v-if="!state.library.worldbookOpen"
            class="char-info-library-icon-action"
            title="刷新角色资料"
            type="button"
            :disabled="state.library.loading"
            :aria-label="state.library.loading ? '正在刷新角色资料' : '刷新角色资料'"
            @click="onRefreshLibrary"
          >
            <svg :class="{ spinning: state.library.loading }" aria-hidden="true" viewBox="0 0 24 24">
              <path d="M20 11a8 8 0 1 0-2.34 5.66" />
              <path d="M20 5v6h-6" />
            </svg>
          </button>
            <button
              class="char-info-character-library-edit-action"
              type="button"
              aria-label="编辑角色档案"
              title="编辑角色档案"
              @click="editCharacterProfileFromHeader"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M4 19.5V15l10.8-10.8a2.1 2.1 0 0 1 3 0l2 2a2.1 2.1 0 0 1 0 3L9 20H4Z" />
                <path d="m13.5 5.5 5 5" />
              </svg>
            </button>
            <button class="char-info-character-library-settings-action" type="button" aria-label="查看器设置" title="设置" @click="onOpenSettings">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="3.2" />
                <path d="M10 2h4l.6 2.6 1.9.8 2.3-1.4 2.8 2.8-1.4 2.3.8 1.9 2 .5v3l-2 .5-.8 1.9 1.4 2.3-2.8 2.8-2.3-1.4-1.9.8L14 24h-4l-.6-2.6-1.9-.8L5.2 22l-2.8-2.8 1.4-2.3L3 15l-2-.5v-3l2-.5.8-1.9-1.4-2.3L5.2 4l2.3 1.4 1.9-.8Z" transform="translate(1.2 .3) scale(.9)" />
              </svg>
              <span>设置</span>
            </button>
            <button type="button" aria-label="关闭角色资料库" @click="closeCharacterLibrary">×</button>
          </div>
        </header>

        <div class="char-info-character-library-body">
          <WorldbookCharacterLibrary
            v-if="state.library.worldbookOpen"
            embedded
            :force-mobile-layout="state.settings.forceMobileLayout"
            :theme-mode="state.settings.themeMode"
            @close="closeCharacterLibrary"
            @open-current-chat="openRosterPage"
            @selection-changed="worldbookName => (activeWorldbookEditorTarget = worldbookName)"
            @summary-changed="summary => (worldbookLibrarySummary = summary)"
            @edit="onEditWorldbookCharacter"
          />

          <LibraryActivity
            v-else-if="showActivity"
            :key="state.library.messageId"
            :library="state.library"
            :collapse="activityCollapse"
            popup
            @read="readActivity"
            @open="openActivityCharacter"
          />
          <template v-else>
            <div class="char-info-library-current-layout" :class="{ 'viewer-open': state.library.viewerOpen }">
              <div class="char-info-library-list-backdrop">
              <section
                class="char-info-library-list-dialog"
                :class="{ 'force-mobile-layout': state.settings.forceMobileLayout }"
                aria-label="当前聊天角色列表"
              >
        <div class="char-info-library-list-controls">
          <label>
            <span class="sr-only">搜索角色</span>
            <input ref="searchInputRef" v-model.trim="searchText" type="search" placeholder="搜索姓名、种族或身份" />
          </label>
          <div
            class="char-info-library-filters"
            role="group"
            aria-label="角色筛选"
          >
            <button
              v-for="option in filterOptions"
              :key="option.value"
              type="button"
              :class="{ active: activeFilter === option.value }"
              :aria-pressed="activeFilter === option.value"
              @click="activeFilter = option.value"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <p v-if="state.library.error" class="char-info-library-error">{{ state.library.error }}</p>
        <p v-else-if="!state.library.loading && filteredCharacters.length === 0" class="char-info-library-empty" role="status">
          没有符合筛选条件的角色。
        </p>

        <div class="char-info-library-list">
          <button
            v-for="character in filteredCharacters"
            :key="character.name"
            type="button"
            :class="{
              active: selectedCharacter?.name === character.name,
              unread: state.library.unreadCharacterNames.includes(character.name),
            }"
            :aria-current="selectedCharacter?.name === character.name ? 'true' : undefined"
            @click="openCharacter(character.name)"
          >
            <span class="char-info-library-avatar">
              <img
                v-if="character.avatarUrl && !failedAvatarUrls.has(character.avatarUrl)"
                :src="character.avatarUrl"
                :alt="`${character.name}头像`"
                loading="lazy"
                referrerpolicy="no-referrer"
                @error="onAvatarError(character.avatarUrl)"
              />
              <span v-else aria-hidden="true">{{ character.name.slice(0, 1) }}</span>
            </span>
            <span class="char-info-library-list-copy">
              <small>{{ [character.race, character.identity.split(' · ')[0]].filter(Boolean).join(' · ') || '资料待补全' }}</small>
              <strong>{{ character.name }}</strong>
              <span class="ci-roster-events">
                <template v-if="character.events.length">
                  <span
                    v-for="(event, index) in character.events.slice(0, 2)" :key="index"
                    :class="{ loss: event.rank >= 5 || (event.delta ?? 0) < 0, gain: (event.delta ?? 0) > 0 }">{{ event.text }}</span>
                  <span v-if="character.events.length > 2">+{{ character.events.length - 2 }}</span>
                </template>
                <span v-else class="ci-roster-quiet">{{ character.notice }}</span>
              </span>
            </span>
            <span class="char-info-library-list-meta">
              <span class="char-info-library-affinity">♡ {{ character.affinity ?? '—' }}</span>
              <span class="char-info-library-presence" :class="{ away: !character.inScene }">
                {{ character.inScene ? '在场' : '不在场' }}
              </span>
            </span>
            <span
              v-if="state.library.unreadCharacterNames.includes(character.name)"
              class="char-info-library-character-dot"
              aria-label="好感度有更新"
            ></span>
          </button>
        </div>

        <section
          v-show="innerThoughtInboxOpen"
          id="char-info-inner-thought-inbox"
          class="char-info-inner-thought-inbox"
          aria-labelledby="char-info-inner-thought-inbox-title"
        >
          <h3 id="char-info-inner-thought-inbox-title">心里话信箱</h3>
          <p v-if="!innerThoughtEntries.length">还没有新的心里话。</p>
          <ul v-else>
            <li v-for="entry in innerThoughtEntries" :key="entry.name">
              <span class="char-info-library-avatar">
                <img
                  v-if="entry.avatarUrl && !failedAvatarUrls.has(entry.avatarUrl)"
                  :src="entry.avatarUrl"
                  alt=""
                  loading="lazy"
                  referrerpolicy="no-referrer"
                  @error="onAvatarError(entry.avatarUrl)"
                />
                <span v-else aria-hidden="true">{{ entry.name.slice(0, 1) }}</span>
              </span>
              <div>
                <strong>{{ entry.name }}</strong>
                <p>{{ entry.text }}</p>
              </div>
            </li>
          </ul>
        </section>
        <nav class="char-info-library-mobile-dock" aria-label="角色资料库操作">
          <button type="button" aria-label="搜索角色" @click="focusLibrarySearch">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4 4" />
            </svg>
            <span>搜索</span>
          </button>
          <button
            type="button"
            class="char-info-inner-thought-inbox-button"
            :aria-label="unreadThoughtCount ? `信箱，${unreadThoughtCount} 条未读心里话` : '信箱'"
            aria-controls="char-info-inner-thought-inbox"
            :aria-expanded="innerThoughtInboxOpen"
            @click="innerThoughtInboxOpen = !innerThoughtInboxOpen"
          >
            <span class="char-info-inner-thought-inbox-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m4 7 8 6 8-6" />
              </svg>
              <span v-if="unreadThoughtCount" class="char-info-inner-thought-inbox-count">{{ unreadThoughtCount }}</span>
            </span>
            <span>信箱</span>
          </button>
          <button class="primary" type="button" aria-label="返回游戏并关闭角色资料库" @click="closeCharacterLibrary">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="m4 11 8-7 8 7" />
              <path d="M6.5 10v10h11V10M9.5 20v-6h5v6" />
            </svg>
            <span>返回游戏</span>
          </button>
          <button type="button" :disabled="state.library.loading" aria-label="刷新角色列表" @click="onRefreshLibrary">
            <svg :class="{ spinning: state.library.loading }" aria-hidden="true" viewBox="0 0 24 24">
              <path d="M20 11a8 8 0 1 0-2.34 5.66" />
              <path d="M20 5v6h-6" />
            </svg>
            <span>刷新</span>
          </button>
          <button type="button" aria-label="打开查看器设置" @click="onOpenSettings">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M10 2h4l.6 2.6 1.9.8 2.3-1.4 2.8 2.8-1.4 2.3.8 1.9 2 .5v3l-2 .5-.8 1.9 1.4 2.3-2.8 2.8-2.3-1.4-1.9.8L14 24h-4l-.6-2.6-1.9-.8L5.2 22l-2.8-2.8 1.4-2.3L3 15l-2-.5v-3l2-.5.8-1.9-1.4-2.3L5.2 4l2.3 1.4 1.9-.8Z" transform="translate(1.2 .3) scale(.9)" />
            </svg>
            <span>设置</span>
          </button>
        </nav>
      </section>
    </div>

              <section class="char-info-library-current-viewer" aria-label="当前聊天角色资料">
      <main class="char-info-library-viewer">
        <ViewerApp
          v-if="!state.library.viewerLoading && selectedCharacter && selectedCharacterYaml"
          :key="`${state.library.messageId}:${state.library.revision}:${selectedCharacter.name}`"
          :yaml-text="selectedCharacterYaml"
          :message-id="state.library.messageId"
          :normal-card-style="state.settings.normalCardStyle"
          :light="lightAppearance"
          :effects-enabled="state.settings.effectsEnabled"
          :force-mobile-layout="state.settings.forceMobileLayout"
          :font-size-adjustment="state.settings.fontSizeAdjustment"
          :debug-enabled="state.settings.debugEnabled"
          :image-source-priority="activeImageSourcePriority"
          :entrance-quote-override="selectedCharacter.innerThought"
          :generated-portrait-url="selectedPortrait?.url"
          :on-generated-portrait-load-error="() => reportPortraitLoadError(selectedPortrait?.target)"
          embedded
          read-only
        >
          <template #activity>
            <CharacterStatusPanel v-if="selectedCharacter && state.library" :character="selectedCharacter" :message-id="state.library.messageId" />
          </template>
          <template #portrait-actions="{ authored }">
            <PortraitControls
              v-if="portraitControlsEnabled && !authored && selectedPortrait"
              :key="selectedPortrait.target.key"
              :target="selectedPortrait.target"
              :job="portraitJobsByKey.get(selectedPortrait.target.key)"
              :previous-request="portraitRequestsByImage.get(selectedPortrait.url)"
              :image-url="selectedPortrait.url"
              :availability="state.portraitAvailability"
              :active-format="state.portraitFormat"
              :prepare-prompt="portraits.preparePrompt"
              @prepare="portraits.updateAvailability"
              @submit="(description, prompt) => selectedPortrait && portraits.submit(selectedPortrait.target, description, prompt)"
            />
          </template>
        </ViewerApp>
        <div v-else class="char-info-library-placeholder">
          <span aria-hidden="true">◇</span>
          <p>
            {{
              state.library.viewerLoading
                ? '正在准备最新角色资料…'
                : state.library.loading
                  ? '正在读取角色资料…'
                  : '没有符合条件的角色，请调整搜索词或筛选条件。'
            }}
          </p>
        </div>
      </main>

      <nav class="char-info-library-viewer-mobile-dock" aria-label="角色资料操作">
        <button class="viewer-dock-list" type="button" aria-label="返回角色列表" @click="showLibraryListFromViewer">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M5 6h14M5 12h14M5 18h14" />
            <circle cx="3" cy="6" r="0.75" />
            <circle cx="3" cy="12" r="0.75" />
            <circle cx="3" cy="18" r="0.75" />
          </svg>
          <span>角色列表</span>
        </button>
        <button class="primary viewer-dock-home" type="button" aria-label="返回游戏并关闭角色资料" @click="closeCharacterLibrary">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="m4 11 8-7 8 7" />
            <path d="M6.5 10v10h11V10M9.5 20v-6h5v6" />
          </svg>
          <span>返回游戏</span>
        </button>
        <button
          v-if="selectedCharacter"
          class="viewer-dock-profile"
          type="button"
          :aria-label="selectedCharacter.hasProfileRecord ? '编辑角色档案' : '添加角色档案'"
          @click="props.onEditCurrentChatCharacterProfile(selectedCharacter.name)"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 19.5V15l10.8-10.8a2.1 2.1 0 0 1 3 0l2 2a2.1 2.1 0 0 1 0 3L9 20H4Z" />
            <path d="m13.5 5.5 5 5" />
          </svg>
          <span>{{ selectedCharacter.hasProfileRecord ? '编辑档案' : '添加档案' }}</span>
        </button>
      </nav>
              </section>
            </div>
          </template>
        </div>
      </section>
    </div>
  </Teleport>

  <Teleport v-if="state.settingsView" :to="isolatedSurface(state.settingsView.host)">
    <div
      class="char-info-settings-backdrop"
      :class="managerThemeClass(state.settings.themeMode)"
      @click.self="onCloseSettings"
    >
      <section
        v-dialog-focus="onCloseSettings"
        class="char-info-settings-dialog"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="char-info-settings-title"
      >
        <header>
          <h2 id="char-info-settings-title">查看器设置</h2>
          <button type="button" aria-label="关闭查看器设置" @click="onCloseSettings">×</button>
        </header>

        <div class="char-info-settings-body">
          <nav class="char-info-settings-nav" aria-label="设置分类">
            <template v-for="section in settingsSections" :key="section.id">
            <span v-if="section.id === 'performance'" class="char-info-settings-nav-heading">查看器设定</span>
            <button
              type="button"
              :class="{ 'char-info-settings-nav-debug': section.id === 'diagnostics' }"
              :aria-current="activeSettingsSection === section.id ? 'true' : undefined"
              :aria-controls="settingsPanelId(section.id)"
              @click="selectSettingsSection(section.id)"
            >
              {{ section.label }}
            </button>
            </template>
          </nav>

          <div ref="settingsContent" class="char-info-settings-fields">
            <h3 id="char-info-settings-section-heading">{{ activeSettingsLabel }}</h3>

            <section
              v-show="activeSettingsSection === 'library'"
              :id="settingsPanelId('library')"
              class="char-info-settings-panel"
              aria-labelledby="char-info-settings-section-heading"
            >
              <div class="char-info-settings-rows">
                <label>
                  <span>
                    <strong>界面主题</strong>
                  </span>
                  <select v-model="themeModeDraft" @change="applySettings">
                    <option value="light">浅色</option>
                    <option value="parchment">羊皮纸</option>
                    <option value="gray">深灰</option>
                    <option value="dark">深蓝</option>
                  </select>
                </label>
                <label>
                  <span>
                    <strong>角色动态</strong>
                    <small>聊天内嵌显示在最新回复下方。选择浮窗后，点悬浮按钮查看动态。</small>
                  </span>
                  <select v-model="activityDisplayDraft" aria-label="角色动态" @change="applySettings">
                    <option value="inline">聊天内嵌</option>
                    <option value="popup">浮窗显示</option>
                  </select>
                </label>
                <label>
                  <span>
                    <strong>普通角色卡样式</strong>
                    <small>用于聊天和角色资料库中的无图角色，不影响立绘角色卡。</small>
                  </span>
                  <select v-model="normalCardStyleDraft" aria-label="普通角色卡样式" @change="applySettings">
                    <option value="legacy">经典</option>
                    <option value="folio-02">新版</option>
                  </select>
                </label>
              </div>

              <div class="char-info-settings-rows">
                <label>
                  <span><strong>ImgBed 站点</strong><small>在线编辑器和图片上传共用此站点。已有图片链接保持不变。</small></span>
                  <select v-model="imgbedSiteDraft" aria-label="ImgBed 站点" @change="applySettings">
                    <option value="production">正式站</option>
                    <option value="staging">测试站</option>
                  </select>
                </label>
              </div>
              <section class="char-info-settings-priority" aria-labelledby="char-info-image-source-priority-label">
                <label class="char-info-settings-switch char-info-settings-priority-switch">
                  <span>
                    <strong id="char-info-image-source-priority-label">图片来源优先级</strong>
                    <small>开启后，查看器会优先尝试排在前面的网站；关闭时保持作者原本的图片顺序。</small>
                  </span>
                  <span class="char-info-settings-priority-toggle-wrap">
                    <small>{{ imageSourcePriorityEnabledDraft ? '已开启' : '已关闭' }}</small>
                    <input
                      v-model="imageSourcePriorityEnabledDraft"
                      class="char-info-settings-priority-toggle"
                      type="checkbox"
                      role="switch"
                      aria-label="启用图片来源优先级"
                      @change="toggleImageSourcePriority"
                    />
                  </span>
                </label>

                <div v-if="imageSourcePriorityEnabledDraft" class="char-info-settings-priority-editor">
                  <p>一个输入框只填一个图片网站。数字越小，优先级越高。</p>
                  <div class="char-info-settings-priority-list">
                    <div
                      v-for="(priority, index) in imageSourcePriorityDraft"
                      :key="index"
                      class="char-info-settings-priority-row"
                    >
                      <span class="char-info-settings-priority-index" aria-hidden="true">{{ index + 1 }}</span>
                      <input
                        v-model.trim="imageSourcePriorityDraft[index]"
                        type="text"
                        :aria-label="`第 ${index + 1} 个图片网站`"
                        placeholder="例如：files.catbox.moe"
                        spellcheck="false"
                        @change="applySettings"
                      />
                      <div class="char-info-settings-priority-actions">
                        <button
                          type="button"
                          :disabled="index === 0"
                          :aria-label="`上移第 ${index + 1} 个图片网站`"
                          title="上移"
                          @click="moveImageSourcePriority(index, -1)"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          :disabled="index === imageSourcePriorityDraft.length - 1"
                          :aria-label="`下移第 ${index + 1} 个图片网站`"
                          title="下移"
                          @click="moveImageSourcePriority(index, 1)"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          :aria-label="`删除第 ${index + 1} 个图片网站`"
                          title="删除"
                          @click="removeImageSourcePriority(index)"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                  <div class="char-info-settings-priority-footer">
                    <button type="button" @click="useRecommendedImageSourcePriority">使用推荐顺序</button>
                    <button type="button" @click="addImageSourcePriority">＋ 添加图片来源</button>
                  </div>
                </div>
              </section>

              <div class="char-info-settings-callout">
                <span><strong>图床功能</strong><small>{{ IMGBED_SITES[imgbedSiteDraft] }}</small></span>
                <a class="char-info-settings-link" :href="IMGBED_SITES[imgbedSiteDraft] + '/account/'" target="_blank" rel="noopener noreferrer">登录 ImgBed</a>
              </div>
            </section>

            <section
              v-show="activeSettingsSection === 'performance'"
              :id="settingsPanelId('performance')"
              class="char-info-settings-panel"
              aria-labelledby="char-info-settings-section-heading"
            >
              <div class="char-info-settings-rows">
                <label>
                  <span>
                    <strong>显示楼层数</strong>
                    <small>从最新楼层开始计数。设为 0 时，渲染酒馆已加载的所有楼层。</small>
                  </span>
                  <input
                    v-model.number="floorLimitDraft"
                    type="number"
                    :min="MIN_ACTIVE_FLOOR_LIMIT"
                    :max="MAX_ACTIVE_FLOOR_LIMIT"
                    inputmode="numeric"
                    @change="applySettings"
                  />
                </label>

                <label>
                  <span>
                    <strong>单层最大渲染数量</strong>
                    <small>设为 0 时不限张数。超过上限的楼层会暂停渲染。</small>
                  </span>
                  <input
                    v-model.number="maxCardsPerMessageDraft"
                    type="number"
                    :min="MIN_MAX_CARDS_PER_MESSAGE"
                    :max="MAX_MAX_CARDS_PER_MESSAGE"
                    inputmode="numeric"
                    @change="applySettings"
                  />
                </label>

                <label class="char-info-settings-switch">
                  <span>
                    <strong>视觉特效</strong>
                    <small>关闭可降低手机负担。</small>
                  </span>
                  <input v-model="effectsEnabledDraft" type="checkbox" @change="applySettings" />
                </label>
              </div>
            </section>

            <section
              v-show="activeSettingsSection === 'appearance'"
              :id="settingsPanelId('appearance')"
              class="char-info-settings-panel"
              aria-labelledby="char-info-settings-section-heading"
            >
              <div class="char-info-settings-rows">
                <label>
                  <span>
                    <strong>对白美化</strong>
                    <small>仅处理带有 say 标签的对白。无图时保留原文或显示引号。</small>
                  </span>
                  <select v-model="dialogueModeDraft" aria-label="对白美化" @change="applySettings">
                    <option value="off">关闭</option>
                    <option value="images">仅有图片的角色</option>
                    <option value="all">全部角色</option>
                  </select>
                </label>
                <label v-if="dialogueModeDraft !== 'off'">
                  <span>
                    <strong>潜台词</strong>
                    <small>点击带点线的词，查看或收起上方的小字。</small>
                  </span>
                  <select v-model="subtextModeDraft" aria-label="潜台词" @change="applySettings">
                    <option value="always">始终显示</option>
                    <option value="click">点击显示</option>
                    <option value="hidden">隐藏</option>
                  </select>
                </label>
                <label class="char-info-settings-switch">
                  <span>
                    <strong>折叠心声</strong>
                    <small>点击姓名旁或正文中的心声入口展开。关闭时保留酒馆原文。</small>
                  </span>
                  <input v-model="thoughtEnabledDraft" type="checkbox" @change="applySettings" />
                </label>
                <label v-if="thoughtEnabledDraft">
                  <span><strong>默认心声主题</strong></span>
                  <select v-model="thoughtThemeDraft" aria-label="默认心声主题" @change="applySettings">
                    <option value="paper">旧信笺</option>
                    <option value="mist">紫藤雾</option>
                    <option value="sea">月下海</option>
                  </select>
                </label>
                <label>
                  <span>
                    <strong>文字大小</strong>
                    <small>只调整角色卡文字，不放大立绘或卡片尺寸。</small>
                  </span>
                  <select v-model.number="fontSizeAdjustmentDraft" @change="applySettings">
                    <option :value="-1">较小</option>
                    <option :value="0">标准</option>
                    <option :value="2">较大</option>
                    <option :value="4">特大</option>
                  </select>
                </label>

                <label class="char-info-settings-switch">
                  <span>
                    <strong>在角色卡中强制使用移动布局</strong>
                    <small>关闭时，角色卡会按窗口宽度自动调整。</small>
                  </span>
                  <input v-model="forceMobileLayoutDraft" type="checkbox" @change="applySettings" />
                </label>
              </div>

              <section class="char-info-settings-priority char-info-collapse-settings" aria-labelledby="char-info-collapse-mode-label">
                <label class="char-info-settings-switch char-info-settings-priority-switch">
                  <span>
                    <strong id="char-info-collapse-mode-label">折叠模式</strong>
                    <small>普通角色卡可按字段规则或等级差自动显示紧凑卡；立绘角色卡不受影响。</small>
                  </span>
                  <span class="char-info-settings-priority-toggle-wrap">
                    <small>{{ collapseModeEnabledDraft ? '已开启' : '已关闭' }}</small>
                    <input
                      v-model="collapseModeEnabledDraft"
                      class="char-info-settings-priority-toggle"
                      type="checkbox"
                      role="switch"
                      aria-label="启用角色卡折叠模式"
                      @change="applySettings"
                    />
                  </span>
                </label>

                <div v-if="collapseModeEnabledDraft" class="char-info-settings-priority-editor char-info-collapse-settings-editor">
                  <section v-for="group in collapseRuleGroups" :key="group.label" class="char-info-rule-group">
                    <div class="char-info-settings-subheading">
                      <strong>{{ group.label }}</strong>
                      <button type="button" @click="addCollapseRule(group.rules)">添加规则</button>
                    </div>
                    <p v-if="!group.rules.length">还没有规则。</p>
                    <div v-for="(rule, index) in group.rules" :key="index" class="char-info-rule-row">
                      <select v-model="rule.path" :aria-label="`${group.label}第 ${index + 1} 条规则的字段`" @change="applySettings">
                        <option v-if="!collapseRuleFields.includes(rule.path)" :value="rule.path">{{ rule.path }}</option>
                        <option v-for="field in collapseRuleFields" :key="field" :value="field">{{ field }}</option>
                      </select>
                      <select v-model="rule.condition" :aria-label="`${group.label}第 ${index + 1} 条规则的条件`" @change="applySettings">
                        <option value="equals">等于</option>
                        <option value="includes">包含</option>
                        <option value="excludes">不包含</option>
                        <option v-if="rule.condition === 'pattern'" value="pattern">原通配条件</option>
                      </select>
                      <input v-model="rule.value" type="text" placeholder="填写值" :aria-label="`${group.label}第 ${index + 1} 条规则的值`" @change="applySettings" />
                      <button type="button" :aria-label="`删除${group.label}第 ${index + 1} 条规则`" @click="removeCollapseRule(group.rules, index)">删除</button>
                    </div>
                  </section>
                  <p>同组任一规则命中即生效。「始终展开」优先。字段不存在时，「不包含」也不会命中。</p>

                  <label class="char-info-settings-switch char-info-collapse-level-rule">
                    <span>
                    <strong>按等级差自动折叠</strong>
                      <small>角色比主角低指定等级以上时自动折叠；「始终展开」仍优先。</small>
                    </span>
                    <input v-model="levelGapCollapseEnabledDraft" type="checkbox" @change="applySettings" />
                  </label>

                  <label v-if="levelGapCollapseEnabledDraft" class="char-info-collapse-level-gap">
                    <span>
                      <strong>等级差</strong>
                      <small>主角等级读取自消息变量 <code>stat_data.主角.等级</code>。</small>
                    </span>
                    <input
                      v-model.number="levelGapCollapseThresholdDraft"
                      type="number"
                      :min="MIN_COLLAPSE_LEVEL_GAP"
                      :max="MAX_COLLAPSE_LEVEL_GAP"
                      inputmode="numeric"
                      @change="applySettings"
                    />
                  </label>
                </div>
              </section>
            </section>

            <section
              v-show="activeSettingsSection === 'generation'"
              :id="settingsPanelId('generation')"
              class="char-info-settings-panel"
              aria-labelledby="char-info-settings-section-heading"
            >
              <details class="char-info-settings-advanced">
                <summary>柏宝绘需要配置什么？</summary>
                <p>在柏宝绘选择生图渠道。ComfyUI 用户需要设置工作流、模型和 LoRA。CharInfo 负责改写和预览提示词、发起生图，并把结果关联到当前聊天的 NPC。</p>
              </details>
              <div class="char-info-settings-rows">
                <label class="char-info-settings-switch">
                  <span>
                    <strong>连接柏宝绘</strong>
                    <small v-if="useBaiBaiDraft">{{ state.portraitAvailability?.message || '柏宝绘已就绪。' }}</small>
                    <small v-else>开启后使用柏宝绘当前选中的生图渠道。</small>
                  </span>
                  <input
                    v-model="useBaiBaiDraft"
                    class="char-info-settings-priority-toggle"
                    type="checkbox"
                    role="switch"
                    aria-label="连接柏宝绘"
                    @change="applySettings"
                  />
                </label>

                <label class="char-info-settings-switch">
                  <span>
                    <strong>自动生成新 NPC 的立绘</strong>
                    <small>只处理新回复中首次出现且没有立绘的角色；命中「折叠模式 → 自动折叠」规则时跳过，不调用标签或生图 API。</small>
                  </span>
                  <input
                    v-model="autoGeneratePortraitsDraft"
                    type="checkbox"
                    :disabled="!useBaiBaiDraft"
                    @change="applySettings"
                  />
                </label>
              </div>
              <section class="char-info-settings-rows" aria-labelledby="portrait-api-heading">
                <div class="char-info-settings-subheading">
                  <strong id="portrait-api-heading">生成标签的 API</strong>
                  <small>{{ portraitOptionsDraft.independentApi ? '使用选中的独立 API' : '使用当前酒馆 API' }}</small>
                </div>
                <label class="char-info-settings-switch">
                  <span><strong>独立 API</strong><small>选择酒馆连接配置，或自填 OpenAI 兼容接口。</small></span>
                  <input v-model="portraitOptionsDraft.independentApi" type="checkbox" role="switch" @change="applySettings" />
                </label>
                <label v-if="portraitOptionsDraft.independentApi" class="char-info-portrait-api-source">
                  <span><strong>连接方式</strong></span>
                  <select v-model="portraitOptionsDraft.apiSource" @change="applySettings">
                    <option value="profile">酒馆连接配置</option>
                    <option value="custom">自定义 · OpenAI 兼容</option>
                  </select>
                </label>
                <div v-if="portraitOptionsDraft.independentApi && portraitOptionsDraft.apiSource === 'custom'" class="char-info-portrait-api-fields">
                  <label class="char-info-collapse-rule-field">
                    <span><strong>API URL</strong><small>填写含 /v1 的基础地址，或完整的 /chat/completions 地址。接口需允许浏览器跨域访问。</small></span>
                    <input v-model="portraitOptionsDraft.apiUrl" type="url" placeholder="https://api.example.com/v1" @change="applySettings" />
                  </label>
                  <label class="char-info-collapse-rule-field">
                    <span><strong>API Key</strong><small>仅本次运行有效；无需鉴权可留空。要记住连接，请用酒馆连接配置。</small></span>
                    <input v-model="portraitOptionsDraft.apiKey" type="password" autocomplete="new-password" @change="applySettings" />
                  </label>
                  <label class="char-info-collapse-rule-field">
                    <span><strong>模型名称</strong></span>
                    <input v-model="portraitOptionsDraft.apiModel" type="text" autocomplete="off" @change="applySettings" />
                  </label>
                </div>
                <label v-if="portraitOptionsDraft.independentApi && portraitOptionsDraft.apiSource === 'profile'">
                  <span><strong>API 配置</strong><small v-if="!portraitConnections.length">请先在酒馆连接管理器保存可用的连接。</small></span>
                  <select v-model="portraitOptionsDraft.profileId" @focus="refreshPortraitConnections" @change="applySettings">
                    <option value="">选择连接</option>
                    <option v-if="portraitOptionsDraft.profileId && !portraitConnections.some(item => item.id === portraitOptionsDraft.profileId)" :value="portraitOptionsDraft.profileId">原配置已不可用</option>
                    <option v-for="profile in portraitConnections" :key="profile.id" :value="profile.id">{{ profile.name }}</option>
                  </select>
                </label>
              </section>
              <details class="char-info-settings-advanced">
                <summary>提示词</summary>
                <label class="char-info-collapse-rule-field">
                  <span><strong>默认构图要求</strong><small>决定立绘的镜头、姿态和场景，适用于两种模型。</small></span>
                  <textarea v-model="portraitRewriteInstructionsDraft" rows="6" @change="applySettings"></textarea>
                </label>
                <label v-for="field in portraitPromptFields" :key="field.key" class="char-info-collapse-rule-field">
                  <span><strong>{{ field.label }}</strong><small v-if="field.hint">{{ field.hint }}</small></span>
                  <textarea v-model="portraitOptionsDraft[field.key]" :rows="field.rows" @change="applySettings"></textarea>
                </label>
                <button type="button" @click="restorePortraitRewriteInstructions">恢复默认提示词</button>
              </details>
              <details class="char-info-settings-advanced">
                <summary>提示词历史</summary>
                <p v-if="!portraitHistory.length">当前聊天暂无提示词记录。</p>
                <div v-else class="char-info-diagnostic-list char-info-settings-job-list">
                  <article v-for="(entry, index) in portraitHistory" :key="index" class="char-info-diagnostic-item">
                    <span class="char-info-diagnostic-status">{{ PORTRAIT_PHASE_LABELS[entry.phase] }}</span>
                    <details>
                      <summary>{{ entry.name }} · {{ new Date(entry.time).toLocaleString('zh-CN') }}</summary>
                      <p v-if="entry.issue">{{ entry.issue.stage }} · {{ entry.issue.message }}</p>
                      <p v-if="entry.description" class="char-info-portrait-request-text"><strong>角色描述</strong><br />{{ entry.description }}</p>
                      <p v-if="entry.prompt" class="char-info-portrait-request-text"><strong>{{ entry.prompt.format === 'nai' ? '画面标签' : 'Anima 标签' }}</strong><br />{{ entry.prompt.tags }}</p>
                      <p v-if="entry.prompt?.detail" class="char-info-portrait-request-text"><strong>{{ entry.prompt.format === 'nai' ? '角色标签' : '英文画面描述' }}</strong><br />{{ entry.prompt.detail }}</p>
                      <p v-if="entry.prompt?.negative" class="char-info-portrait-request-text"><strong>负面提示词</strong><br />{{ entry.prompt.negative }}</p>
                    </details>
                  </article>
                </div>
              </details>
              <details class="char-info-settings-advanced">
                <summary>图片历史</summary>
                <p v-if="!portraitImageHistory.length">当前聊天暂无生成图片。</p>
                <div v-else class="char-info-settings-image-history">
                  <a v-for="(entry, index) in portraitImageHistory" :key="index" :href="entry.imageUrl" target="_blank" rel="noopener noreferrer">
                    <img :src="entry.imageUrl" :alt="entry.name + '的立绘'" loading="lazy" />
                    <span>{{ entry.name }}</span>
                    <small>{{ new Date(entry.time).toLocaleString('zh-CN') }}</small>
                  </a>
                </div>
              </details>
            </section>

            <section
              v-show="activeSettingsSection === 'updates'"
              :id="settingsPanelId('updates')"
              class="char-info-settings-panel"
              aria-labelledby="char-info-settings-section-heading"
            >
              <UpdateSettings
                :state="state.update"
                :auto-update-enabled="autoUpdateEnabledDraft"
                @update:auto-update-enabled="autoUpdateEnabledDraft = $event; applySettings()"
                @check="updates.check(true)"
                @install="updates.install()"
              />
            </section>

            <section
              v-show="activeSettingsSection === 'diagnostics'"
              :id="settingsPanelId('diagnostics')"
              class="char-info-settings-panel"
              aria-labelledby="char-info-settings-section-heading"
            >
              <details class="char-info-settings-advanced">
                <summary>设置使用指南</summary>
                <p>要看旧消息，先向上滚动加载消息，再到「渲染与性能」调高「显示楼层数」。填 0 会显示所有已加载的楼层。</p>
                <p>同一条消息里的角色卡都没显示时，调高「单层最大渲染数量」或填 0 取消限制。卡片多时可能变慢。</p>
                <p>不确定该调多少时，用下方自检选择消息，查看建议值。</p>
              </details>
              <TroubleshootingWizard :state="state" :on-open-profile-editor="openProfileEditorFromWizard" />

              <div class="char-info-settings-rows">
                <label class="char-info-settings-switch">
                  <span>
                    <strong>调试日志</strong>
                    <small>在浏览器 Console 输出图片来源尝试、失败、超时、切换与成功记录。</small>
                  </span>
                  <input v-model="debugEnabledDraft" type="checkbox" @change="applySettings" />
                </label>
              </div>

              <section class="char-info-settings-diagnostics" aria-labelledby="char-info-diagnostics-label">
                <div class="char-info-settings-diagnostics-head">
                  <span>
                    <strong id="char-info-diagnostics-label">故障诊断</strong>
                    <small>检查最近一条包含 CharInfo 的 assistant 消息、角色档案和图片来源。</small>
                  </span>
                  <button type="button" :disabled="diagnosticRunning" @click="runDiagnostics">
                    {{ diagnosticRunning ? '检查中…' : '运行诊断' }}
                  </button>
                </div>

                <p v-if="diagnosticError" class="char-info-diagnostic-error">{{ diagnosticError }}</p>

                <div v-if="diagnosticReport" class="char-info-diagnostic-report">
                  <div class="char-info-diagnostic-report-title">
                    <strong>消息 #{{ diagnosticReport.messageId }}</strong>
                    <small>只读检查，不会修改聊天变量或世界书。</small>
                  </div>

                  <div class="char-info-diagnostic-list">
                    <article
                      v-for="check in diagnosticReport.checks"
                      :key="`${check.status}:${check.title}:${check.detail}`"
                      class="char-info-diagnostic-item"
                      :class="`is-${check.status}`"
                    >
                      <span class="char-info-diagnostic-status">{{ diagnosticStatusLabel(check.status) }}</span>
                      <div>
                        <strong>{{ check.title }}</strong>
                        <p>{{ check.detail }}</p>
                        <details v-if="check.location || check.excerpt" class="char-info-diagnostic-extra">
                          <summary>查看详情</summary>
                          <small v-if="check.location">{{ check.location }}</small>
                          <pre v-if="check.excerpt">{{ check.excerpt }}</pre>
                        </details>
                      </div>
                    </article>
                  </div>

                  <section
                    v-for="character in diagnosticReport.characters"
                    :key="character.name"
                    class="char-info-diagnostic-character"
                  >
                    <h3>{{ character.name }}</h3>
                    <div class="char-info-diagnostic-list">
                      <article
                        v-for="check in character.checks"
                        :key="`${check.status}:${check.title}:${check.detail}`"
                        class="char-info-diagnostic-item"
                        :class="`is-${check.status}`"
                      >
                        <span class="char-info-diagnostic-status">{{ diagnosticStatusLabel(check.status) }}</span>
                        <div>
                          <strong>{{ check.title }}</strong>
                          <p>{{ check.detail }}</p>
                        </div>
                      </article>
                    </div>

                    <details v-if="character.media.length" class="char-info-diagnostic-media">
                      <summary>图片来源实测 · {{ character.media.length }} 个</summary>
                      <div>
                        <p v-for="source in character.media" :key="source.url" :class="`is-${source.status}`">
                          <strong>{{ source.status === 'pass' ? '可读取' : '失败' }}</strong>
                          <code>{{ source.url }}</code>
                          <span>{{ source.detail }}</span>
                        </p>
                      </div>
                    </details>
                  </section>
                </div>
              </section>
            </section>
          </div>
        </div>

        <footer>
          <p class="char-info-settings-feedback" role="status">{{ settingsMessage }}</p>
          <div class="char-info-settings-footer-actions">
            <button type="button" @click="resetSettings">恢复默认</button>
            <button type="button" class="primary" @click="onCloseSettings">完成</button>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { IMGBED_SITES } from '../char_info_shared/imgbedSite';
import { vDialogFocus } from '../char_info_shared/dialogFocus';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type CSSProperties } from 'vue';
import { dump } from 'js-yaml';

import { managerThemeClass } from '../char_info_shared/managerTheme';
import ViewerApp from '../char_info_viewer/App.vue';
import type { ViewerSaveFeedback } from '../char_info_viewer/types';
import WorldbookCharacterLibrary from './WorldbookCharacterLibrary.vue';
import TroubleshootingWizard from './TroubleshootingWizard.vue';
import PortraitControls from './PortraitControls.vue';
import UpdateSettings from './UpdateSettings.vue';
import type { UpdateController } from './selfUpdate';
import { normalizeImageSourcePriorityEntries } from '../char_info_viewer/services/imageSourcePriority';
import { isolatedSurface } from './isolatedSurface';
import LibraryActivity from './LibraryActivity.vue';
import CharacterStatusPanel from './CharacterStatusPanel.vue';
import { summarizeActivity } from './characterStatus';
import { buildCurrentCharacterViewerData } from './currentCharacterLibrary';
import { runCharInfoDiagnostics, type CharInfoDiagnosticReport, type DiagnosticStatus } from './diagnostics';
import type { PortraitTarget } from './portraitData';
import { PORTRAIT_PHASE_LABELS } from './portraitJobs';
import { PortraitError } from './portraitProvider';
import { DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS } from './portraitPrompt';
import { listPortraitConnections, PortraitOptionsSchema } from './portraitSettings';
import { editableCollapseRules, type CollapseRule } from '../char_info_viewer/services/characterCollapse';
import { selectRecentMessageIds } from '../char_info_viewer/runtime/recentMessages';
import type { PortraitRuntime } from './portraitRuntime';
import {
  DEFAULT_IMAGE_SOURCE_PRIORITY,
  MAX_ACTIVE_FLOOR_LIMIT,
  MAX_COLLAPSE_LEVEL_GAP,
  MAX_MAX_CARDS_PER_MESSAGE,
  MIN_ACTIVE_FLOOR_LIMIT,
  MIN_COLLAPSE_LEVEL_GAP,
  MIN_MAX_CARDS_PER_MESSAGE,
  type CharInfoUiSettings,
} from './runtimeSettings';
import type { RuntimeViewState } from './types';

type LibraryFilter = 'all' | 'present' | 'away';

const props = defineProps<{
  state: RuntimeViewState;
  portraits: PortraitRuntime;
  updates: UpdateController;
  onCloseLibrary: () => void;
  onCloseLibraryViewer: () => void;
  onRefreshLibrary: () => void;
  onReadInnerThoughtInbox: () => void;
  onOpenLibraryList: () => void;
  onOpenLibraryCharacter: (name: string) => void;
  onOpenWorldbookLibrary: () => void;
  onCloseWorldbookLibrary: () => void;
  onOpenCurrentChatLibrary: () => void;
  onEditWorldbookCharacter: (worldbookName: string, entryUid?: number) => void;
  onEditCurrentChatCharacterProfile: (characterName: string) => void;
  onMoveLibraryButton: (position: { left: number; top: number }) => void;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onUpdateSettings: (settings: CharInfoUiSettings) => CharInfoUiSettings;
  onResetSettings: () => CharInfoUiSettings;
  saveFeedbackHandler: (cardKey: string, feedback: ViewerSaveFeedback) => void;
}>();

const feedHost = ref<HTMLElement | null>(null);
const searchText = ref('');
const activeFilter = ref<LibraryFilter>('all');
const innerThoughtInboxOpen = ref(false);
const activeWorldbookEditorTarget = ref('');
const worldbookLibrarySummary = ref({ filtered: 0, total: 0 });
const selectedCharacterName = ref('');
const failedAvatarUrls = ref(new Set<string>());
const dragPosition = ref<{ left: number; top: number } | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);
const viewerWindowRef = ref<HTMLElement | null>(null);
const viewerWindowPosition = ref<{ left: number; top: number } | null>(null);
const floorLimitDraft = ref(props.state.settings.activeFloorLimit);
const maxCardsPerMessageDraft = ref(props.state.settings.maxCardsPerMessage);
const dialogueModeDraft = ref(props.state.settings.dialogueMode);
const subtextModeDraft = ref(props.state.settings.subtextMode);
const thoughtEnabledDraft = ref(props.state.settings.thoughtEnabled);
const thoughtThemeDraft = ref(props.state.settings.thoughtTheme);
const effectsEnabledDraft = ref(props.state.settings.effectsEnabled);
const imgbedSiteDraft = ref(props.state.settings.imgbedSite);
const forceMobileLayoutDraft = ref(props.state.settings.forceMobileLayout);
const activityDisplayDraft = ref(props.state.settings.activityDisplay);
const normalCardStyleDraft = ref(props.state.settings.normalCardStyle);
const lightAppearance = computed(() => ['light', 'parchment'].includes(props.state.settings.themeMode));
const themeModeDraft = ref(props.state.settings.themeMode);
const fontSizeAdjustmentDraft = ref(props.state.settings.fontSizeAdjustment);
const debugEnabledDraft = ref(props.state.settings.debugEnabled);
const collapseModeEnabledDraft = ref(props.state.settings.collapseModeEnabled);
const alwaysExpandRulesDraft = ref(editableCollapseRules(props.state.settings.alwaysExpandRules));
const autoCollapseRulesDraft = ref(editableCollapseRules(props.state.settings.autoCollapseRules));
const collapseRuleFields = ['姓名', '种族', '性别', '身份', '职业', '等级', '生命层级', '性格', '喜爱', '外貌特质', '衣物装饰', '背景故事', '神位'];
const collapseRuleGroups = computed(() => [
  { label: '始终展开', rules: alwaysExpandRulesDraft.value },
  { label: '自动折叠', rules: autoCollapseRulesDraft.value },
]);
const levelGapCollapseEnabledDraft = ref(props.state.settings.levelGapCollapseEnabled);
const levelGapCollapseThresholdDraft = ref(props.state.settings.levelGapCollapseThreshold);
const imageSourcePriorityEnabledDraft = ref(props.state.settings.imageSourcePriorityEnabled);
const imageSourcePriorityDraft = ref([...props.state.settings.imageSourcePriority]);
const useBaiBaiDraft = ref(props.state.settings.portraitProvider === 'baibai');
const autoGeneratePortraitsDraft = ref(props.state.settings.autoGeneratePortraits);
const portraitRewriteInstructionsDraft = ref(props.state.settings.portraitRewriteInstructions);
const portraitOptionsDraft = ref({ ...props.state.settings.portraitOptions });
const autoUpdateEnabledDraft = ref(props.state.settings.autoUpdateEnabled);
const portraitConnections = ref<ReturnType<typeof listPortraitConnections>>([]);
const portraitPromptFields = [
  { key: 'common', label: '额外系统提示词', hint: '作为共用指令发送给生成标签的 API，可留空。', rows: 3 },
  { key: 'anima', label: 'Anima 生成指令', hint: '', rows: 6 },
  { key: 'nai', label: 'NovelAI 生成指令', hint: '', rows: 6 },
  { key: 'positive', label: '固定正面提示词', hint: '加入每次立绘请求。', rows: 3 },
  { key: 'negative', label: '固定负面提示词', hint: '用于 ComfyUI。NovelAI 的负面提示词在柏宝绘渠道中设置。', rows: 3 },
] as const;
const portraitHistory = computed(() => {
  void props.state.portraitJobs;
  void props.state.portraitRevision;
  return props.portraits.history();
});
const portraitImageHistory = computed(() => portraitHistory.value.filter(entry => entry.imageUrl));
const portraitRequestsByImage = computed(() => new Map(portraitImageHistory.value.map(entry => [entry.imageUrl, entry])));
const settingsMessage = ref('');
const settingsSections = [
  { id: 'library', label: '管理库' },
  { id: 'performance', label: '渲染与性能' },
  { id: 'appearance', label: '界面与外观' },
  { id: 'generation', label: '文生图' },
  { id: 'updates', label: '更新' },
  { id: 'diagnostics', label: '调试' },
] as const;
type SettingsSection = (typeof settingsSections)[number]['id'];
const activeSettingsSection = ref<SettingsSection>('library');
const activeSettingsLabel = computed(() => settingsSections.find(section => section.id === activeSettingsSection.value)?.label);
const settingsContent = ref<HTMLElement | null>(null);

function settingsPanelId(section: SettingsSection) {
  return `char-info-settings-panel-${section}`;
}

function selectSettingsSection(section: SettingsSection) {
  activeSettingsSection.value = section;
  if (section === 'generation') refreshPortraitConnections();
  settingsContent.value?.scrollTo({ top: 0 });
}

function refreshPortraitConnections() {
  portraitConnections.value = listPortraitConnections();
}

function addCollapseRule(rules: CollapseRule[]) {
  rules.push({ path: '种族', condition: 'equals', value: '' });
}

function removeCollapseRule(rules: CollapseRule[], index: number) {
  rules.splice(index, 1);
  applySettings();
}
const diagnosticRunning = ref(false);
const diagnosticError = ref('');
const diagnosticReport = ref<CharInfoDiagnosticReport | null>(null);
const characterLibraryOpen = computed(() => {
  const library = props.state.library;
  return Boolean(library && (library.listOpen || library.viewerOpen || library.worldbookOpen));
});
const unreadThoughtCount = computed(() => props.state.library?.innerThoughtInbox.filter(entry => entry.unread).length ?? 0);
const innerThoughtEntries = computed(() => {
  const library = props.state.library;
  if (!library) return [];
  const avatars = new Map(library.characters.map(({ name, avatarUrl }) => [name, avatarUrl]));
  return library.innerThoughtInbox.map(entry => ({ ...entry, avatarUrl: avatars.get(entry.name) }));
});
const activeImageSourcePriority = computed(() =>
  props.state.settings.imageSourcePriorityEnabled ? props.state.settings.imageSourcePriority : [],
);
const portraitControlsEnabled = computed(() => props.state.settings.portraitProvider !== 'none');
const portraitJobsByKey = computed(() => new Map(props.state.portraitJobs.map(job => [job.key, job])));
const storyPortraitViews = computed(() => {
  void props.state.portraitRevision;
  const variables = getVariables({ type: 'chat' });
  return new Map(props.state.messages.flatMap(message => message.cards.map(card => [
    card.key,
    props.portraits.storyView(card.portrait, variables),
  ] as const)));
});

function reportPortraitLoadError(target: PortraitTarget | undefined) {
  if (!target) return;
  props.portraits.reportImageFailure(target, new PortraitError(
    '读取图片',
    'VIEWER_IMAGE_FAILED',
    '角色卡无法读取已生成的立绘，请检查酒馆图片访问权限，或重新生成。',
  ));
}

function readPlayerLevel(messageId: number): number | null {
  try {
    const value = _.get(Mvu.getMvuData({ type: 'message', message_id: messageId }), 'stat_data.主角.等级');
    const level = Number(value);
    return Number.isFinite(level) ? level : null;
  } catch {
    return null;
  }
}

const activityCollapse = computed(() => {
  const { settings, library } = props.state;
  return {
    enabled: settings.collapseModeEnabled,
    alwaysExpandRules: settings.alwaysExpandRules,
    autoCollapseRules: settings.autoCollapseRules,
    levelGapEnabled: settings.levelGapCollapseEnabled,
    levelGap: settings.levelGapCollapseThreshold,
    playerLevel: library && settings.levelGapCollapseEnabled ? readPlayerLevel(library.messageId) : null,
  };
});

function readActivity(name: string): void {
  const library = props.state.library;
  if (!library) return;
  const thought = library.innerThoughtInbox.find(entry => entry.name === name);
  if (thought) thought.unread = false;
  library.unreadCharacterNames = library.unreadCharacterNames.filter(n => n !== name);
}

const filterOptions: Array<{ value: LibraryFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'present', label: '在场' },
  { value: 'away', label: '不在场' },
];

const FLOATING_BUTTON_SIZE = 58;
const FLOATING_BUTTON_MARGIN = 8;
const floatingButtonDrag = {
  pointerId: -1,
  startX: 0,
  startY: 0,
  originLeft: 0,
  originTop: 0,
  moved: false,
  suppressClick: false,
};
const viewerWindowDrag = {
  pointerId: -1,
  startX: 0,
  startY: 0,
  originLeft: 0,
  originTop: 0,
};

function onAvatarError(url: string): void {
  failedAvatarUrls.value = new Set([...failedAvatarUrls.value, url]);
}

const popupActivity = computed(() => props.state.settings.activityDisplay === 'popup');
const activityOpen = ref(false);
const showActivity = computed(() => popupActivity.value && activityOpen.value &&
  !props.state.library?.worldbookOpen && !props.state.library?.viewerOpen);

function openActivityPage(): void {
  props.onCloseLibraryViewer();
  activityOpen.value = true;
  props.onOpenCurrentChatLibrary();
}

function openRosterPage(): void {
  activityOpen.value = false;
  props.onOpenCurrentChatLibrary();
}

function openActivityCharacter(name: string): void {
  activityOpen.value = false;
  searchText.value = '';
  activeFilter.value = 'all';
  openCharacter(name);
}

function openCharacter(name: string): void {
  selectedCharacterName.value = name;
  props.onOpenLibraryCharacter(name);
}

const libraryEntry = ref<HTMLButtonElement | null>(null);
function dismissLibraryLayer() {
  if (innerThoughtInboxOpen.value) innerThoughtInboxOpen.value = false;
  else closeCharacterLibrary();
}

function closeCharacterLibrary(): void {
  props.onCloseLibrary();
  void nextTick(() => libraryEntry.value?.focus({ preventScroll: true }));
}

function openProfileEditorFromWizard(characterName: string): void {
  props.onCloseSettings();
  props.onEditCurrentChatCharacterProfile(characterName);
}

function editCharacterProfileFromHeader(): void {
  if (props.state.library?.worldbookOpen) {
    props.onEditWorldbookCharacter(activeWorldbookEditorTarget.value);
    return;
  }

  const characterName = props.state.library?.viewerOpen ? selectedCharacter.value?.name ?? '' : '';
  props.onEditCurrentChatCharacterProfile(characterName);
}

function focusLibrarySearch(): void {
  void nextTick(() => searchInputRef.value?.focus());
}

function closeViewerWindow(): void {
  props.onCloseLibraryViewer();
}

function showLibraryListFromViewer(): void {
  closeViewerWindow();
  props.onOpenLibraryList();
}

function getHostViewport(): { width: number; height: number } {
  const hostWindow = window.parent;
  const visualViewport = hostWindow.visualViewport;
  return {
    width: visualViewport?.width || hostWindow.innerWidth || hostWindow.document.documentElement.clientWidth,
    height: visualViewport?.height || hostWindow.innerHeight || hostWindow.document.documentElement.clientHeight,
  };
}

function clampFloatingButtonPosition(position: { left: number; top: number }): { left: number; top: number } {
  const viewport = getHostViewport();
  return {
    left: Math.min(
      Math.max(FLOATING_BUTTON_MARGIN, position.left),
      Math.max(FLOATING_BUTTON_MARGIN, viewport.width - FLOATING_BUTTON_SIZE - FLOATING_BUTTON_MARGIN),
    ),
    top: Math.min(
      Math.max(FLOATING_BUTTON_MARGIN, position.top),
      Math.max(FLOATING_BUTTON_MARGIN, viewport.height - FLOATING_BUTTON_SIZE - FLOATING_BUTTON_MARGIN),
    ),
  };
}

const floatingButtonStyle = computed<CSSProperties>(() => {
  const position = dragPosition.value ?? props.state.library?.floatingButtonPosition;
  return position ? { left: `${position.left}px`, top: `${position.top}px`, right: 'auto' } : {};
});

const floatingButtonAriaLabel = computed(() => {
  const changes = props.state.library?.unreadCharacterNames.length ?? 0;
  return [popupActivity.value ? '打开角色资料库 · 角色动态' : '打开角色资料库', changes && `${changes} 名角色的好感度有更新`, unreadThoughtCount.value && `${unreadThoughtCount.value} 条新心声`].filter(Boolean).join('，');
});

function openLibraryFromFloatingButton(): void {
  if (floatingButtonDrag.suppressClick) {
    floatingButtonDrag.suppressClick = false;
    return;
  }

  searchText.value = '';
  activeFilter.value = 'all';
  activityOpen.value = popupActivity.value;
  props.onOpenLibraryList();
}

function beginFloatingButtonDrag(event: PointerEvent): void {
  if (event.button !== 0) return;
  const button = event.currentTarget as HTMLButtonElement;
  const rect = button.getBoundingClientRect();
  floatingButtonDrag.pointerId = event.pointerId;
  floatingButtonDrag.startX = event.clientX;
  floatingButtonDrag.startY = event.clientY;
  floatingButtonDrag.originLeft = rect.left;
  floatingButtonDrag.originTop = rect.top;
  floatingButtonDrag.moved = false;
  dragPosition.value = { left: rect.left, top: rect.top };
  button.setPointerCapture(event.pointerId);
}

function moveFloatingButton(event: PointerEvent): void {
  if (floatingButtonDrag.pointerId !== event.pointerId) return;
  const deltaX = event.clientX - floatingButtonDrag.startX;
  const deltaY = event.clientY - floatingButtonDrag.startY;
  if (Math.hypot(deltaX, deltaY) > 4) floatingButtonDrag.moved = true;
  dragPosition.value = clampFloatingButtonPosition({
    left: floatingButtonDrag.originLeft + deltaX,
    top: floatingButtonDrag.originTop + deltaY,
  });
  if (floatingButtonDrag.moved) event.preventDefault();
}

function finishFloatingButtonDrag(event: PointerEvent, save: boolean): void {
  if (floatingButtonDrag.pointerId !== event.pointerId) return;
  const button = event.currentTarget as HTMLButtonElement;
  if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
  floatingButtonDrag.pointerId = -1;
  if (save && floatingButtonDrag.moved && dragPosition.value) {
    props.onMoveLibraryButton(dragPosition.value);
    floatingButtonDrag.suppressClick = true;
  }
  dragPosition.value = null;
}

function endFloatingButtonDrag(event: PointerEvent): void {
  finishFloatingButtonDrag(event, true);
}

function cancelFloatingButtonDrag(event: PointerEvent): void {
  finishFloatingButtonDrag(event, false);
}

function keepFloatingButtonInViewport(): void {
  const position = props.state.library?.floatingButtonPosition;
  if (!position) return;
  const clamped = clampFloatingButtonPosition(position);
  if (clamped.left !== position.left || clamped.top !== position.top) props.onMoveLibraryButton(clamped);
}

function clampViewerWindowPosition(position: { left: number; top: number }): { left: number; top: number } {
  const viewport = getHostViewport();
  const windowElement = viewerWindowRef.value;
  const width = windowElement?.offsetWidth ?? Math.min(1100, viewport.width - 24);
  const height = windowElement?.offsetHeight ?? Math.min(820, viewport.height - 24);
  const margin = 6;
  return {
    left: Math.min(Math.max(margin, position.left), Math.max(margin, viewport.width - width - margin)),
    top: Math.min(Math.max(margin, position.top), Math.max(margin, viewport.height - height - margin)),
  };
}

const viewerWindowStyle = computed<CSSProperties>(() => {
  const position = viewerWindowPosition.value;
  return position ? { left: `${position.left}px`, top: `${position.top}px`, transform: 'none' } : {};
});

function beginViewerWindowDrag(event: PointerEvent): void {
  if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
  const header = event.currentTarget as HTMLElement;
  const windowElement = viewerWindowRef.value;
  if (!windowElement) return;
  const rect = windowElement.getBoundingClientRect();
  viewerWindowDrag.pointerId = event.pointerId;
  viewerWindowDrag.startX = event.clientX;
  viewerWindowDrag.startY = event.clientY;
  viewerWindowDrag.originLeft = rect.left;
  viewerWindowDrag.originTop = rect.top;
  viewerWindowPosition.value = { left: rect.left, top: rect.top };
  header.setPointerCapture(event.pointerId);
}

function moveViewerWindow(event: PointerEvent): void {
  if (viewerWindowDrag.pointerId !== event.pointerId) return;
  viewerWindowPosition.value = clampViewerWindowPosition({
    left: viewerWindowDrag.originLeft + event.clientX - viewerWindowDrag.startX,
    top: viewerWindowDrag.originTop + event.clientY - viewerWindowDrag.startY,
  });
  event.preventDefault();
}

function finishViewerWindowDrag(event: PointerEvent): void {
  if (viewerWindowDrag.pointerId !== event.pointerId) return;
  const header = event.currentTarget as HTMLElement;
  if (header.hasPointerCapture(event.pointerId)) header.releasePointerCapture(event.pointerId);
  viewerWindowDrag.pointerId = -1;
}

function endViewerWindowDrag(event: PointerEvent): void {
  finishViewerWindowDrag(event);
}

function cancelViewerWindowDrag(event: PointerEvent): void {
  finishViewerWindowDrag(event);
}

function keepViewerWindowInViewport(): void {
  if (!viewerWindowPosition.value) return;
  viewerWindowPosition.value = clampViewerWindowPosition(viewerWindowPosition.value);
}

function keepFloatingUiInViewport(): void {
  keepFloatingButtonInViewport();
  keepViewerWindowInViewport();
}

function replaceSettingsDraft(settings: CharInfoUiSettings): void {
  floorLimitDraft.value = settings.activeFloorLimit;
  maxCardsPerMessageDraft.value = settings.maxCardsPerMessage;
  dialogueModeDraft.value = settings.dialogueMode;
  subtextModeDraft.value = settings.subtextMode;
  thoughtEnabledDraft.value = settings.thoughtEnabled;
  thoughtThemeDraft.value = settings.thoughtTheme;
  effectsEnabledDraft.value = settings.effectsEnabled;
  imgbedSiteDraft.value = settings.imgbedSite;
  forceMobileLayoutDraft.value = settings.forceMobileLayout;
  activityDisplayDraft.value = settings.activityDisplay;
  normalCardStyleDraft.value = settings.normalCardStyle;
  themeModeDraft.value = settings.themeMode;
  fontSizeAdjustmentDraft.value = settings.fontSizeAdjustment;
  debugEnabledDraft.value = settings.debugEnabled;
  collapseModeEnabledDraft.value = settings.collapseModeEnabled;
  alwaysExpandRulesDraft.value = editableCollapseRules(settings.alwaysExpandRules);
  autoCollapseRulesDraft.value = editableCollapseRules(settings.autoCollapseRules);
  levelGapCollapseEnabledDraft.value = settings.levelGapCollapseEnabled;
  levelGapCollapseThresholdDraft.value = settings.levelGapCollapseThreshold;
  imageSourcePriorityEnabledDraft.value = settings.imageSourcePriorityEnabled;
  imageSourcePriorityDraft.value = [...settings.imageSourcePriority];
  useBaiBaiDraft.value = settings.portraitProvider === 'baibai';
  autoGeneratePortraitsDraft.value = settings.autoGeneratePortraits;
  portraitRewriteInstructionsDraft.value = settings.portraitRewriteInstructions;
  portraitOptionsDraft.value = { ...settings.portraitOptions };
  autoUpdateEnabledDraft.value = settings.autoUpdateEnabled;
}

function restorePortraitRewriteInstructions() {
  portraitRewriteInstructionsDraft.value = DEFAULT_PORTRAIT_REWRITE_INSTRUCTIONS;
  const { independentApi, profileId, apiSource, apiUrl, apiKey, apiModel } = portraitOptionsDraft.value;
  portraitOptionsDraft.value = PortraitOptionsSchema.parse({ independentApi, profileId, apiSource, apiUrl, apiKey, apiModel });
  applySettings();
}

function applySettings(): void {
  const priorityNormalization = normalizeImageSourcePriorityEntries(imageSourcePriorityDraft.value);
  const settings = props.onUpdateSettings({
    activeFloorLimit: Number(floorLimitDraft.value),
    maxCardsPerMessage: Number(maxCardsPerMessageDraft.value),
    unlimitedCardsPerMessage: Number(maxCardsPerMessageDraft.value) === 0,
    dialogueMode: dialogueModeDraft.value,
    subtextMode: subtextModeDraft.value,
    thoughtEnabled: thoughtEnabledDraft.value,
    thoughtTheme: thoughtThemeDraft.value,
    effectsEnabled: effectsEnabledDraft.value,
    imgbedSite: imgbedSiteDraft.value,
    forceMobileLayout: forceMobileLayoutDraft.value,
    activityDisplay: activityDisplayDraft.value,
    normalCardStyle: normalCardStyleDraft.value,
    themeMode: themeModeDraft.value,
    fontSizeAdjustment: Number(fontSizeAdjustmentDraft.value),
    debugEnabled: debugEnabledDraft.value,
    collapseModeEnabled: collapseModeEnabledDraft.value,
    alwaysExpandRules: alwaysExpandRulesDraft.value,
    autoCollapseRules: autoCollapseRulesDraft.value,
    levelGapCollapseEnabled: levelGapCollapseEnabledDraft.value,
    levelGapCollapseThreshold: Number(levelGapCollapseThresholdDraft.value),
    imageSourcePriorityEnabled: imageSourcePriorityEnabledDraft.value,
    imageSourcePriority: priorityNormalization.priorities,
    portraitProvider: useBaiBaiDraft.value ? 'baibai' : 'none',
    autoGeneratePortraits: autoGeneratePortraitsDraft.value,
    portraitRewriteInstructions: portraitRewriteInstructionsDraft.value,
    portraitOptions: portraitOptionsDraft.value,
    autoUpdateEnabled: autoUpdateEnabledDraft.value,
  });
  replaceSettingsDraft(settings);
  settingsMessage.value = priorityNormalization.rejectedCount
    ? `设置已保存；已忽略 ${priorityNormalization.rejectedCount} 条无效图片源规则。`
    : '设置已保存并立即应用。';
}

function toggleImageSourcePriority(): void {
  if (imageSourcePriorityEnabledDraft.value && imageSourcePriorityDraft.value.length === 0) {
    imageSourcePriorityDraft.value = [...DEFAULT_IMAGE_SOURCE_PRIORITY];
  }
  applySettings();
}

function addImageSourcePriority(): void {
  imageSourcePriorityDraft.value.push('');
  settingsMessage.value = '请填写图片网站域名，离开输入框后会自动保存。';
}

function useRecommendedImageSourcePriority(): void {
  imageSourcePriorityDraft.value = [...DEFAULT_IMAGE_SOURCE_PRIORITY];
  applySettings();
}

function moveImageSourcePriority(index: number, offset: -1 | 1): void {
  const targetIndex = index + offset;
  if (targetIndex < 0 || targetIndex >= imageSourcePriorityDraft.value.length) return;
  const priorities = [...imageSourcePriorityDraft.value];
  [priorities[index], priorities[targetIndex]] = [priorities[targetIndex], priorities[index]];
  imageSourcePriorityDraft.value = priorities;
  applySettings();
}

function removeImageSourcePriority(index: number): void {
  imageSourcePriorityDraft.value.splice(index, 1);
  applySettings();
}

function resetSettings(): void {
  replaceSettingsDraft(props.onResetSettings());
  settingsMessage.value = '已恢复默认设置。';
}

function diagnosticStatusLabel(status: DiagnosticStatus): string {
  if (status === 'pass') return '正常';
  if (status === 'warn') return '注意';
  if (status === 'fail') return '异常';
  return '信息';
}

async function runDiagnostics(): Promise<void> {
  if (diagnosticRunning.value) return;
  diagnosticRunning.value = true;
  diagnosticError.value = '';
  diagnosticReport.value = null;

  try {
    const loadedMessageIds = Array.from(window.parent.document.querySelectorAll<HTMLElement>('#chat > .mes'))
      .map(element => Number(element.getAttribute('mesid')))
      .filter(Number.isInteger)
      .sort((left, right) => left - right);
    const activeMessageIds = new Set(selectRecentMessageIds(loadedMessageIds, props.state.settings.activeFloorLimit));

    let candidate: { messageId: number; message: ChatMessage; swipeId: number } | null = null;
    for (const messageId of [...loadedMessageIds].reverse()) {
      const message = getChatMessages(messageId)[0];
      if (!message || message.role !== 'assistant' || message.is_hidden || typeof message.message !== 'string') continue;
      if (!/<char_info\b|<\/char_info\s*>/i.test(message.message)) continue;
      const swipeMessage = getChatMessages(messageId, { include_swipes: true })[0];
      const swipeId = swipeMessage && 'swipe_id' in swipeMessage ? swipeMessage.swipe_id : 0;
      candidate = { messageId, message, swipeId };
      break;
    }

    if (!candidate) {
      diagnosticError.value = '当前已加载聊天中没有找到包含 <char_info> 的 assistant 消息。';
      return;
    }

    const rawVariables = getVariables({ type: 'chat' });
    const chatVariables =
      rawVariables && typeof rawVariables === 'object' && !Array.isArray(rawVariables)
        ? (rawVariables as Record<string, unknown>)
        : {};

    diagnosticReport.value = await runCharInfoDiagnostics({
      messageId: candidate.messageId,
      swipeId: candidate.swipeId,
      text: candidate.message.message,
      maxCards: props.state.settings.unlimitedCardsPerMessage
        ? Number.MAX_SAFE_INTEGER
        : props.state.settings.maxCardsPerMessage,
      active: activeMessageIds.has(candidate.messageId),
      mounted: props.state.messages.some(message => message.messageId === candidate!.messageId),
      chatVariables,
      generatedPortraits: new Map(Array.from(storyPortraitViews.value, ([key, portrait]) => [key, portrait?.url ?? ''])),
      mountDiagnostics: props.state.mountDiagnostics,
    });
  } catch (error) {
    diagnosticError.value = `诊断失败：${error instanceof Error ? error.message : String(error)}`;
  } finally {
    diagnosticRunning.value = false;
  }
}

const filteredCharacters = computed(() => {
  const library = props.state.library;
  if (!library) return [];

  const query = searchText.value.toLocaleLowerCase('zh-Hans-CN');
  const unread = new Set(library.innerThoughtInbox.filter(entry => entry.unread).map(entry => entry.name));
  return library.characters.filter(character => {
    if (activeFilter.value === 'present' && !character.inScene) return false;
    if (activeFilter.value === 'away' && character.inScene) return false;
    if (!query) return true;
    return [character.name, character.race, character.identity].some(value =>
      value.toLocaleLowerCase('zh-Hans-CN').includes(query),
    );
  }).map(character => ({
    ...character,
    events: summarizeActivity(character).items,
    notice: unread.has(character.name) ? '未读心里话' : '本楼暂无变化',
  }));
});

const activeFilterLabel = computed(
  () => filterOptions.find(option => option.value === activeFilter.value)?.label ?? '全部',
);
const libraryCharacterCount = computed(() => props.state.library?.characters.length ?? 0);

const selectedCharacter = computed(() => {
  const library = props.state.library;
  if (!library) return null;
  return (
    filteredCharacters.value.find(character => character.name === selectedCharacterName.value) ??
    filteredCharacters.value[0] ??
    null
  );
});

const selectedPortrait = computed(() => {
  void props.state.portraitRevision;
  return props.portraits.libraryView(selectedCharacter.value ?? undefined, getVariables({ type: 'chat' }));
});

const selectedCharacterYaml = computed(() => {
  if (!selectedCharacter.value) return '';
  return dump(buildCurrentCharacterViewerData(selectedCharacter.value), {
    noRefs: true,
    lineWidth: 120,
    sortKeys: false,
  });
});

watch(
  () => props.state.library?.characters,
  characters => {
    if (!characters?.some(character => character.name === selectedCharacterName.value)) {
      selectedCharacterName.value = characters?.[0]?.name ?? '';
    }
  },
  { immediate: true },
);

watch(
  () => props.state.library,
  library => {
    searchText.value = '';
    activeFilter.value = 'all';
    selectedCharacterName.value = library?.characters[0]?.name ?? '';
  },
);

watch(
  () => Boolean(props.state.library?.listOpen && !props.state.library.viewerOpen && !props.state.library.worldbookOpen),
  listOpen => {
    if (!listOpen) innerThoughtInboxOpen.value = false;
  },
);

watch([innerThoughtInboxOpen, unreadThoughtCount], ([open, unread]) => {
  if (open && unread) props.onReadInnerThoughtInbox();
});

watch(
  () => props.state.settingsView,
  settingsView => {
    if (!settingsView) return;
    activeSettingsSection.value = 'library';
    replaceSettingsDraft(props.state.settings);
    settingsMessage.value = '';
  },
);

onMounted(() => {
  const hostWindow = window.parent;
  hostWindow.addEventListener('resize', keepFloatingUiInViewport);
  hostWindow.visualViewport?.addEventListener('resize', keepFloatingUiInViewport);
  keepFloatingUiInViewport();
});

onBeforeUnmount(() => {
  const hostWindow = window.parent;
  hostWindow.removeEventListener('resize', keepFloatingUiInViewport);
  hostWindow.visualViewport?.removeEventListener('resize', keepFloatingUiInViewport);
});
</script>

<style src="../char_info_shared/managerTheme.css"></style>
<style>

.ci-feed-host { display: contents; }
.mes_block:has(#curEditTextarea) > .ci-feed-host { display: none; }

.char-info-runtime-root {
  display: contents;
}

.char-info-runtime-host {
  width: 100%;
  max-width: 100%;
}

.char-info-runtime-message {
  width: 100%;
  max-width: 100%;
}

.char-info-library-host,
.char-info-settings-host {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  width: 100dvw;
  height: 100dvh;
  max-width: 100dvw;
  max-height: 100dvh;
  overflow: hidden;
}

.char-info-library-host {
  z-index: 2147482900;
  overflow: hidden;
  pointer-events: none;
}

.char-info-settings-host {
  z-index: 2147483000;
}

.char-info-settings-backdrop {
  display: grid;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 18px;
  overflow: auto;
  place-items: safe center;
  background: var(--ci-overlay);
  color: var(--ci-text);
  font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
  backdrop-filter: blur(8px);
}

.char-info-settings-dialog {
  display: flex;
  height: min(720px, calc(100dvh - 36px));
  flex-direction: column;
  width: min(100%, 960px);
  box-sizing: border-box;
  overflow: hidden;
  border: 1px solid var(--ci-border-strong);
  border-radius: 18px;
  background: radial-gradient(circle at 0% 0%, rgb(var(--ci-primary-rgb) / 12%), transparent 42%), var(--ci-bg);
  box-shadow: 0 20px 70px var(--ci-shadow);
  font-size: 14px;
  line-height: 1.5;
}

.char-info-settings-dialog header,
.char-info-settings-dialog footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
}

.char-info-settings-dialog header {
  border-bottom: 1px solid var(--ci-border);
}

.char-info-settings-dialog header span {
  color: var(--ci-primary);
  font-size: 0.65rem;
  letter-spacing: 0.16em;
}

.char-info-settings-dialog h2 {
  margin: 3px 0 0;
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: 1.35rem;
}

.char-info-settings-dialog button {
  min-height: 38px;
  flex-shrink: 0;
  white-space: nowrap;
  padding: 7px 14px;
  font: inherit;
  font-size: 0.92rem;
  border: 1px solid var(--ci-border);
  border-radius: 999px;
  background: var(--ci-surface-soft);
  color: inherit;
  cursor: pointer;
}

.char-info-settings-dialog header > button {
  min-width: 38px;
  padding: 0;
  font-size: 1.25rem;
}

.char-info-settings-dialog button.primary {
  border-color: var(--ci-primary);
  background: var(--ci-primary);
  color: var(--ci-on-primary);
}

.char-info-settings-dialog button.char-info-settings-danger-active {
  border-color: var(--ci-danger);
  background: var(--ci-danger-soft);
  color: var(--ci-danger);
}

.char-info-settings-body {
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: 184px minmax(0, 1fr);
  min-height: 0;
}

.char-info-settings-nav {
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  padding: 20px 12px;
  border-inline-end: 1px solid var(--ci-border);
  background: var(--ci-surface);
}

.char-info-settings-nav-heading {
  margin: 12px 12px 2px;
  color: var(--ci-text-muted);
  font-size: 0.76rem;
}

.char-info-settings-subheading,
.char-info-settings-callout {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
}

.char-info-settings-rows > .char-info-settings-subheading,
.char-info-settings-callout {
  padding: 12px 14px;
}

.char-info-settings-callout {
  border: 1px solid var(--ci-border);
  border-radius: 12px;
  background: var(--ci-surface);
}

.char-info-settings-callout span {
  display: grid;
  gap: 4px;
}

.char-info-settings-link {
  color: var(--ci-primary);
  text-underline-offset: 4px;
}

.char-info-rule-group {
  display: grid;
  gap: 8px;
}

.char-info-rule-group > p {
  margin: 0;
  color: var(--ci-text-muted);
}

.char-info-rule-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.6fr) auto;
  gap: 8px;
}

.char-info-settings-fields .char-info-rule-row select,
.char-info-rule-row input {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.char-info-rule-row input {
  padding: 7px 9px;
  border: 1px solid var(--ci-border);
  border-radius: 9px;
  background: var(--ci-input);
  color: var(--ci-text);
}

.char-info-settings-image-history {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 12px;
  margin: 0 14px 12px;
}

.char-info-settings-image-history a {
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  color: var(--ci-text);
  overflow-wrap: anywhere;
}

.char-info-settings-image-history img {
  width: 100%;
  aspect-ratio: 2 / 3;
  border-radius: 8px;
  object-fit: cover;
}

.char-info-settings-dialog .char-info-settings-nav button {
  min-height: 40px;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--ci-text-muted);
  font-weight: 600;
  text-align: start;
}

.char-info-settings-dialog .char-info-settings-nav button:hover {
  background: rgb(var(--ci-primary-rgb) / 8%);
  color: var(--ci-text);
}

.char-info-settings-dialog .char-info-settings-nav button[aria-current] {
  border-color: var(--ci-border);
  box-shadow: inset 3px 0 var(--ci-primary);
  background: rgb(var(--ci-primary-rgb) / 12%);
  color: var(--ci-text);
}

.char-info-settings-dialog .char-info-settings-nav-debug {
  margin-block-start: 12px;
}

.char-info-settings-nav button:focus-visible {
  outline: 2px solid var(--ci-primary);
  outline-offset: 2px;
}

.char-info-settings-fields {
  min-width: 0;
  min-height: 0;
  padding: 22px 26px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}

.char-info-settings-fields > h3 {
  margin: 0 0 16px;
  color: var(--ci-text);
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: 1.18rem;
}

.char-info-settings-panel {
  display: grid;
  gap: 14px;
  min-width: 0;
}

.char-info-settings-rows {
  overflow: hidden;
  border: 1px solid var(--ci-border);
  border-radius: 12px;
  background: var(--ci-surface);
}

.char-info-settings-fields .char-info-settings-rows > label {
  border: 0;
  border-radius: 0;
  background: transparent;
}

.char-info-settings-fields .char-info-settings-rows > label + label {
  border-top: 1px solid var(--ci-border);
}

.char-info-settings-fields label {
  display: flex;
  min-width: 0;
  box-sizing: border-box;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 66px;
  padding: 12px 14px;
  border: 1px solid var(--ci-border);
  border-radius: 12px;
  background: var(--ci-surface);
}

.char-info-settings-fields label > span {
  display: grid;
  min-width: 0;
  flex: 1 1 auto;
  gap: 4px;
}

.char-info-settings-fields small {
  color: var(--ci-text-muted);
  font-size: 0.85rem;
  line-height: 1.5;
}

.char-info-settings-fields input[type='number'],
.char-info-settings-fields select {
  min-height: 40px;
  padding: 7px 9px;
  border: 1px solid var(--ci-border);
  border-radius: 9px;
  background: var(--ci-input);
  color: var(--ci-text);
}

.char-info-settings-fields input[type='number'] {
  width: 76px;
  text-align: center;
}

.char-info-settings-fields select {
  width: 112px;
}

.char-info-settings-fields .char-info-portrait-api-source select {
  width: 220px;
  max-width: 100%;
  min-width: 0;
}

.char-info-portrait-api-fields {
  display: grid;
  gap: 16px;
  padding: 14px;
  border-top: 1px solid var(--ci-border);
}

.char-info-collapse-settings-editor code {
  color: var(--ci-primary);
  font-family: ui-monospace, 'Cascadia Code', 'SFMono-Regular', Consolas, monospace;
  font-size: 0.92em;
}

.char-info-settings-fields .char-info-collapse-rule-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-content: stretch;
  align-items: stretch;
  gap: 8px;
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.char-info-collapse-rule-field :is(textarea, input) {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid var(--ci-border);
  border-radius: 9px;
  background: var(--ci-input);
  color: var(--ci-text);
  font: inherit;
  line-height: 1.45;
}

.char-info-collapse-rule-field textarea {
  height: 160px;
  min-height: 160px;
  resize: none;
}

.char-info-collapse-rule-field :is(textarea, input):focus {
  border-color: var(--ci-primary);
  outline: none;
}

.char-info-settings-fields .char-info-collapse-level-rule,
.char-info-settings-fields .char-info-collapse-level-gap {
  min-height: 58px;
  padding: 10px 12px;
}

.char-info-settings-advanced {
  display: grid;
  min-width: 0;
  border: 1px solid var(--ci-border);
  border-radius: 12px;
}
.char-info-settings-advanced > summary {
  padding: 13px 14px;
  font-size: .8rem;
  font-weight: 650;
  cursor: pointer;
}

.char-info-settings-advanced > label,
.char-info-settings-advanced > button,
.char-info-settings-job-list,
.char-info-settings-advanced > p {
  margin: 0 14px 12px;
}
.char-info-settings-diagnostics {
  display: grid;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--ci-border);
  border-radius: 12px;
  background: var(--ci-surface);
}

.char-info-settings-diagnostics-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.char-info-settings-diagnostics-head > span {
  display: grid;
  gap: 4px;
}

.char-info-settings-diagnostics-head button:disabled {
  cursor: wait;
  opacity: 0.58;
}

.char-info-diagnostic-error {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--ci-danger) 52%, var(--ci-border));
  border-radius: 9px;
  background: color-mix(in srgb, var(--ci-danger) 10%, transparent);
  color: var(--ci-danger);
  font-size: 0.76rem;
  line-height: 1.5;
}

.char-info-diagnostic-report {
  display: grid;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--ci-border);
}

.char-info-diagnostic-report-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.char-info-diagnostic-list {
  display: grid;
  gap: 7px;
}

.char-info-diagnostic-item {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  gap: 10px;
  padding: 9px 10px;
  border: 1px solid var(--ci-border);
  border-radius: 9px;
  background: color-mix(in srgb, var(--ci-surface-raised) 72%, transparent);
}

.char-info-diagnostic-item > div {
  min-width: 0;
}

.char-info-portrait-request-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.char-info-diagnostic-item strong {
  font-size: 0.78rem;
}
.char-info-diagnostic-extra { margin-top: 7px; }
.char-info-diagnostic-extra summary { cursor: pointer; font-size: .72rem; color: var(--ci-primary); }
.char-info-diagnostic-extra pre { white-space: pre-wrap; overflow-wrap: anywhere; background: var(--ci-input); border-radius: 7px; padding: 8px; font-size: .7rem; }
.char-info-diagnostic-extra small { display: block; margin-top: 5px; }

.char-info-diagnostic-item p {
  margin: 3px 0 0;
  color: var(--ci-text-muted);
  font-size: 0.72rem;
  line-height: 1.45;
}

.char-info-diagnostic-status {
  align-self: start;
  padding: 3px 6px;
  border-radius: 999px;
  text-align: center;
  font-size: 0.66rem;
  font-weight: 750;
}

.char-info-diagnostic-item.is-pass .char-info-diagnostic-status {
  background: color-mix(in srgb, var(--ci-success) 16%, transparent);
  color: var(--ci-success);
}

.char-info-diagnostic-item.is-warn .char-info-diagnostic-status {
  background: color-mix(in srgb, var(--ci-warning) 16%, transparent);
  color: var(--ci-warning);
}

.char-info-diagnostic-item.is-fail .char-info-diagnostic-status {
  background: color-mix(in srgb, var(--ci-danger) 16%, transparent);
  color: var(--ci-danger);
}

.char-info-diagnostic-item.is-info .char-info-diagnostic-status {
  background: rgb(var(--ci-primary-rgb) / 14%);
  color: var(--ci-primary);
}

.char-info-diagnostic-character {
  display: grid;
  gap: 8px;
  padding-top: 2px;
}

.char-info-diagnostic-character h3 {
  margin: 0;
  color: var(--ci-primary);
  font-size: 0.86rem;
}

.char-info-diagnostic-media {
  border: 1px solid var(--ci-border);
  border-radius: 9px;
  background: var(--ci-input);
}

.char-info-diagnostic-media summary {
  padding: 9px 10px;
  cursor: pointer;
  font-size: 0.74rem;
  font-weight: 700;
}

.char-info-diagnostic-media > div {
  display: grid;
  gap: 1px;
  padding: 0 10px 9px;
}

.char-info-diagnostic-media p {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 7px 0;
  border-top: 1px solid var(--ci-border);
  font-size: 0.7rem;
  line-height: 1.4;
}

.char-info-diagnostic-media p > strong {
  color: var(--ci-success);
}

.char-info-diagnostic-media p.is-fail > strong {
  color: var(--ci-danger);
}

.char-info-diagnostic-media code {
  overflow-wrap: anywhere;
  color: var(--ci-text-secondary);
  font-size: 0.68rem;
}

.char-info-diagnostic-media span {
  color: var(--ci-text-muted);
}

.char-info-settings-priority {
  display: grid;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--ci-border);
  border-radius: 12px;
  background: var(--ci-surface);
}

.char-info-settings-fields .char-info-settings-priority-switch {
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.char-info-settings-fields .char-info-settings-priority-toggle-wrap {
  display: flex;
  min-width: max-content;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
}

.char-info-settings-priority-toggle-wrap small {
  flex: 0 0 auto;
  white-space: nowrap;
}

.char-info-settings-switch input.char-info-settings-priority-toggle {
  position: relative;
  width: 46px;
  height: 26px;
  flex: 0 0 auto;
  appearance: none;
  border: 1px solid var(--ci-border);
  border-radius: 999px;
  background: var(--ci-toggle-off);
  cursor: pointer;
  transition:
    background 140ms ease,
    border-color 140ms ease;
}

.char-info-settings-switch input.char-info-settings-priority-toggle::after {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: white;
  content: '';
  transition:
    transform 140ms ease,
    background 140ms ease;
}

.char-info-settings-switch input.char-info-settings-priority-toggle:checked {
  border-color: var(--ci-primary);
  background: var(--ci-toggle-on);
}

.char-info-settings-switch input.char-info-settings-priority-toggle:checked::after {
  background: white;
  transform: translateX(20px);
}

.char-info-settings-priority-editor {
  display: grid;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--ci-border);
}

.char-info-settings-priority-editor > p {
  margin: 0;
  color: var(--ci-text-secondary);
  font-size: 0.76rem;
  line-height: 1.5;
}

.char-info-settings-priority-list {
  display: grid;
  gap: 8px;
}

.char-info-settings-priority-row {
  display: grid;
  align-items: center;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  gap: 8px;
}

.char-info-settings-priority-index {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 1px solid rgb(var(--ci-primary-rgb) / 0.26);
  border-radius: 50%;
  color: var(--ci-primary);
  font-size: 0.75rem;
  font-weight: 700;
}

.char-info-settings-priority-row input[type='text'] {
  width: 100%;
  min-width: 0;
  min-height: 40px;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 1px solid var(--ci-border);
  border-radius: 9px;
  background: var(--ci-input);
  color: var(--ci-text);
  font: inherit;
}

.char-info-settings-priority-row input[type='text']:focus {
  border-color: var(--ci-primary);
  outline: 2px solid rgb(var(--ci-primary-rgb) / 0.14);
}

.char-info-settings-priority-actions,
.char-info-settings-priority-footer {
  display: flex;
  align-items: center;
  gap: 6px;
}

.char-info-settings-priority-actions button {
  min-width: 36px;
  min-height: 36px;
  padding: 0;
}

.char-info-settings-priority-actions button:disabled {
  cursor: default;
  opacity: 0.35;
}

.char-info-settings-priority-footer {
  justify-content: flex-end;
  flex-wrap: wrap;
}

.char-info-settings-priority-footer button:last-child {
  border-color: rgb(var(--ci-primary-rgb) / 0.48);
  color: var(--ci-primary);
}

.char-info-settings-switch input {
  width: 22px;
  height: 22px;
  accent-color: var(--ci-primary);
}

.char-info-settings-feedback {
  margin: 0;
  color: var(--ci-text-muted);
  font-size: 0.76rem;
}

.char-info-settings-dialog footer {
  padding-top: 12px;
  border-top: 1px solid var(--ci-border);
}

.char-info-settings-footer-actions {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  margin-inline-start: auto;
}

.char-info-library-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  width: min(1800px, calc(100% - 24px));
  height: min(1020px, calc(100% - 24px));
  overflow: hidden;
  border: 1px solid var(--ci-border-strong);
  border-radius: 18px;
  background:
    radial-gradient(circle at 15% 0%, rgb(var(--ci-primary-rgb) / 12%), transparent 38%),
    linear-gradient(145deg, var(--ci-bg) 0%, var(--ci-surface-raised) 100%);
  box-shadow: 0 24px 72px var(--ci-shadow);
  color: var(--ci-text);
  font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
  transform: translate(-50%, -50%);
  pointer-events: auto;
}

.char-info-library-floating-button {
  position: absolute;
  top: 32dvh;
  left: 18px;
  display: grid;
  width: 58px;
  height: 58px;
  padding: 14px;
  place-items: center;
  border: 1px solid rgb(var(--ci-primary-rgb) / 42%);
  border-radius: 18px;
  background: radial-gradient(circle at 30% 22%, rgb(var(--ci-primary-rgb) / 22%), transparent 38%), var(--ci-surface-raised);
  box-shadow: 0 10px 30px var(--ci-shadow);
  color: var(--ci-primary);
  cursor: grab;
  touch-action: none;
  pointer-events: auto;
}

.char-info-library-floating-button:active {
  cursor: grabbing;
}

.char-info-library-floating-button:focus-visible {
  outline: 2px solid var(--ci-primary);
  outline-offset: 3px;
}

.char-info-library-floating-button svg {
  width: 100%;
  height: 100%;
  fill: currentColor;
}

.char-info-library-notification-dot,
.char-info-library-character-dot {
  display: block;
  width: 11px;
  height: 11px;
  border: 2px solid var(--ci-bg);
  border-radius: 50%;
  background: #ff435f;
  box-shadow: 0 0 0 2px rgba(255, 67, 95, 0.16);
}

.char-info-library-notification-dot {
  position: absolute;
  top: 3px;
  right: 3px;
}

.char-info-library-list-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.char-info-library-list-dialog {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  flex-direction: column;
  width: min(390px, calc(100% - 24px));
  height: min(680px, calc(100% - 24px));
  max-height: min(680px, calc(100% - 24px));
  overflow: hidden;
  border: 1px solid var(--ci-border-strong);
  border-radius: 18px;
  background: radial-gradient(circle at 0 0, rgb(var(--ci-primary-rgb) / 10%), transparent 44%), var(--ci-bg);
  box-shadow: 0 24px 70px var(--ci-shadow);
  color: var(--ci-text);
  font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
  transform: translate(-50%, -50%);
  pointer-events: auto;
}

@media (min-width: 721px) {
  .char-info-library-list-dialog.with-viewer {
    left: max(12px, calc(50% - 810px));
    transform: translateY(-50%);
  }

  .char-info-library-overlay.with-list {
    left: calc(50% + 210px);
    width: min(1200px, calc(100% - 430px));
  }
}

.char-info-library-list-dialog > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 16px 12px;
  border-bottom: 1px solid var(--ci-border);
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.char-info-library-list-dialog > header:active {
  cursor: grabbing;
}

.char-info-library-list-title {
  display: flex;
  min-width: 0;
  align-items: center;
  flex: 1 1 auto;
}

.char-info-library-source-switch {
  display: grid;
  width: 100%;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid var(--ci-border);
  border-radius: 10px;
  background: var(--ci-input);
}

.char-info-library-source-switch button {
  min-width: 0;
  min-height: 38px;
  padding: 7px 9px;
  border: 0;
  border-left: 1px solid var(--ci-border);
  background: transparent;
  color: var(--ci-text-secondary);
  cursor: pointer;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.char-info-library-source-switch button:first-child {
  border-left: 0;
}

.char-info-library-source-switch button:hover {
  background: var(--ci-primary-soft);
  color: var(--ci-primary-strong);
}

.char-info-library-source-switch button.active {
  background: var(--ci-primary-soft);
  color: var(--ci-primary-strong);
  box-shadow: inset 0 0 0 1px rgb(var(--ci-primary-rgb) / 34%);
}

.char-info-library-source-switch button:focus-visible {
  outline: 2px solid var(--ci-primary);
  outline-offset: -2px;
}

.char-info-library-list-actions {
  display: flex;
  gap: 8px;
}

.char-info-library-list-actions button {
  display: grid;
  width: 38px;
  height: 38px;
  padding: 0;
  place-items: center;
  border: 1px solid var(--ci-border);
  border-radius: 50%;
  background: var(--ci-surface-soft);
  color: inherit;
  cursor: pointer;
  font-size: 1.15rem;
}

.char-info-library-list-actions svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}

.char-info-library-list-controls {
  padding: 12px 14px 4px;
}

.char-info-library-list-controls input {
  width: 100%;
  min-height: 42px;
  padding: 9px 12px;
  border: 1px solid var(--ci-border);
  border-radius: 10px;
  outline: none;
  background: var(--ci-input);
  color: var(--ci-text);
  font-size: 0.84rem;
  font-weight: 550;
}

.char-info-library-list-controls input:focus {
  border-color: var(--ci-primary);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.char-info-library-header {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 64px;
  padding: 10px 12px 10px 18px;
  border-bottom: 1px solid var(--ci-border);
  background: var(--ci-header);
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.char-info-library-header:active {
  cursor: grabbing;
}

.char-info-library-header h2 {
  position: relative;
  min-width: 0;
  margin: 0;
  padding-left: 13px;
  overflow: hidden;
  color: var(--ci-text);
  font-family: 'Noto Sans SC', 'Microsoft YaHei UI', 'PingFang SC', sans-serif;
  font-size: clamp(1.2rem, 2.1vw, 1.55rem);
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.char-info-library-header h2::before {
  position: absolute;
  top: 50%;
  left: 0;
  width: 3px;
  height: 22px;
  border-radius: 999px;
  background: linear-gradient(180deg, var(--ci-primary), var(--ci-primary-strong));
  box-shadow: 0 0 12px rgb(var(--ci-primary-rgb) / 0.3);
  content: '';
  transform: translateY(-50%);
}

.char-info-library-header-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--ci-border);
  border-radius: 14px;
  background: var(--ci-surface);
}

.char-info-library-filters button {
  min-height: 38px;
  padding: 7px 14px;
  border: 1px solid var(--ci-border);
  border-radius: 999px;
  background: var(--ci-surface);
  color: var(--ci-text-secondary);
  cursor: pointer;
}

.char-info-inner-thought-inbox {
  max-height: min(42%, 360px);
  flex: 0 0 auto;
  padding: 12px 14px;
  overflow-y: auto;
  overscroll-behavior: contain;
  border-top: 1px solid var(--ci-border);
  background: var(--ci-surface);
}

@media (min-width: 721px) {
  .char-info-library-list-dialog:not(.force-mobile-layout) .char-info-inner-thought-inbox {
    display: none;
  }
}

.char-info-inner-thought-inbox h3 {
  margin: 0 0 8px;
  color: var(--ci-text);
  font-size: 0.9rem;
}

.char-info-inner-thought-inbox ul {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.char-info-inner-thought-inbox li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 10px;
  padding: 9px 10px;
  border: 1px solid var(--ci-border);
  border-radius: 12px;
  background: var(--ci-surface-raised);
  font-size: 0.8rem;
}

.char-info-inner-thought-inbox p {
  margin: 2px 0 0;
  color: var(--ci-text-secondary);
  font-size: 0.8rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.char-info-library-mobile-dock .char-info-inner-thought-inbox-button[aria-expanded='true'] {
  color: var(--ci-primary-strong);
}

.char-info-inner-thought-inbox-icon {
  position: relative;
  display: grid;
}

.char-info-inner-thought-inbox-count {
  position: absolute;
  top: -5px;
  right: -11px;
  min-width: 16px;
  padding: 0 4px;
  border-radius: 99px;
  background: var(--ci-primary);
  color: var(--ci-on-primary);
  font-size: 0.62rem;
  font-weight: 750;
  line-height: 16px;
  text-align: center;
}

.char-info-library-filters button:hover,
.char-info-library-filters button.active {
  border-color: var(--ci-primary);
  background: var(--ci-primary-soft);
  color: var(--ci-primary-strong);
}

.char-info-library-header-actions button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--ci-text-secondary);
  cursor: pointer;
  transition:
    border-color 150ms ease,
    background-color 150ms ease,
    color 150ms ease,
    transform 150ms ease;
}

.char-info-library-header-actions button:hover:not(:disabled) {
  border-color: rgb(var(--ci-primary-rgb) / 34%);
  background: var(--ci-primary-soft);
  color: var(--ci-primary-strong);
}

.char-info-library-header-actions button:active:not(:disabled) {
  transform: translateY(1px);
}

.char-info-library-header-actions button:focus-visible {
  outline: 2px solid var(--ci-primary);
  outline-offset: 2px;
}

.char-info-library-header-actions button:disabled {
  cursor: wait;
  opacity: 0.48;
}

.char-info-library-list-action {
  gap: 8px;
  padding: 0 13px;
  background: rgb(var(--ci-primary-rgb) / 0.12);
  font-weight: 650;
}

.char-info-library-icon-action {
  width: 40px;
  padding: 0;
  background: var(--ci-surface-soft);
}

.char-info-library-close-action:hover:not(:disabled) {
  border-color: var(--ci-danger) !important;
  background: var(--ci-danger-soft) !important;
  color: var(--ci-danger) !important;
}

.char-info-library-header-actions svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.char-info-library-list-action svg circle {
  fill: currentColor;
  stroke: none;
}

.char-info-library-header-actions svg.spinning {
  animation: char-info-library-spin 900ms linear infinite;
}

@keyframes char-info-library-spin {
  to {
    transform: rotate(360deg);
  }
}

.char-info-library-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 12px 0;
}

.char-info-library-filters button {
  min-height: 32px;
  padding: 5px 10px;
  font-size: 0.82rem;
  font-weight: 650;
}

.char-info-library-list {
  display: grid;
  gap: 7px;
  min-height: 0;
  padding: 8px 14px 14px;
  overflow: auto;
}

.char-info-library-list > button {
  position: relative;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 66px;
  padding: 10px 11px;
  border: 1px solid var(--ci-border);
  border-radius: 12px;
  background: var(--ci-surface);
  color: var(--ci-text);
  cursor: pointer;
  text-align: left;
}

.char-info-library-list > button:hover,
.char-info-library-list > button.active,
.char-info-library-list > button.unread {
  border-color: rgb(var(--ci-primary-rgb) / 55%);
  background: var(--ci-primary-soft);
}

.char-info-library-avatar {
  display: grid;
  width: 42px;
  height: 42px;
  overflow: hidden;
  place-items: center;
  border: 1px solid rgb(var(--ci-primary-rgb) / 40%);
  border-radius: 50%;
  background: var(--ci-primary-soft);
  color: var(--ci-primary-strong);
  font-family: Georgia, 'Noto Serif SC', serif;
}

.char-info-library-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.char-info-library-list-copy {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.char-info-library-list-copy strong,
.char-info-library-list-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.char-info-library-list-copy strong {
  color: var(--ci-text);
  font-size: 0.94rem;
  font-weight: 800;
  line-height: 1.25;
}

.char-info-library-list-meta {
  display: grid;
  justify-items: end;
  gap: 5px;
}

.char-info-library-affinity {
  color: var(--ci-affinity);
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: 0.84rem;
  font-weight: 700;
  white-space: nowrap;
}

.char-info-library-list-copy small {
  color: var(--ci-text-muted);
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.35;
}

.char-info-library-presence {
  padding: 3px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ci-success) 16%, transparent);
  color: var(--ci-success);
  font-size: 0.75rem;
  font-weight: 750;
}

.char-info-library-presence.away {
  background: var(--ci-surface-soft);
  color: var(--ci-text-muted);
}

.char-info-library-character-dot {
  position: absolute;
  top: 5px;
  right: 5px;
}

.char-info-library-error,
.char-info-library-empty {
  padding: 18px 16px;
  color: var(--ci-text-muted);
  font-size: 0.82rem;
}

.char-info-library-error {
  color: var(--ci-danger);
}

.char-info-library-viewer {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 12px;
}

.char-info-library-viewer > .viewer-root {
  height: 100%;
  min-height: 100%;
  padding: 0;
}

.char-info-library-viewer .illustrated-wrapper,
.char-info-library-viewer .illustrated-shell {
  height: 100%;
  min-height: 0;
}

.char-info-library-viewer .illustrated-shell {
  height: 100% !important;
}

.char-info-library-placeholder {
  display: grid;
  min-height: 100%;
  place-content: center;
  color: var(--ci-text-muted);
  text-align: center;
}

.char-info-library-placeholder span {
  color: var(--ci-primary);
  font-size: 2rem;
}

.char-info-library-mobile-heading,
.char-info-library-mobile-dock,
.char-info-library-viewer-mobile-dock {
  display: none;
}

.char-info-library-viewer-mobile-dock {
  box-sizing: border-box;
  min-height: 72px;
  flex: 0 0 auto;
  grid-template-columns: minmax(0, 1fr) 132px minmax(0, 1fr);
  align-items: end;
  gap: 10px;
  padding: 7px 18px calc(8px + var(--ci-mobile-safe-bottom));
  border-top: 1px solid var(--ci-border);
  background: var(--ci-header);
  backdrop-filter: blur(18px);
}

.char-info-library-viewer-mobile-dock .viewer-dock-list {
  grid-column: 1;
}

.char-info-library-viewer-mobile-dock .viewer-dock-home {
  grid-column: 2;
  width: 100%;
  justify-self: center;
}

.char-info-library-viewer-mobile-dock .viewer-dock-profile {
  grid-column: 3;
}

.char-info-library-viewer-mobile-dock button {
  display: grid;
  min-height: 54px;
  gap: 4px;
  padding: 5px 2px;
  place-items: center;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: var(--ci-text-muted);
  cursor: pointer;
  font: inherit;
  font-size: 0.65rem;
  touch-action: manipulation;
}

.char-info-library-viewer-mobile-dock button:focus-visible {
  outline: 2px solid var(--ci-primary);
  outline-offset: -2px;
}

.char-info-library-viewer-mobile-dock button:disabled {
  cursor: wait;
  opacity: 0.48;
}

.char-info-library-viewer-mobile-dock svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.char-info-library-viewer-mobile-dock svg circle {
  fill: currentcolor;
  stroke: none;
}

.char-info-library-viewer-mobile-dock .primary {
  min-height: 66px;
  margin: -14px 3px 0;
  border: 1px solid rgb(var(--ci-primary-rgb) / 42%);
  border-radius: 18px;
  background: radial-gradient(circle at 50% 18%, rgb(var(--ci-primary-rgb) / 18%), transparent 58%), var(--ci-surface-raised);
  box-shadow:
    0 -8px 24px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  color: var(--ci-primary);
  font-weight: 750;
}

@media (max-width: 720px) {
  .char-info-settings-backdrop {
    padding: 0;
    overflow: hidden;
    place-items: stretch;
  }

  .char-info-settings-dialog {
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .char-info-settings-dialog header {
    padding-top: calc(12px + env(safe-area-inset-top, 0px));
  }

  .char-info-settings-dialog footer {
    padding-bottom: max(12px, env(safe-area-inset-bottom, 0px));
  }

  .char-info-settings-body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .char-info-settings-nav {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 3px;
    padding: 8px;
    border-inline-end: 0;
    border-bottom: 1px solid var(--ci-border);
  }

  .char-info-settings-dialog .char-info-settings-nav button {
    padding: 6px 2px;
    white-space: normal;
    font-size: clamp(0.72rem, 3.1vw, 0.9rem);
    text-align: center;
  }

  .char-info-settings-nav-heading {
    display: none;
  }

  .char-info-settings-dialog .char-info-settings-nav-debug {
    margin-block-start: 0;
  }

  .char-info-rule-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .char-info-settings-dialog .char-info-settings-nav button[aria-current] {
    box-shadow: inset 0 -2px var(--ci-primary);
  }

  .char-info-settings-fields {
    padding: 12px;
    scrollbar-gutter: auto;
  }

  .char-info-settings-priority-row {
    grid-template-columns: 26px minmax(0, 1fr);
  }

  .char-info-settings-priority-index {
    width: 26px;
    height: 26px;
  }

  .char-info-settings-priority-actions {
    grid-column: 2;
    justify-content: flex-end;
  }

  .char-info-library-overlay {
    inset: 0 !important;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    max-width: none;
    max-height: none;
    box-sizing: border-box;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    transform: none !important;
  }

  .char-info-library-floating-button {
    width: 52px;
    height: 52px;
    padding: 12px;
    border-radius: 16px;
  }

  .char-info-library-list-backdrop {
    inset: 0;
  }

  .char-info-library-list-dialog {
    inset: 0 !important;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    max-width: none;
    max-height: none;
    box-sizing: border-box;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    transform: none !important;
  }

  .char-info-library-list-dialog > header {
    display: block;
    padding: calc(env(safe-area-inset-top, 0px) + 12px) 14px 8px;
    cursor: default;
    touch-action: manipulation;
  }

  .char-info-library-list-title {
    display: grid;
    gap: 10px;
  }

  .char-info-library-mobile-heading {
    display: block;
  }

  .char-info-library-mobile-heading h2 {
    margin: 0;
    color: var(--ci-text);
    font-family: Georgia, 'Noto Serif SC', serif;
    font-size: 1.22rem;
    letter-spacing: 0.05em;
  }

  .char-info-library-mobile-heading p {
    margin: 4px 0 0;
    overflow: hidden;
    color: var(--ci-text-muted);
    font-size: 0.72rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .char-info-library-list-actions {
    display: none;
  }

  .char-info-library-source-switch {
    gap: 4px;
    padding: 4px;
    border-radius: 14px;
  }

  .char-info-library-source-switch button {
    min-height: 42px;
    border: 0;
    border-radius: 10px;
    font-size: 0.82rem;
  }

  .char-info-library-list-controls {
    flex: 0 0 auto;
    padding: 12px 14px 6px;
  }

  .char-info-library-list-controls input {
    min-height: 44px;
    border-radius: 12px;
  }

  .char-info-library-filters {
    margin: 10px 0 2px;
  }

  .char-info-library-filters button {
    min-height: 38px;
    padding: 7px 13px;
  }

  .char-info-library-error,
  .char-info-library-empty {
    flex: 0 0 auto;
    padding: 12px 14px;
  }

  .char-info-library-list {
    flex: 1 1 auto;
    grid-template-columns: 1fr;
    grid-auto-rows: max-content;
    align-content: start;
    padding: 8px 14px;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  .char-info-library-list > button {
    min-height: 72px;
    padding: 10px;
    border-radius: 14px;
  }

  .char-info-library-avatar {
    width: 48px;
    height: 48px;
    border-radius: 14px;
  }

  .char-info-library-mobile-dock {
    display: grid;
    min-height: 72px;
    flex: 0 0 auto;
    grid-template-columns: 1fr 1fr 1.18fr 1fr 1fr;
    align-items: end;
    gap: 3px;
    padding: 7px 7px calc(8px + var(--ci-mobile-safe-bottom));
    border-top: 1px solid var(--ci-border);
    background: var(--ci-header);
    backdrop-filter: blur(18px);
  }

  .char-info-library-mobile-dock button {
    display: grid;
    min-height: 54px;
    gap: 4px;
    padding: 5px 2px;
    place-items: center;
    border: 0;
    border-radius: 11px;
    background: transparent;
    color: var(--ci-text-muted);
    cursor: pointer;
    font: inherit;
    font-size: 0.65rem;
    touch-action: manipulation;
  }

  .char-info-library-mobile-dock button:focus-visible {
    outline: 2px solid var(--ci-primary);
    outline-offset: -2px;
  }

  .char-info-library-mobile-dock button:disabled {
    cursor: wait;
    opacity: 0.48;
  }

  .char-info-library-mobile-dock svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.8;
  }

  .char-info-library-mobile-dock .primary {
    min-height: 66px;
    margin: -14px 3px 0;
    border: 1px solid rgb(var(--ci-primary-rgb) / 42%);
    border-radius: 18px;
    background: radial-gradient(circle at 50% 18%, rgb(var(--ci-primary-rgb) / 18%), transparent 58%), var(--ci-surface-raised);
    box-shadow:
      0 -8px 24px rgba(0, 0, 0, 0.28),
      inset 0 1px 0 rgba(255, 255, 255, 0.06);
    color: var(--ci-primary);
    font-weight: 750;
  }

  .char-info-library-overlay .char-info-library-header {
    box-sizing: border-box;
    min-height: calc(60px + env(safe-area-inset-top, 0px));
    gap: 10px;
    padding: calc(8px + env(safe-area-inset-top, 0px)) 14px 8px;
    cursor: default;
    pointer-events: none;
    touch-action: manipulation;
  }

  .char-info-library-header h2 {
    padding-left: 10px;
    font-size: 1rem;
    white-space: nowrap;
  }

  .char-info-library-header h2::before {
    height: 18px;
  }

  .char-info-library-overlay .char-info-library-header-actions {
    display: flex;
    pointer-events: auto;
  }

  .char-info-library-overlay .char-info-library-header-actions .char-info-library-list-action,
  .char-info-library-overlay .char-info-library-header-actions .char-info-library-close-action {
    display: none;
  }

  .char-info-library-viewer-mobile-dock {
    display: grid;
  }

  .char-info-library-viewer {
    flex: 1 1 auto;
    min-height: 0;
    padding: 6px;
    overflow: hidden;
  }

  .char-info-library-viewer > .viewer-root {
    height: 100%;
    min-height: 0;
  }

  .char-info-library-viewer .illustrated-wrapper {
    height: 100%;
    max-width: none;
  }

  .char-info-library-viewer .illustrated-shell {
    height: 100% !important;
    min-height: 0;
  }

  .char-info-library-viewer .illustrated-shell.is-special-npc {
    width: 100%;
    aspect-ratio: auto;
  }

  .char-info-library-viewer .illustrated-portrait-image,
  .char-info-library-viewer .illustrated-portrait-video,
  .char-info-library-viewer .portrait-image {
    object-fit: cover;
    object-position: top center;
    background: transparent;
  }
}

.char-info-library-overlay.force-mobile-layout {
  inset: 0 !important;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  max-width: none;
  max-height: none;
  box-sizing: border-box;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  transform: none !important;
}

.char-info-library-list-dialog.force-mobile-layout {
  inset: 0 !important;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  max-width: none;
  max-height: none;
  box-sizing: border-box;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  transform: none !important;
}

.char-info-library-list-dialog.force-mobile-layout > header {
  display: block;
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 14px 8px;
  cursor: default;
  touch-action: manipulation;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-list-title {
  display: grid;
  gap: 10px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-heading {
  display: block;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-heading h2 {
  margin: 0;
  color: var(--ci-text);
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: 1.22rem;
  letter-spacing: 0.05em;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-heading p {
  margin: 4px 0 0;
  overflow: hidden;
  color: var(--ci-text-muted);
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-list-actions {
  display: none;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-source-switch {
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-source-switch button {
  min-height: 42px;
  border: 0;
  border-radius: 10px;
  font-size: 0.82rem;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-list-controls {
  flex: 0 0 auto;
  padding: 12px 14px 6px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-list-controls input {
  min-height: 44px;
  border-radius: 12px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-filters {
  margin: 10px 0 2px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-filters button {
  min-height: 38px;
  padding: 7px 13px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-error,
.char-info-library-list-dialog.force-mobile-layout .char-info-library-empty {
  flex: 0 0 auto;
  padding: 12px 14px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-list {
  flex: 1 1 auto;
  grid-template-columns: 1fr;
  grid-auto-rows: max-content;
  align-content: start;
  padding: 8px 14px;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-list > button {
  min-height: 72px;
  padding: 10px;
  border-radius: 14px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-avatar {
  width: 48px;
  height: 48px;
  border-radius: 14px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-dock {
  display: grid;
  min-height: 72px;
  flex: 0 0 auto;
  grid-template-columns: 1fr 1fr 1.18fr 1fr 1fr;
  align-items: end;
  gap: 3px;
  padding: 7px 7px calc(8px + var(--ci-mobile-safe-bottom));
  border-top: 1px solid var(--ci-border);
  background: var(--ci-header);
  backdrop-filter: blur(18px);
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-dock button {
  display: grid;
  min-height: 54px;
  gap: 4px;
  padding: 5px 2px;
  place-items: center;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: var(--ci-text-muted);
  cursor: pointer;
  font: inherit;
  font-size: 0.65rem;
  touch-action: manipulation;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-dock button:focus-visible {
  outline: 2px solid var(--ci-primary);
  outline-offset: -2px;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-dock button:disabled {
  cursor: wait;
  opacity: 0.48;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-dock svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.char-info-library-list-dialog.force-mobile-layout .char-info-library-mobile-dock .primary {
  min-height: 66px;
  margin: -14px 3px 0;
  border: 1px solid rgb(var(--ci-primary-rgb) / 42%);
  border-radius: 18px;
  background: radial-gradient(circle at 50% 18%, rgb(var(--ci-primary-rgb) / 18%), transparent 58%), var(--ci-surface-raised);
  box-shadow:
    0 -8px 24px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  color: var(--ci-primary);
  font-weight: 750;
}

.char-info-library-overlay.force-mobile-layout .char-info-library-header {
  box-sizing: border-box;
  min-height: calc(60px + env(safe-area-inset-top, 0px));
  gap: 10px;
  padding: calc(8px + env(safe-area-inset-top, 0px)) 14px 8px;
  cursor: default;
  pointer-events: none;
  touch-action: manipulation;
}

.char-info-library-overlay.force-mobile-layout .char-info-library-header h2 {
  padding-left: 10px;
  font-size: 1rem;
  white-space: nowrap;
}

.char-info-library-overlay.force-mobile-layout .char-info-library-header h2::before {
  height: 18px;
}

.char-info-library-overlay.force-mobile-layout .char-info-library-header-actions {
  display: flex;
  pointer-events: auto;
}

.char-info-library-overlay.force-mobile-layout .char-info-library-header-actions .char-info-library-list-action,
.char-info-library-overlay.force-mobile-layout .char-info-library-header-actions .char-info-library-close-action {
  display: none;
}

.char-info-library-overlay.force-mobile-layout .char-info-library-viewer-mobile-dock {
  display: grid;
}

@media (min-width: 721px) {
  .char-info-library-overlay.force-mobile-layout .char-info-library-viewer {
    display: flex;
    flex: 1 1 auto;
    min-height: 0;
    align-items: center;
    justify-content: center;
    padding: 12px 6px 20px;
    overflow: hidden;
    container-type: size;
  }

  .char-info-library-overlay.force-mobile-layout .char-info-library-viewer > .viewer-root {
    display: flex;
    width: 100%;
    height: 100%;
    min-height: 0;
    align-items: center;
    justify-content: center;
  }

  .char-info-library-overlay.force-mobile-layout .char-info-library-viewer .illustrated-wrapper.force-mobile-layout {
    width: min(100%, 640px);
    height: auto;
    max-width: 640px;
    margin: auto;
  }

  .char-info-library-overlay.force-mobile-layout
    .char-info-library-viewer
    .illustrated-wrapper.force-mobile-layout.is-special-npc {
    width: min(640px, 100cqw, 66.6667cqh);
    max-width: none;
  }

  .char-info-library-overlay.force-mobile-layout .char-info-library-viewer .illustrated-shell {
    width: 100%;
    height: auto !important;
    min-height: 0;
  }

  .char-info-library-overlay.force-mobile-layout .char-info-library-viewer .illustrated-shell.is-special-npc {
    width: 100%;
    aspect-ratio: 2 / 3;
  }
}

.char-info-library-overlay.force-mobile-layout .char-info-library-viewer .illustrated-portrait-image,
.char-info-library-overlay.force-mobile-layout .char-info-library-viewer .illustrated-portrait-video,
.char-info-library-overlay.force-mobile-layout .char-info-library-viewer .portrait-image {
  object-fit: cover;
  object-position: top center;
  background: transparent;
}

.char-info-character-library-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.char-info-character-library {
  --ci-mobile-safe-top: max(env(safe-area-inset-top, 0px), 28px);
  --ci-mobile-safe-bottom: max(env(safe-area-inset-bottom, 0px), 18px);
  --ci-mobile-safe-left: env(safe-area-inset-left, 0px);
  --ci-mobile-safe-right: env(safe-area-inset-right, 0px);
  pointer-events: auto;
}

.char-info-character-library-header {
  display: grid;
  min-height: 78px;
  padding: 20px 32px;
  flex: 0 0 auto;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  border-bottom: 1px solid var(--ci-border);
  background: var(--ci-header);
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.char-info-character-library-header:active {
  cursor: grabbing;
}

.char-info-character-library-title {
  min-width: 0;
}

.char-info-character-library-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-top: 6px;
  color: var(--ci-text-muted);
  font-size: 0.8rem;
}

.char-info-character-library-count {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  color: var(--ci-text-secondary);
  font-size: 0.85rem;
  white-space: nowrap;
}

.char-info-character-library-count strong {
  color: var(--ci-primary);
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.char-info-character-library-title h2,
.char-info-character-library-title p {
  margin: 0;
}

.char-info-character-library-title h2 {
  color: var(--ci-text);
  font-size: 1.35rem;
  letter-spacing: 0.04em;
}

.char-info-character-library-title p {
  margin-top: 4px;
  overflow: hidden;
  color: var(--ci-text-muted);
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.char-info-character-library-switch {
  width: 320px;
  max-width: 100%;
  justify-self: center;
}

.char-info-character-library-actions {
  display: flex;
  align-items: center;
  justify-self: end;
  gap: 6px;
}

.char-info-character-library-actions button {
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  place-items: center;
  border: 1px solid var(--ci-border);
  border-radius: 11px;
  background: var(--ci-surface-soft);
  color: var(--ci-text-secondary);
  cursor: pointer;
}

.char-info-character-library-actions .char-info-character-library-settings-action {
  display: inline-flex;
  width: auto;
  align-items: center;
  gap: 8px;
  padding-inline: 14px;
  font-size: 15px;
  font-weight: 600;
  color: var(--ci-text);
  border-color: color-mix(in srgb, var(--ci-primary) 52%, transparent);
  background: color-mix(in srgb, var(--ci-primary) 12%, var(--ci-surface-soft));
}

.char-info-character-library-actions .char-info-character-library-settings-action:is(:hover, :focus-visible) {
  border-color: var(--ci-primary);
}

.char-info-character-library-actions svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}

.char-info-character-library-body {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1 1 auto;
  overflow: hidden;
}

.char-info-character-library-body > .manager-root {
  min-width: 0;
  min-height: 0;
  flex: 1 1 auto;
}

.char-info-library-current-layout {
  display: grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  grid-template-columns: minmax(300px, 390px) minmax(0, 1fr);
  animation: char-info-library-content-in 140ms ease-out;
}

.char-info-character-library .char-info-library-list-backdrop {
  position: relative;
  inset: auto;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  pointer-events: auto;
}

.char-info-character-library .char-info-library-list-dialog {
  position: relative;
  inset: auto !important;
  top: auto !important;
  left: auto !important;
  width: 100%;
  height: 100%;
  max-height: none;
  border: 0;
  border-right: 1px solid var(--ci-border);
  border-radius: 0;
  background: var(--ci-bg);
  box-shadow: none;
  transform: none !important;
}

.char-info-character-library .char-info-library-list-dialog > header {
  display: none;
}

.char-info-library-current-viewer {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background: var(--ci-bg);
}

.char-info-library-current-viewer .char-info-library-header {
  cursor: default;
  touch-action: manipulation;
}

.char-info-library-current-viewer .char-info-library-list-action,
.char-info-library-current-viewer .char-info-library-close-action {
  display: none;
}

.char-info-character-library.worldbook-mode .manager-root.embedded {
  animation: char-info-library-content-in 140ms ease-out;
}

@keyframes char-info-library-content-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 720px) {
  .char-info-character-library-header {
    min-height: 0;
    padding: calc(10px + var(--ci-mobile-safe-top)) calc(12px + var(--ci-mobile-safe-right)) 8px calc(12px + var(--ci-mobile-safe-left));
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 9px;
    cursor: default;
    touch-action: manipulation;
  }

  .char-info-character-library-title h2 {
    font-size: 1.12rem;
  }

  .char-info-character-library-title p {
    font-size: 0.68rem;
  }

  .char-info-character-library-switch {
    width: 100%;
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .char-info-character-library-actions {
    grid-column: 2;
    grid-row: 1;
  }



  .char-info-character-library-body {
    flex: 1 1 auto;
  }

  .char-info-library-current-layout {
    display: block;
    height: 100%;
  }

  .char-info-character-library .char-info-library-list-backdrop,
  .char-info-character-library .char-info-library-current-viewer {
    width: 100%;
    height: 100%;
  }

  .char-info-character-library .char-info-library-current-viewer {
    display: none;
  }

  .char-info-library-current-layout.viewer-open .char-info-library-list-backdrop {
    display: none;
  }

  .char-info-library-current-layout.viewer-open .char-info-library-current-viewer {
    display: flex;
  }

  .char-info-character-library .char-info-library-list-dialog {
    border-right: 0;
  }
}

.char-info-character-library.force-mobile-layout .char-info-character-library-header {
  min-height: 0;
  padding: calc(10px + var(--ci-mobile-safe-top)) calc(12px + var(--ci-mobile-safe-right)) 8px calc(12px + var(--ci-mobile-safe-left));
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 9px;
  cursor: default;
  touch-action: manipulation;
}

.char-info-character-library.force-mobile-layout .char-info-character-library-switch {
  width: 100%;
  grid-column: 1 / -1;
  grid-row: 2;
}

.char-info-character-library.force-mobile-layout .char-info-character-library-actions {
  grid-column: 2;
  grid-row: 1;
}



.char-info-character-library.force-mobile-layout .char-info-library-current-layout {
  display: block;
  height: 100%;
}

.char-info-character-library.force-mobile-layout .char-info-library-list-backdrop,
.char-info-character-library.force-mobile-layout .char-info-library-current-viewer {
  width: 100%;
  height: 100%;
}

.char-info-character-library.force-mobile-layout .char-info-library-current-viewer {
  display: none;
}

.char-info-character-library.force-mobile-layout .char-info-library-current-layout.viewer-open .char-info-library-list-backdrop {
  display: none;
}

.char-info-character-library.force-mobile-layout .char-info-library-current-layout.viewer-open .char-info-library-current-viewer {
  display: flex;
}

.char-info-character-library.force-mobile-layout .char-info-library-list-dialog {
  border-right: 0;
}
</style>

<style lang="scss" src="./libraryCard.scss"></style>
<style lang="scss" src="./libraryShell.scss"></style>
