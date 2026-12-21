<template>
  <section>
    <div class="fan">
      <button
        v-for="(a, i) in attributes"
        :key="a.key"
        type="button"
        :style="{ '--n': i - 2, '--lift': Math.abs(i - 2) ** 2 }"
        :aria-pressed="a.showFormula"
        :class="{ warning: a.hasFormulaWarning || a.isTotalAbnormal }"
        @click="$emit('toggleAttributeFormula', a.key)"
      >
        <span aria-hidden="true" class="suit">{{ suits[i] }}</span>
        <span>{{ a.short }}</span>
        <b v-if="!a.showFormula || !a.formula">{{ a.total }}</b>
        <small v-else
          ><template v-for="part in a.formulaParts" :key="part.index"
            ><span v-if="part.index">+</span><span :class="{ warning: part.isWarning }">{{ part.text }}</span></template
          ></small
        >
        <span aria-hidden="true" class="suit">{{ suits[i] }}</span>
      </button>
    </div>
    <div v-if="resourceBoxes.length" class="resources">
      <span v-for="r in resourceBoxes" :key="r.key">{{ r.label }} {{ r.value }}</span>
    </div>
    <button
      v-if="entranceQuoteText"
      type="button"
      class="quote"
      aria-label="查看完整台词"
      @click="$emit('openEntranceQuote')"
    >
      <svg viewBox="0 0 300 25" stroke="currentColor" aria-hidden="true" fill="none">
        <path d="M1 13H115L127 10L135 13L127 16L115 13M299 13H185L173 10L165 13L173 16L185 13" />
        <path d="M150 1Q151 12 161 13Q151 14 150 24Q149 14 139 13Q149 12 150 1" fill="currentColor" />
      </svg>
      <span>「{{ entranceQuoteText }}」</span>
    </button>
    <svg class="port" viewBox="0 0 500 140" preserveAspectRatio="none" aria-hidden="true" fill="#10172f">
      <path d="M0 88Q64 72 122 82T266 87T400 77L500 58V140H0Z" opacity=".35" />
      <circle cx="311" cy="76" r="23" fill="#ffdfa7" />
      <path d="M0 95H500V140H0Z" fill="#182340" />
      <path
        d="M0 95H500M105 100H416M250 107H351M288 113H333M302 121H322M299 126H315M146 113h75m-90 6h59"
        stroke="#ffd09c"
        stroke-width="1.5"
        opacity=".65"
      />
      <g v-for="(house, i) in houses" :key="i" :transform="`translate(${house[0]} 95) scale(${house[1]})`">
        <path d="M0 0V-36H-4L12 -55L24 -39V-49H28V-36L33 -34H29V0Z" />
        <path d="M6 -8v-8m7 8v-8m8 7v-8M7 -24v-5m7 5v-5m0 -10v-4" stroke="#ffbd7d" stroke-width="2.8" />
        <path d="M0 4H29M8 9H25M11 15H19" stroke="#0b1229" stroke-width="3" />
      </g>
      <path d="M62 93L67 25L64 22L75 0L86 22L83 25L89 93ZM60 26H90V30H60Z" />
      <path d="M70 22H80V14H70Z" fill="#ffe5ad" />
      <path class="beam" d="M80 14L251 39L80 22Z" fill="#ffe0a1" opacity=".25" />
      <path d="M187 88H264L252 95H201ZM231 33V84H198Q222 65 231 33ZM235 51L257 84H236ZM231 33L213 37L231 40" />
      <path d="M164 43q6 -1 10 5q1 -6 8 -7M185 32q5 0 8 4q3 -6 9 -6" fill="none" stroke="#28233b" stroke-width="2" />
    </svg>
  </section>
</template>
<script setup lang="ts">
import type { ResourceBox } from '../../../services/characterViewModel';
import type { AttributeView } from '../types';
defineProps<{ attributes: AttributeView[]; resourceBoxes: ResourceBox[]; entranceQuoteText?: string }>();
defineEmits<{ toggleAttributeFormula: [key: string]; openEntranceQuote: [] }>();
const suits = ['♠', '♦', '✦', '♣', '♥'];
const houses = [
  [-9, 1.27],
  [23, 0.95],
  [48, 0.71],
  [83, 0.9],
  [107, 0.55],
  [123, 0.7],
  [143, 0.48],
  [359, 0.49],
  [372, 0.72],
  [392, 0.59],
  [408, 1.08],
  [437, 0.83],
  [457, 1.39],
  [489, 1.04],
];
</script>
<style scoped>
section {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  align-items: center;
  min-height: 100%;
  font-family: var(--lumi-serif);
}
button {
  border: 0;
  font: inherit;
  background: none;
  color: inherit;
  cursor: pointer;
  padding: 0;
}
.fan {
  margin-top: auto;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  padding: 5cqw 0 10cqw;
}
.fan button {
  position: relative;
  width: 18.5%;
  aspect-ratio: 0.61;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.2cqw;
  background: linear-gradient(125deg, #fff8e8, #f4e1c1);
  border: 1px solid #ffebbb;
  border-radius: 1.25cqw;
  color: #162747;
  box-shadow:
    inset 0 0 0 3px #ffefd5,
    inset 0 0 0 4px #b78f59,
    0 6px 15px #02071991;
  font-size: 3.55cqw;
  font-weight: 700;
  transform: translateY(calc(var(--lift) * 1.8cqw)) rotate(calc(var(--n) * 6deg));
  transition: translate 0.25s;
}
.fan button:hover,
.fan button:focus-visible {
  translate: 0 -3cqw;
  z-index: 1;
}
.fan b {
  font: 600 7.5cqw/1 Georgia;
}
.fan small {
  font: bold 3.2cqw Georgia;
  overflow-wrap: anywhere;
  max-width: 85%;
}
.fan .suit {
  position: absolute;
  font: 4.6cqw/1 Georgia;
  top: 1.4cqw;
  left: 1.6cqw;
}
.fan .suit:last-child {
  inset: auto 1.6cqw 1.4cqw auto;
  transform: rotate(180deg);
}
.fan button:nth-child(2),
.fan button:last-child,
.warning {
  color: #9c2941;
}
.fan button:nth-child(3) {
  background: linear-gradient(120deg, #214877, #0e1b3d 70%);
  color: #ffe1a2;
  box-shadow:
    inset 0 0 0 3px #142346,
    inset 0 0 0 4px #e9bd79,
    0 6px 15px #02071991;
}
.resources {
  display: flex;
  gap: 1em;
  font-size: 3.2cqw;
}
.quote {
  margin: 2cqw auto 3cqw;
  display: grid;
  justify-items: center;
  gap: 3cqw;
  font-size: 4cqw;
  line-height: 1.85;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-shadow: 0 1px 4px #06091d;
  color: #ffefd8;
}
.quote svg {
  width: 65%;
  color: #f5c78a;
}
.port {
  width: calc(100% + 80px);
  height: 30cqw;
  flex: none;
  margin: auto -40px 0;
  align-self: center;
}
@media (prefers-reduced-motion: no-preference) {
  .beam {
    transform-origin: 80px 18px;
    animation: beacon 6s ease-in-out infinite alternate;
  }
  @keyframes beacon {
    from {
      transform: rotate(-11deg);
      opacity: 0.12;
    }
    to {
      transform: rotate(6deg);
      opacity: 0.45;
    }
  }
}
</style>
