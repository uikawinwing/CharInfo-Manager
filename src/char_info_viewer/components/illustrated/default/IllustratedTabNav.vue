<template>
  <nav
    class="illustrated-tabs"
    :style="{ '--ci-tab-count': tabs.length }"
    :class="{ 'is-side-rail': sideRail, 'force-mobile-layout': forceMobileLayout }"
    aria-label="角色资料分页"
  >
    <div class="illustrated-tab-navigation-group">
      <button
        v-if="homeTab"
        class="illustrated-tab-button illustrated-home-button"
        :class="{ active: activeTab === homeTab.key }"
        :aria-current="activeTab === homeTab.key ? 'page' : undefined"
        type="button"
        @click="$emit('setTab', homeTab.key)"
      >
        <span v-if="sideRail" class="illustrated-tab-icon" aria-hidden="true">
          <slot name="icon" :tab="homeTab" :active="activeTab === homeTab.key">{{ tabIcon(homeTab.key) }}</slot>
        </span>
        <span class="illustrated-tab-label">{{ homeTab.label }}</span>
      </button>

      <div class="illustrated-tab-scroll">
        <button
          v-for="tab in detailTabs"
          :key="tab.key"
          class="illustrated-tab-button"
          :class="{ active: activeTab === tab.key }"
          :aria-current="activeTab === tab.key ? 'page' : undefined"
          type="button"
          @click="$emit('setTab', tab.key)"
        >
          <span v-if="sideRail" class="illustrated-tab-icon" aria-hidden="true">
            <svg v-if="tab.key === 'activity'" width="1.4em" height="1.4em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M1 12h5l4-9 4 18 4-9h5" /></svg>
            <slot v-else name="icon" :tab="tab" :active="activeTab === tab.key">{{ tabIcon(tab.key) }}</slot>
          </span>
          <span class="illustrated-tab-label">{{ tab.label }}</span>
        </button>
      </div>
    </div>

    <div v-if="showImportAction" class="illustrated-nav-action">
      <button
        class="illustrated-nav-save-button"
        :disabled="savePending"
        type="button"
        aria-label="保存或导入"
        @click.stop="$emit('toggleImportMenu')"
      >
        <span class="illustrated-save-icon" aria-hidden="true">↓</span>
        <span>{{ saveLabel }}</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { VIEWER_SAVE_NAV_LABELS, type ViewerSavePhase } from '../../../../char_info_shared/viewerSaveUi';
import type { IllustratedTab, IllustratedTabKey } from '../types';

const props = defineProps<{
  tabs: IllustratedTab[];
  activeTab: IllustratedTabKey;
  savePhase: ViewerSavePhase;
  showImportAction: boolean;
  forceMobileLayout?: boolean;
  sideRail?: boolean;
}>();

defineEmits<{
  setTab: [tab: IllustratedTabKey];
  toggleImportMenu: [];
}>();

const homeTab = computed(() => props.tabs.find(tab => tab.key === 'overview') ?? null);
const detailTabs = computed(() => props.tabs.filter(tab => tab.key !== 'overview'));
const savePending = computed(() => props.savePhase === 'pending');
const saveLabel = computed(() => VIEWER_SAVE_NAV_LABELS[props.savePhase]);
const tabIcons: Partial<Record<IllustratedTabKey, string>> = {
  overview: '⌂',
  profile: '▤',
  skills: '⚔',
  holdings: '▣',
  divinity: '✦',
  characterPanel: '◈',
};

function tabIcon(key: IllustratedTabKey): string {
  return tabIcons[key] ?? '◇';
}
</script>

<style scoped lang="scss">
.illustrated-tab-navigation-group,
.illustrated-nav-action {
  display: contents;
}

