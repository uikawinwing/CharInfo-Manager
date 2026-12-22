<template>
  <IllustratedTabNav v-bind="props" @set-tab="$emit('setTab', $event)" @toggle-import-menu="$emit('toggleImportMenu')">
    <template #icon="{ tab, active }">
      <span class="insignia" :class="{ selected: active }">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path :d="emblems[tab.key] ?? 'M16 3L27 16 16 29 5 16Z'" />
        </svg>
      </span>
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
const emblems: Partial<Record<IllustratedTabKey, string>> = {
  overview: 'M6 22 3 9 11 15 16 4 21 15 29 9 26 22ZM7 26H25M16 13 18 16 16 19 14 16Z',
  characterPanel:
    'M16 2 28 11 24 25 8 25 4 11ZM16 8 22 13 20 20 12 20 10 13ZM16 2V8M4 11 10 13M22 13 28 11M20 20 24 25M12 20 8 25',
  profile: 'M16 9Q10 4 3 6V24Q10 22 16 27Q22 22 29 24V6Q22 4 16 9V27M7 11 12 13M7 16 12 18M25 11 20 13M25 16 20 18',
  skills: 'M7 25 11 21M6 18 14 26M10 19 23 5 28 4 27 9 13 22M6 26 4 28M8 4V12M4 8H12M24 18V28M19 23H29',
  holdings:
    'M4 14Q4 7 10 7H22Q28 7 28 14V25H4ZM4 15H13M19 15H28M16 12 19 16 16 20 13 16ZM9 8V15M23 8V15M9 16V25M23 16V25',
  divinity:
    'M16 2Q18 14 28 16Q18 18 16 30Q14 18 4 16Q14 14 16 2ZM16 11 19 16 16 21 13 16ZM6 6 9 9M23 23 26 26M6 26 9 23M23 9 26 6',
};
</script>

<style scoped>
.insignia,
.insignia svg {
  display: block;
  width: 1.32em;
  height: 1.32em;
}
.insignia {
  position: relative;
}
.selected::before,
.selected::after {
  content: '';
  position: absolute;
  top: calc(50% - 2px);
  width: 4px;
  height: 4px;
  transform: rotate(45deg);
  background: currentColor;
  box-shadow: 0 0 6px #f2bc7288;
}
.selected::before {
  left: -0.55em;
}
.selected::after {
  right: -0.55em;
}
</style>
