<template>
  <nav class="astra-nav" aria-label="角色资料分页">
    <svg
      v-if="activeTab === 'overview'"
      class="horizon"
      viewBox="0 0 680 134"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g class="sun">
        <g fill="none" stroke="#ffdcaa" opacity=".6">
          <circle cx="340" cy="106" r="70" stroke-dasharray="1 5" />
          <circle cx="340" cy="106" r="61" />
          <path d="M340 10V98M202 98H479M287 53 391 157M393 53 289 157" />
        </g>
        <circle cx="340" cy="106" r="42" fill="#ffe6b9" />
      </g>
      <path v-for="(ridge, i) in ridges" :key="i" :fill="ridge.color" :d="ridge.path" />
      <path
        v-for="tree in trees"
        :key="tree.x"
        :transform="`translate(${tree.x} ${tree.y}) scale(${tree.size})`"
        fill="#0b1227"
        d="M0 0-3 11-1 10-5 18-2 17-7 26-2 24-8 33-1 32V40H1V32L8 33 2 24 7 26 2 17 5 18 1 10 3 11Z"
      />
      <path
        fill="#ffedbb"
        d="m340 6 1.8 8 6 2-6 2-1.8 8-2-8-6-2 6-2ZM55 18l1 5 4 1-4 1-1 5-1-5-4-1 4-1ZM589 37l1 6 5 1-5 1-1 6-1-6-5-1 5-1Z"
      />
    </svg>
    <button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      :aria-current="activeTab === tab.key ? 'page' : undefined"
      @click="$emit('setTab', tab.key)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[tab.key]" /></svg>
      {{ tab.label }}
    </button>
    <button
      v-if="showImportAction"
      type="button"
      aria-label="保存或导入"
      :disabled="savePhase === 'pending'"
      @click.stop="$emit('toggleImportMenu')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v14m-6-6 6 6 6-6M3 15v6h18v-6" /></svg
      >{{ VIEWER_SAVE_NAV_LABELS[savePhase] }}
    </button>
  </nav>
</template>
<script setup lang="ts">
import type { IllustratedTab, IllustratedTabKey } from '../../types';
import { VIEWER_SAVE_NAV_LABELS, type ViewerSavePhase } from '../../../../../char_info_shared/viewerSaveUi';
defineProps<{
  tabs: IllustratedTab[];
  activeTab: IllustratedTabKey;
  savePhase: ViewerSavePhase;
  showImportAction: boolean;
  forceMobileLayout?: boolean;
  sideRail?: boolean;
}>();
defineEmits<{ setTab: [key: IllustratedTabKey]; toggleImportMenu: [] }>();
const icons: Partial<Record<IllustratedTabKey, string>> = {
  overview: 'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z M12 7l2 5-2 5-2-5Z M4 4l2 2m12 0 2-2M4 20l2-2m12 0 2 2',
  characterPanel: 'M12 2 22 9 18 21H6L2 9Z M12 7l6 4-3 6H8l-2-7Z M12 2v5m6 4 4-2M2 9l4 1m0 11 2-4m7 0 3 4',
  profile: 'M12 6Q8 2 2 4v15q5-2 10 2 5-4 10-2V4q-6-2-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  skills: 'm4 20 4-4m-4-3 7 7m-4-5 10-12 5-1-1 5L9 17M5 2v6M2 5h6m10 9v7m-3-4h6',
  holdings: 'M2 10l3-6h14l3 6v10H2ZM2 10h20M9 4l-1 6v10M15 4l1 6v10M12 12v3',
  divinity: 'M12 1 16 8 12 15 8 8Z M2 7q2 9 10 11 8-2 10-11l-5 5M2 7l5 5M5 21l7-3 7 3',
};
// Fixed terrain, identical across mounts and independent of the character.
function makeRidge(color: string, heights: number[]) {
  let path = 'M0 134';
  for (let x = 0; x <= 680; x += 2) {
    const t = (x / 680) * (heights.length - 1),
      i = Math.floor(t);
    const y =
      heights[i] +
      ((heights[i + 1] ?? heights[i]) - heights[i]) * (t - i) +
      2 * Math.sin(x * 0.28) +
      1.7 * Math.sin(x * 1.3) +
      Math.sin(x * 0.64);
    path += `L${x} ${Math.round(y)}`;
  }
  return { color, path: path + 'V134Z' };
}
const ridges = [
  makeRidge('#6c749a', [37, 63, 43, 70, 49, 73, 60, 87, 95, 79, 88, 65, 58, 74, 45, 60, 21]),
  makeRidge('#3a4a74', [29, 49, 71, 60, 83, 87, 70, 91, 99, 89, 71, 84, 56, 73, 61, 32, 47]),
  makeRidge('#1c2b50', [40, 64, 78, 84, 95, 89, 106, 109, 108, 99, 88, 94, 84, 66, 64, 55, 30]),
  makeRidge('#0b1227', [74, 84, 85, 100, 108, 115, 121, 120, 127, 121, 116, 112, 99, 90, 85, 74, 62]),
];
const trees = Array.from({ length: 94 }, (_, i) => {
  const edge = (i % 47) * 4.7;
  const size = (1 - edge / 235) * (0.42 + 0.68 * Math.abs(Math.sin(i * 32.3)));
  return { x: i < 47 ? edge : 680 - edge, y: 80 + edge * 0.22 - size * 36, size };
});
</script>
<style scoped>
.astra-nav {
  position: relative;
  display: flex;
  align-items: stretch;
  background: #0b1227;
  border-top: 1px solid #cbb48866;
  z-index: 3;
  padding-inline: 2%;
  font-family: var(--astra-serif);
}
.sun {
  transform-origin: 340px 106px;
  transform: scaleX(var(--sun-aspect, 1));
}
.horizon {
  position: absolute;
  bottom: 100%;
  width: var(--horizon-width, 100%);
  height: var(--horizon, 132px);
  right: 0;
  pointer-events: none;
}
button {
  flex: 1;
  min-width: 0;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: none;
  color: #b7c6e1;
  font: 600 calc(var(--nav-text, 14px) + var(--ci-font-size-adjust, 0px))/1.2 var(--astra-serif);
  letter-spacing: 0.08em;
  background: none;
  cursor: pointer;
  padding: 0;
}
button svg {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.4;
  width: var(--nav-icon, 24px);
}
button:hover,
button[aria-current] {
  color: var(--gold);
  background: linear-gradient(#ddb57924, transparent);
}
button[aria-current]:before {
  content: '';
  position: absolute;
  top: -1px;
  left: 10%;
  right: 10%;
  height: 2px;
  background: currentColor;
  box-shadow: 0 1px 10px #ffcb7488;
}
button[aria-current]:after {
  content: '';
  position: absolute;
  top: -3px;
  width: 7px;
  height: 7px;
  background: currentColor;
  transform: rotate(45deg);
}
</style>
