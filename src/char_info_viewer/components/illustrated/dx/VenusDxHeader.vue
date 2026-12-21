<template>
  <div class="venus-dx-header" :class="{ compact }" :style="venusNameFrameCssVars">
    <div v-if="!compact" class="venus-name-rail top" aria-hidden="true">
      <span class="rail-flourish left"></span><span class="rail-line"></span>
      <svg viewBox="0 0 140 52" width="116" fill="none" stroke="#aa762b" aria-hidden="true">
        <g v-for="side in [-1, 1]" :key="side" :transform="`translate(70 44) scale(${side} 1)`">
          <path d="M0 0Q-4 -23 0 -42Q15 -36 9 -16Q14 -32 25 -31Q28 -21 16 -12Q32 -24 39 -18Q34 -5 0 0Z" />
          <path
            d="M0 0L20 -26M0 0L34 -16M7 -1Q43 -2 58 -20Q57 -10 46 -10Q42 -10 46 -14M14 2Q41 0 48 -5"
            stroke-width=".8"
          />
          <circle cx="62" cy="-22" r="1.5" fill="#e5c890" />
        </g>
        <ellipse cx="70" cy="36" rx="7" ry="10" fill="#fffaf1" />
        <ellipse cx="70" cy="36" rx="4" ry="7" fill="#23796b" />
      </svg>
      <span class="rail-line"></span><span class="rail-flourish right"></span>
    </div>
    <h1>{{ vm.nameText }}</h1>
    <div v-if="vm.divinityGodTitle" class="epithet">{{ vm.divinityGodTitle }}</div>
    <template v-if="!compact">
      <div v-if="identity" class="identity">{{ identity }}</div>
      <div v-if="vm.classText !== '-'" class="occupation">{{ vm.classText }}</div>
      <div class="rank">LV. {{ vm.levelText }} <span aria-hidden="true">✦</span> {{ vm.tierText }}</div>
    </template>
    <div v-if="!compact" class="venus-name-rail bottom" aria-hidden="true">
      <span class="rail-line"></span><span class="rail-center"></span><span class="rail-line"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CharacterViewModel } from '../../../services/characterViewModel';
import { computed } from 'vue';
import { venusNameFrameCssVars } from './venusAssets';

const props = withDefaults(defineProps<{ vm: CharacterViewModel; compact?: boolean }>(), { compact: false });
const identity = computed(() =>
  [props.vm.raceText, ...props.vm.identityText.split(' / ')]
    .filter(item => item && item !== '-' && item !== props.vm.divinityGodTitle)
    .join('　·　'),
);
defineEmits<{ layoutChange: [] }>();
</script>

<style scoped>
.venus-dx-header {
  position: relative;
  container-type: inline-size;
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-family: var(--venus-serif);
  line-height: 1.35;
  color: #214d47;
  text-align: center;
}

h1 {
  margin: 0;
  font: 600 calc(clamp(23px, 7.2cqw, 34px) + var(--ci-font-size-adjust, 0px))/1.25 var(--venus-serif);
  letter-spacing: 0.052em;
  color: #89551c;
  text-shadow: 0 1px 1px #fff, 0 3px 12px #b8873533;
  text-wrap: balance;
}
.compact h1 {
  font-size: calc(clamp(18px, 7.4cqw, 26px) + var(--ci-font-size-adjust, 0px));
}
.compact .epithet {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: calc(13px + var(--ci-font-size-adjust, 0px));
}
.compact .epithet::before,
.compact .epithet::after {
  content: '';
  width: 2.5em;
  height: 1px;
  background: linear-gradient(90deg, transparent, #b28d4a);
}
.compact .epithet::after {
  transform: scaleX(-1);
}
.epithet {
  color: #12665c;
  font-weight: 600;
  letter-spacing: 0.23em;
  padding-left: 0.23em;
  font-size: calc(16px + var(--ci-font-size-adjust, 0px));
  margin: 3px 0;
}
.identity,
.occupation {
  font-family: var(--venus-sans);
}
.identity {
  font-size: calc(15px + var(--ci-font-size-adjust, 0px));
  letter-spacing: 0.1em;
}
.occupation {
  font-size: calc(13px + var(--ci-font-size-adjust, 0px));
  color: #4b645e;
  letter-spacing: 0.09em;
}
.rank {
  margin-top: 6px;
  color: #815321;
  font:
    500 13px/1.3 Georgia,
    var(--venus-serif);
  letter-spacing: 0.12em;
}
.rank span {
  margin: 0 7px;
  font-size: 10px;
}

.venus-name-rail {
  display: grid;
  width: min(100%, 560px);
  align-items: center;
  pointer-events: none;
}
.venus-name-rail.top {
  height: 42px;
  grid-template-columns: minmax(42px, 0.28fr) minmax(34px, 1fr) auto minmax(34px, 1fr) minmax(42px, 0.28fr);
  column-gap: 8px;
  margin-bottom: 2px;
}
.venus-name-rail.bottom {
  width: min(86%, 520px);
  height: 18px;
  grid-template-columns: minmax(42px, 1fr) auto minmax(42px, 1fr);
  column-gap: 8px;
  margin-top: -4px;
}
.rail-line {
  height: 1px;
  background: linear-gradient(90deg, transparent, #bb8736, #e3c786, #bb8736, transparent);
  opacity: 0.78;
}
.rail-flourish,
.rail-center {
  background-position: center;
  background-repeat: no-repeat;
  background-size: contain;
  filter: brightness(.65) saturate(1.4);
  opacity: 0.78;
}
.rail-flourish {
  height: 18px;
}
.rail-flourish.left {
  background-image: var(--venus-name-left-flourish-url);
}
.rail-flourish.right {
  background-image: var(--venus-name-right-flourish-url);
}
.venus-name-rail.bottom .rail-center {
  width: clamp(108px, 24cqw, 152px);
  height: 22px;
  background-image: var(--venus-name-bottom-crest-url);
  opacity: 0.66;
}
.venus-dx-header.compact {
  margin-bottom: 0;
  gap: 3px;
}
.venus-dx-header.compact .venus-name-rail {
  width: min(100%, 360px);
}
</style>
