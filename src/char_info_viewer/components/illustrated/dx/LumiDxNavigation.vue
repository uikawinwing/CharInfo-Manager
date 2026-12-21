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
  overview:
    'M2 8Q9 7 16 12Q23 7 30 8L27 18Q24 25 16 20Q8 25 5 18ZM6 13Q13 13 14 18Q8 19 6 13ZM26 13Q19 13 18 18Q24 19 26 13ZM16 2V8M13 5H19',
  characterPanel: 'M7 3H24V28H7ZM11 3V1M24 8L30 10L25 29M4 8L1 10L5 27M16 9L20 15L16 21L12 15Z',
  profile: 'M5 5H24V27H5ZM9 5V27M12 22Q20 7 29 2Q29 16 15 19M15 16L21 13',
  skills:
    'M3 26L19 10L22 13L6 29ZM15 14L18 17M24 2L25 7L30 8L25 9L24 14L23 9L18 8L23 7ZM8 5V13M4 9H12M24 19V27M20 23H28',
  holdings: 'M3 11Q16 6 29 11V27H3ZM11 9V5Q16 1 21 5V9M3 14L13 18M29 14L19 18M13 16H19V21H13Z',
  divinity: 'M16 2L19 12L29 16L19 20L16 30L13 20L3 16L13 12ZM16 10L19 16L16 22L13 16Z',
};
</script>
<style scoped>
svg {
  display: block;
  width: 1.45em;
  height: 1.45em;
}
</style>
