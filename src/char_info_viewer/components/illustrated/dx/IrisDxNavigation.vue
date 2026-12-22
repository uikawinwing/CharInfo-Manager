<template>
  <IllustratedTabNav
    class="iris-tabs"
    v-bind="props"
    @set-tab="$emit('setTab', $event)"
    @toggle-import-menu="$emit('toggleImportMenu')"
  >
    <template #icon="{ tab }">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path :d="paths[tab.key]" />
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
  overview:
    'M3 17C3 -1 29 -1 29 17Q26 22 22 18Q16 22 10 18Q6 22 3 17ZM10 12V14M22 12V14M9 22Q6 24 9 27M16 22Q19 25 16 29M23 22Q20 25 23 27',
  characterPanel:
    'M16 2 30 12 24 28H8L2 12ZM16 8 23 14 20 22H12L9 14ZM16 8V2M9 14L2 12M23 14L30 12M12 22L8 28M20 22L24 28',
  profile: 'M7 3H26V29H7ZM4 9H10M4 16H10M4 23H10M18 8Q19 14 23 15Q19 16 18 22Q17 16 13 15Q17 14 18 8',
  skills: 'M21 3A8 8 0 0 0 13 14L4 23A4 4 0 0 0 10 29L19 19A8 8 0 0 0 29 9L23 14L17 8ZM7 26H8M6 3V11M2 7H10',
  holdings: 'M5 16Q5 7 16 7T27 16V28H5ZM12 7V4Q16 1 20 4V7M10 28V19H22V28M14 14H18',
  divinity: 'M16 2Q17 14 29 16Q17 18 16 30Q15 18 3 16Q15 14 16 2M25 3V9M22 6H28M6 23V29M3 26H9',
};
</script>

<style scoped>
svg {
  display: block;
  width: 1.4em;
  height: 1.4em;
}
@container char-info-viewer (max-width: 900px) {
  .iris-tabs.is-side-rail:not(:has(.illustrated-nav-action)) {
    grid-template-columns: repeat(var(--ci-tab-count), minmax(0, 1fr));
  }
}
</style>
