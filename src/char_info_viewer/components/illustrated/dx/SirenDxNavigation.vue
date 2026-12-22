<template>
  <IllustratedTabNav v-bind="props" @set-tab="$emit('setTab', $event)" @toggle-import-menu="$emit('toggleImportMenu')">
    <template #icon="{ tab }">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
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
  overview: 'M20 3A12 12 0 1 0 29 20A12 12 0 0 1 20 3ZM25 5V13M21 9H29M4 24Q10 21 16 25T29 25',
  characterPanel: 'M16 3 29 13 24 28H8L3 13ZM16 3V17L29 13M3 13 16 17 8 28M16 17 24 28',
  profile: 'M16 9Q10 4 3 6V24Q10 22 16 27Q22 22 29 24V6Q22 4 16 9V27M7 11 12 13M7 16 12 18M25 11 20 13M25 16 20 18',
  skills: 'M11 24V8L27 4V20M11 12L27 8M11 24a4 3 0 1 1 -8 0a4 3 0 1 1 8 0M27 20a4 3 0 1 1 -8 0a4 3 0 1 1 8 0',
  holdings:
    'M14 27Q1 20 2 11Q3 8 7 9Q8 4 12 6Q16 1 20 6Q24 4 25 9Q29 8 30 11Q31 20 18 27ZM7 9 14 23M25 9 18 23M16 6V21M19 25a3 3 0 1 1 -6 0a3 3 0 1 1 6 0',
  divinity: 'M16 2Q17 15 29 16Q17 17 16 30Q15 17 3 16Q15 15 16 2ZM5 5Q16 14 27 5M5 27Q16 18 27 27',
};
</script>
<style scoped>
svg {
  display: block;
  width: 1.45em;
  height: 1.45em;
}
</style>
