<template>
  <section class="iris-dream">
    <div class="sky">
      <svg class="tracks" viewBox="0 0 440 410" fill="none" aria-hidden="true">
        <circle cx="220" cy="208" r="166" stroke="#ccf9ff" stroke-dasharray="2 8" stroke-width="2" />
        <circle cx="220" cy="208" r="139" stroke="#e5d6ff" opacity=".42" />
        <ellipse
          v-for="a in [-26, 26]"
          :key="a"
          cx="220"
          cy="208"
          rx="230"
          ry="86"
          :transform="'rotate(' + a + ' 220 208)'"
          stroke="#abf6ff"
          opacity=".65"
        />
        <g
          v-for="(point, i) in [
            [107, 61],
            [334, 55],
            [45, 277],
            [394, 280],
            [220, 381],
            [133, 192],
            [321, 217],
          ]"
          :key="i"
          :transform="'translate(' + point.join(' ') + ')'"
        >
          <path d="M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12" fill="#ffe79d" />
          <circle cx="10" cy="-10" r="2" fill="white" />
        </g>
      </svg>
      <button
        v-for="attr in attributes"
        :key="attr.key"
        class="orb"
        type="button"
        :aria-pressed="attr.showFormula"
        :class="{ warning: attr.isTotalAbnormal || attr.hasFormulaWarning }"
        @click="$emit('toggleAttributeFormula', attr.key)"
      >
        <span>{{ attr.short }}</span>
        <strong v-if="!attr.showFormula || !attr.formula">{{ attr.total }}</strong>
        <small v-else>
          <template v-for="part in attr.formulaParts" :key="part.index">
            <span v-if="part.index">+</span><span :class="{ warning: part.isWarning }">{{ part.text }}</span>
          </template>
        </small>
      </button>
      <IrisJelly class="jelly" />
    </div>
    <div v-if="resourceBoxes.length" class="resources">
      <span v-for="r in resourceBoxes" :key="r.key">{{ r.label }} {{ r.value }}</span>
    </div>
    <button
      v-if="entranceQuoteText"
      class="speech"
      type="button"
      aria-label="查看完整台词"
      @click="$emit('openEntranceQuote')"
    >
      {{ entranceQuoteText }}
    </button>
  </section>
</template>

<script setup lang="ts">
import type { ResourceBox } from '../../../services/characterViewModel';
import type { AttributeView } from '../types';
import IrisJelly from './IrisJelly.vue';
defineProps<{ attributes: AttributeView[]; resourceBoxes: ResourceBox[]; entranceQuoteText?: string }>();
defineEmits<{ toggleAttributeFormula: [key: string]; openEntranceQuote: [] }>();
</script>

<style scoped>
.iris-dream {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  gap: 10px;
  container-type: inline-size;
}
.sky {
  width: min(100%, 450px);
  aspect-ratio: 440/410;
  position: relative;
  container-type: inline-size;
}
.tracks {
  position: absolute;
  width: 100%;
  inset: 0;
}
.jelly {
  position: absolute;
  width: 32%;
  left: 34%;
  top: 32%;
  filter: drop-shadow(0 0 15px #b5ffffab);
}
@media (prefers-reduced-motion: no-preference) {
  .jelly {
    animation: drift 5s ease-in-out infinite alternate;
  }
}
@keyframes drift {
  from {
    transform: translateY(-4%) rotate(5deg);
  }
  to {
    transform: translateY(5%) rotate(-6deg);
  }
}
.orb {
  --tint: #ff9ace;
  --ink: #893a6a;
  position: absolute;
  width: 27%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  display: grid;
  justify-items: center;
  align-content: center;
  border: 2px solid #fffc;
  border-radius: 50%;
  padding: 5% 0 3%;
  background:
    radial-gradient(ellipse at 29% 14%, white 0 4%, transparent 7%),
    radial-gradient(circle at 72% 82%, #fffd 0 2%, transparent 4%),
    radial-gradient(circle at 47% 43%, #fff 4%, #ffffffdc 40%, transparent 70%),
    linear-gradient(150deg, #aeedff, var(--tint) 65%, #fff0d3);
  box-shadow:
    inset 0 -5px 9px #ffffffac,
    inset 0 2px 4px #fff,
    0 0 0 4px #ffffff29,
    0 8px 20px #2a22654d,
    0 0 24px color-mix(in srgb, var(--tint) 40%, transparent);
  color: var(--ink);
  font:
    600 calc(3.65cqw + var(--ci-font-size-adjust, 0px))/1.25 'Noto Sans SC',
    sans-serif;
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: scale 0.2s;
  transform-origin: 0 0;
}
.orb:nth-of-type(1) {
  left: 16%;
  top: 40%;
}
.orb:nth-of-type(2) {
  left: 50%;
  top: 16%;
  --tint: #81f4e2;
  --ink: #12646c;
}
.orb:nth-of-type(3) {
  left: 84%;
  top: 40%;
  --tint: #ffcd7e;
  --ink: #8e4927;
}
.orb:nth-of-type(4) {
  left: 28%;
  top: 79%;
  --tint: #82d5ff;
  --ink: #26538c;
}
.orb:nth-of-type(5) {
  left: 72%;
  top: 79%;
  --tint: #d8a6ff;
  --ink: #623d9e;
}
.orb strong {
  font:
    800 8.6cqw/1.15 'Trebuchet MS',
    sans-serif;
  letter-spacing: -0.03em;
}
.orb small {
  font-size: 3.5cqw;
  max-width: 21cqw;
  overflow-wrap: anywhere;
}
.orb:hover,
.orb:focus-visible {
  scale: 1.06;
}
.orb[aria-pressed='true'] {
  outline: 2px dashed white;
  outline-offset: 5px;
}
.warning {
  color: #ac1638;
}
.resources {
  display: flex;
  gap: 1em;
  color: white;
}
.speech {
  position: relative;
  cursor: pointer;
  width: 94%;
  margin: 8px 0 12px;
  padding: 15px 8%;
  border: 2px solid white;
  border-radius: 28px 28px 28px 6px;
  background: linear-gradient(120deg, #f5fffe, #fff6ff);
  box-shadow:
    0 5px 0 #59438d33,
    inset 0 0 0 2px #d7caf9;
  color: #453b76;
  font:
    600 calc(clamp(15px, 3.9cqw, 18px) + var(--ci-font-size-adjust, 0px))/1.65 'Noto Sans SC',
    sans-serif;
  text-wrap: balance;
}
.speech::before {
  content: '“';
  position: absolute;
  left: 3%;
  top: -22px;
  color: #ffe7a8;
  font:
    bold 52px/1 Georgia,
    serif;
  text-shadow: 0 2px 2px #8458b6;
}
.speech:hover {
  background: white;
}
</style>