.illustrated-tabs {
  position: relative;
  z-index: 5;
  display: flex;
  flex-shrink: 0;
  align-items: stretch;
  align-self: center;
  width: fit-content;
  max-width: 100%;
  justify-content: center;
  min-height: var(--illustrated-tabs-height);
  margin: 0 auto;
  overflow: hidden;
  border-top: 1px solid var(--illustrated-nav-border-color);
  background: var(--illustrated-nav-background);
}

.illustrated-tab-scroll {
  display: flex;
  flex: 0 1 auto;
  flex-wrap: nowrap;
  gap: 4px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.illustrated-tab-scroll::-webkit-scrollbar {
  display: none;
}

.illustrated-tab-button {
  position: relative;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 6px 8px;
  border: none;
  background: none;
  color: var(--illustrated-tab-fg);
  cursor: pointer;
  font-family: var(--illustrated-tab-font-family, 'Noto Sans SC', 'Microsoft YaHei', sans-serif);
  font-size: calc(15px + var(--ci-font-size-adjust, 0px));
  font-weight: 500;
  text-align: center;
  white-space: nowrap;
  transition: color 0.2s ease;
}

.illustrated-tab-scroll .illustrated-tab-button {
  flex: 0 0 auto;
  justify-content: center;
  width: auto;
  min-width: 56px;
  padding-right: 12px;
  padding-left: 12px;
}

.illustrated-tab-button:hover:not(:disabled),
.illustrated-tab-button.active:not(:disabled) {
  background: var(--illustrated-tab-active-background);
  color: var(--illustrated-tab-active-fg);
}

.illustrated-tab-button.active::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: var(--illustrated-tab-active-indicator);
}

.illustrated-tab-icon,
.illustrated-tab-label {
  display: block;
}

.illustrated-home-button {
  z-index: 2;
  flex: 0 0 auto;
  min-width: 56px;
  padding-right: 12px;
  padding-left: 12px;
}

.illustrated-save-icon {
  display: none;
}

.illustrated-nav-save-button {
  position: relative;
  flex: 0 0 auto;
  min-width: 56px;
  min-height: 44px;
  padding: 6px 12px;
  border: none;
  background: none;
  color: var(--illustrated-fg-muted);
  cursor: pointer;
  font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
  font-size: calc(15px + var(--ci-font-size-adjust, 0px));
  font-weight: 500;
  white-space: nowrap;
  transition:
    color 0.2s ease,
    opacity 0.2s ease;
}

.illustrated-nav-save-button:disabled {
  opacity: 0.7;
  cursor: wait;
}

.illustrated-nav-save-button:hover:not(:disabled) {
  color: var(--illustrated-nav-save-fg);
}

.illustrated-tab-button:focus-visible,
.illustrated-nav-save-button:focus-visible {
  z-index: 3;
  outline: 2px solid var(--illustrated-race-accent);
  outline-offset: -3px;
}

.illustrated-nav-save-button::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: color-mix(in srgb, var(--illustrated-race-accent) 62%, transparent);
  opacity: 0.42;
}

