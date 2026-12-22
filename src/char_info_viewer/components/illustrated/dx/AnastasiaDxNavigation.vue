<template>
  <IllustratedTabNav
    class="anna-tabs"
    v-bind="props"
    @set-tab="$emit('setTab', $event)"
    @toggle-import-menu="$emit('toggleImportMenu')"
  >
    <template #icon="{ tab }">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <g v-if="tab.key === 'overview'">
          <circle cx="16" cy="16" r="10" />
          <circle cx="16" cy="16" r="3" />
          <path v-for="n in 8" :key="n" :transform="'rotate(' + n * 45 + ' 16 16)'" d="M16 13V2M15 3H17" />
        </g>
        <path v-else :d="paths[tab.key]" />
      </svg>
    </template>
  </IllustratedTabNav>
</template>
<script setup lang="ts">
import IllustratedTabNav from '../default/IllustratedTabNav.vue';
import type { IllustratedTab, IllustratedTabKey } from '../types';
import type { ViewerSavePhase } from '../../../../char_info_shared/viewerSaveUi';
const props = defineProps<{
  tabs: IllustratedTab[];
  activeTab: IllustratedTabKey;
  savePhase: ViewerSavePhase;
  showImportAction: boolean;
  forceMobileLayout?: boolean;
  sideRail?: boolean;
}>();
defineEmits<{ setTab: [tab: IllustratedTabKey]; toggleImportMenu: [] }>();
const paths: Partial<Record<IllustratedTabKey, string>> = {
  characterPanel: 'M4 24A14 14 0 1 1 28 24H4ZM16 9V6M7 12L9 14M23 14L25 12M14 20L23 11L18 22Z',
  profile:
    'M7 3H26V29H7ZM4 9H10M4 16H10M4 23H10M18 10V23M13 17Q18 28 23 17M15 13H21M16 8A2 2 0 1 0 20 8A2 2 0 1 0 16 8',
  skills: 'M3 21L29 15L22 24H7ZM10 19L14 11H19L23 16M2 9H11M3 14H8M3 27Q7 24 11 27T19 27T27 27',
  holdings: 'M4 15Q4 7 11 7H21Q28 7 28 15V26H4ZM4 15H28M9 8V26M23 8V26M14 15V20H18V15',
  divinity:
    'M16 2L20 12L29 16L20 20L16 30L12 20L3 16L12 12ZM16 2V30M3 16H29M7 7L10 10M22 22L25 25M7 25L10 22M22 10L25 7',
};
</script>
<style scoped>
svg {
  display: block;
  width: 1.55em;
  height: 1.55em;
}
.anna-tabs :deep(.illustrated-tab-button.active) {
  color: #ffdf96;
  border-radius: 0;
  border: 0;
  background: linear-gradient(90deg, transparent, #f3c88420, transparent);
  box-shadow:
    inset 0 1px #ba9b5b66,
    inset 0 -1px #ba9b5b66;
}
@container char-info-viewer (max-width:900px) {
  .anna-tabs.is-side-rail:not(:has(.illustrated-nav-action)) {
    grid-template-columns: repeat(var(--ci-tab-count), minmax(0, 1fr));
  }
}
</style>