@container char-info-viewer (min-width: 901px) {
  .illustrated-tabs.is-side-rail {
    align-self: stretch;
    flex: 0 0 84px;
    width: 84px;
    min-height: 0;
    flex-direction: column;
    justify-content: flex-start;
    margin: 0;
    border-top: 0;
    border-left: 1px solid var(--illustrated-side-rail-border-color);
    padding: 16px 8px;
    background: var(--illustrated-side-rail-background);
    box-shadow: var(--illustrated-side-rail-shadow);
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-navigation-group {
    display: flex;
    min-height: 0;
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: center;
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-scroll {
    flex: 0 1 auto;
    flex-direction: column;
    gap: 6px;
    overflow: visible;
  }

  .illustrated-tabs.is-side-rail .illustrated-nav-action {
    display: flex;
    flex: 0 0 auto;
    width: 100%;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid rgba(var(--illustrated-race-accent-rgb), 0.22);
  }

  .illustrated-tabs.is-side-rail .illustrated-nav-save-button {
    display: flex;
    width: 100%;
    min-width: 0;
    min-height: 64px;
    align-items: center;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
    padding: 8px 4px;
    color: var(--illustrated-nav-save-fg);
    background: rgba(var(--illustrated-race-accent-rgb), 0.1);
    border: 1px solid rgba(var(--illustrated-race-accent-rgb), 0.26);
    border-radius: 10px;
    font-size: calc(12.5px + var(--ci-font-size-adjust, 0px));
    font-weight: 600;
    letter-spacing: 0.04em;
  }

  .illustrated-tabs.is-side-rail .illustrated-nav-save-button:hover:not(:disabled) {
    background: rgba(var(--illustrated-race-accent-rgb), 0.16);
    border-color: rgba(var(--illustrated-race-accent-rgb), 0.42);
  }

  .illustrated-tabs.is-side-rail .illustrated-save-icon {
    display: block;
    font-size: calc(18px + var(--ci-font-size-adjust, 0px));
    line-height: 1;
  }

  .illustrated-tabs.is-side-rail .illustrated-nav-save-button::after {
    display: none;
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-button,
  .illustrated-tabs.is-side-rail .illustrated-tab-scroll .illustrated-tab-button,
  .illustrated-tabs.is-side-rail .illustrated-home-button {
    width: 100%;
    min-width: 0;
    min-height: 64px;
    flex-direction: column;
    gap: 6px;
    margin: 2px 0;
    padding: 8px 4px;
    border-radius: var(--illustrated-side-rail-tab-radius);
    font-size: calc(12.5px + var(--ci-font-size-adjust, 0px));
    font-weight: 600;
    letter-spacing: 0.04em;
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-icon {
    font-size: calc(18px + var(--ci-font-size-adjust, 0px));
    line-height: 1;
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-button.active {
    background: var(--illustrated-side-rail-tab-active-background);
    box-shadow: var(--illustrated-tab-active-shadow);
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-button:hover:not(:disabled) {
    background: var(--illustrated-tab-hover-background);
    color: var(--illustrated-tab-hover-fg);
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-button.active .illustrated-tab-icon {
    color: var(--illustrated-tab-active-icon-fg);
    text-shadow: var(--illustrated-tab-active-icon-shadow);
  }

  .illustrated-tabs.is-side-rail .illustrated-tab-button.active::after {
    top: 8px;
    right: auto;
    bottom: 8px;
    left: -8px;
    width: 2px;
    height: auto;
  }
}

@mixin illustrated-mobile-side-rail($root: '.illustrated-tabs.is-side-rail') {
  #{$root} {
    display: grid;
    &:not(:has(.illustrated-nav-action)) { --ci-save-width: 0px; }
    grid-template-columns: repeat(var(--ci-tab-count), minmax(0, 1fr)) var(--ci-save-width, 44px);
    align-self: stretch;
    flex: 0 0 auto;
    width: 100%;
    max-width: none;
    min-height: 58px;
    margin: 0;
    overflow: visible;
    padding: 0;
    border-top: 1px solid rgba(var(--illustrated-race-accent-rgb), 0.2);
    border-left: 0;
    background: var(--illustrated-mobile-nav-background);
    box-shadow: var(--illustrated-nav-shadow);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  #{$root} .illustrated-tab-navigation-group,
  #{$root} .illustrated-tab-scroll {
    display: contents;
  }

  #{$root} .illustrated-tab-scroll {
    gap: 0;
    padding: 0;
  }

  #{$root} .illustrated-tab-button,
  #{$root} .illustrated-tab-scroll .illustrated-tab-button,
  #{$root} .illustrated-home-button {
    flex: 1 1 0;
    width: auto;
    min-width: 0;
    min-height: 58px;
    flex-direction: column;
    gap: 4px;
    padding: 0 2px;
    font-size: calc(12px + var(--ci-font-size-adjust, 0px));
    font-weight: 600;
  }

  #{$root} .illustrated-tab-icon {
    font-size: calc(15px + var(--ci-font-size-adjust, 0px));
    line-height: 1;
  }

  #{$root} .illustrated-tab-button.active::after {
    top: 0;
    right: auto;
    bottom: auto;
    left: 50%;
    width: 28px;
    height: 2px;
    transform: translateX(-50%);
  }

  #{$root} .illustrated-nav-action {
    position: static;
    z-index: 2;
    display: flex;
    width: auto;
    margin-top: 0;
    padding-top: 0;
    border-top: 0;
    border-left: 1px solid rgba(var(--illustrated-race-accent-rgb), 0.16);
  }

  #{$root} .illustrated-nav-save-button {
    display: flex;
    width: 100%;
    min-width: 0;
    min-height: 58px;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: rgba(var(--illustrated-race-accent-rgb), 0.06);
    box-shadow: none;
    color: var(--illustrated-nav-save-fg);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  #{$root} .illustrated-nav-save-button > span:last-child {
    display: none;
  }

  #{$root} .illustrated-save-icon {
    display: block;
    font-size: calc(18px + var(--ci-font-size-adjust, 0px));
    line-height: 1;
  }

  #{$root} .illustrated-nav-save-button::after {
    display: none;
  }
}

@mixin illustrated-compact-tabs($root: '.illustrated-tabs') {
  #{$root} {
    align-self: stretch;
    justify-content: flex-start;
    width: 100%;
    max-width: none;
    min-height: 48px;
  }

  #{$root} .illustrated-tab-scroll {
    display: flex;
    flex: 1 1 auto;
    justify-content: flex-start;
    gap: 4px;
    padding: 0 6px;
    overflow-x: auto;
    mask-image: linear-gradient(90deg, transparent, #000 8px, #000 calc(100% - 8px), transparent);
  }

  #{$root} .illustrated-tab-scroll .illustrated-tab-button {
    flex: 0 0 auto;
    width: auto;
    min-width: 58px;
    font-size: calc(15px + var(--ci-font-size-adjust, 0px));
  }

  #{$root} .illustrated-tab-button,
  #{$root} .illustrated-nav-save-button {
    min-height: 48px;
    padding: 0 10px;
  }

  #{$root} .illustrated-home-button,
  #{$root} .illustrated-nav-save-button {
    z-index: 2;
    flex: 0 0 auto;
    min-width: 58px;
    background: color-mix(in srgb, var(--illustrated-bg) 94%, transparent);
  }

  #{$root} .illustrated-home-button {
    border-right: 1px solid rgba(var(--illustrated-race-accent-rgb), 0.16);
  }

  #{$root} .illustrated-nav-save-button {
    border-left: 1px solid rgba(var(--illustrated-race-accent-rgb), 0.16);
  }

  #{$root}.is-side-rail .illustrated-tab-scroll {
    display: contents;
    mask-image: none;
  }

  #{$root}.is-side-rail .illustrated-tab-button,
  #{$root}.is-side-rail .illustrated-tab-scroll .illustrated-tab-button,
  #{$root}.is-side-rail .illustrated-home-button {
    flex: 1 1 0;
    width: auto;
    min-width: 0;
    min-height: 58px;
    padding: 0 2px;
    font-size: calc(12px + var(--ci-font-size-adjust, 0px));
    font-weight: 600;
  }

  #{$root}.is-side-rail .illustrated-home-button {
    border-right: 0;
    background: transparent;
  }
}

@container char-info-viewer (max-width: 900px) {
  @include illustrated-mobile-side-rail;
}

@container char-info-viewer (max-width: 640px) {
  @include illustrated-compact-tabs;
}

@include illustrated-compact-tabs('.illustrated-tabs.force-mobile-layout');
@include illustrated-mobile-side-rail('.illustrated-tabs.force-mobile-layout.is-side-rail');
</style>
