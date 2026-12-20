<template>
  <section class="venus-overview">
    <div class="jewels">
      <svg class="filigree" viewBox="0 0 460 330" fill="none" stroke="currentColor" aria-hidden="true">
        <defs>
          <linearGradient :id="pearlId + '-emerald'" x2=".4" y2="1">
            <stop stop-color="#52b39a" />
            <stop offset=".35" stop-color="#11685d" />
            <stop offset=".78" stop-color="#094440" />
            <stop offset="1" stop-color="#278c78" />
          </linearGradient>
          <linearGradient :id="pearlId" x1="0" y1="0" x2="0.85" y2="1">
            <stop stop-color="#ddd6cf" />
            <stop offset=".22" stop-color="#fffdf6" />
            <stop offset=".46" stop-color="#f3f1ee" />
            <stop offset=".65" stop-color="#fffaf1" />
            <stop offset=".88" stop-color="#d9e4e4" />
            <stop offset="1" stop-color="#f6ead6" />
          </linearGradient>
        </defs>
        <g v-for="side in [-1, 1]" :key="side" :transform="`translate(230 305) scale(${side} 1)`">
          <path
            v-for="n in 14"
            :key="n"
            :d="`M0 0 Q${n * 5} -90 ${n * 16} ${-290 + n * n * 0.82} Q${n * 18} ${-238 + n * n * 0.82} 0 0`"
            stroke-width=".65"
          />
          <path
            d="M0 -300 C120 -300 224 -212 224 -116 Q224 -14 0 12"
            stroke-dasharray="1 5"
            stroke-linecap="round"
            stroke-width="1.6"
          />
        </g>
      </svg>
      <svg class="diadem" viewBox="0 0 460 330" fill="none" stroke="#b98337" aria-hidden="true">
        <g v-for="s in [-1, 1]" :key="s" :transform="'translate(230 0) scale(' + s + ' 1)'">
          <path
            d="M0 13Q74 102 148 16Q216 22 235 -15M0 17Q72 125 147 17Q223 50 235 -15M148 19Q272 206 68 202M148 19Q286 229 73 218"
          />
          <path
            d="M0 17Q72 125 147 17Q223 50 235 -15M148 19Q286 229 73 218"
            stroke-width="5.8"
            stroke-dasharray=".1 8"
            stroke-linecap="round"
            stroke="#b89455"
          />
          <path
            d="M0 16Q72 124 147 16Q223 49 235 -16M148 18Q286 228 73 217"
            stroke-width="4.3"
            stroke-dasharray=".1 8"
            stroke-linecap="round"
            stroke="#fffdf0"
          />
          <path
            d="M72 71V97M66 103L72 89L78 103L72 116Z M196 167V208M190 211L196 197L202 211L196 225Z"
            fill="#237165"
            stroke-width="1.7"
          />
          <path d="M72 75L75 80L72 85L69 80ZM196 178L199 183L196 188L193 183Z" fill="#fff7ce" />
        </g>
      </svg>
      <button
        v-for="attr in attributes"
        :key="attr.key"
        type="button"
        class="jewel"
        :class="{ featured: attr.key === '精神' }"
        :aria-pressed="attr.showFormula"
        @click="emit('toggleAttributeFormula', attr.key)"
      >
        <svg viewBox="0 0 120 152" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M60 3C66 18 111 17 111 62V90C111 135 66 134 60 149C54 134 9 135 9 90V62C9 17 54 18 60 3Z" />
          <path
            d="M60 11C77 25 106 25 106 63V89C106 127 77 127 60 141C43 127 14 127 14 89V63C14 25 43 25 60 11Z"
            :fill="`url(#${pearlId}${attr.key === '精神' ? '-emerald' : ''})`"
            stroke-width="1.35"
          />
          <path d="M9 55L5 76L9 97L13 76ZM111 55L107 76L111 97L115 76Z" fill="currentColor" stroke="none" />
          <path d="M40 23Q60 13 80 23M40 129Q60 139 80 129" stroke="#ae894a" stroke-width=".85" />
          <circle cx="60" cy="21" r="5.5" fill="#11383c" />
          <circle cx="60" cy="21" r="2.8" fill="#ffebc5" stroke="none" />
          <path d="M60 122L64 130L60 138L56 130Z" fill="#195e55" />
        </svg>
        <span>{{ attr.short }}</span>
        <strong v-if="!attr.showFormula || !attr.formula" :class="{ warning: attr.isTotalAbnormal }">{{
          attr.total
        }}</strong>
        <span v-else class="formula">
          <template v-for="part in attr.formulaParts" :key="part.index">
            <span v-if="part.index">+</span><span :class="{ warning: part.isWarning }">{{ part.text }}</span>
          </template>
        </span>
        <i :key="String(attr.showFormula)" aria-hidden="true"></i>
      </button>
    </div>
    <div v-if="resourceBoxes.length" class="resources">
      <span v-for="resource in resourceBoxes" :key="resource.key">{{ resource.label }} {{ resource.value }}</span>
    </div>
    <button
      v-if="entranceQuoteText"
      class="quote"
      type="button"
      aria-label="查看完整台词"
      @click="emit('openEntranceQuote')"
    >
      <span>“{{ entranceQuoteText }}”</span>
    </button>
  </section>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import type { ResourceBox } from '../../../services/characterViewModel';
import type { AttributeView } from '../types';
const pearlId = useId();
defineProps<{ attributes: AttributeView[]; resourceBoxes: ResourceBox[]; entranceQuoteText?: string }>();
const emit = defineEmits<{ toggleAttributeFormula: [key: string]; openEntranceQuote: [] }>();
</script>

<style scoped>
.venus-overview {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  gap: 16px;
  min-height: 100%;
  font-family: var(--venus-serif);
}
.jewels {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  width: min(97%, 410px);
  gap: 0 3%;
}
.filigree {
  color: #297e71;
  opacity: 0.17;
  transform: scale(1.13);
  position: absolute;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.diadem {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  filter: drop-shadow(0 2px 1px #835e232e);
}
.jewel,
.quote {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font: inherit;
}
.jewel {
  width: 29%;
  aspect-ratio: 120/152;
  color: #b48334;
  filter: drop-shadow(0 4px 5px #225b5026);
  transition:
    transform 0.3s,
    color 0.3s;
}
.jewel svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.jewel span,
.jewel strong {
  position: relative;
  color: #405555;
  line-height: 1.25;
  font-weight: 400;
}
.jewel > span {
  font-size: clamp(13px, 3.6cqw, 16px);
  letter-spacing: 0.18em;
  padding-left: 0.18em;
}
.jewel strong {
  color: #113b3d;
  font:
    400 clamp(27px, 9cqw, 43px)/1.12 Georgia,
    serif;
  margin-top: 5px;
}
.jewel .formula {
  letter-spacing: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  width: 69%;
  font-size: clamp(11px, 3.3cqw, 16px);
  margin-block: 0.65em;
}
.jewel .warning {
  color: #9a3827;
  text-decoration: underline;
}
.jewel.featured {
  color: #b3873e;
  filter: drop-shadow(0 5px 7px #08554846);
}
.featured span,
.featured strong {
  color: #fff4ce;
  text-shadow: 0 1px 3px #032f27;
}
.featured .warning {
  color: #ffdbab;
}
.jewel i {
  position: absolute;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  opacity: 0;
  box-shadow:
    0 -65px #fff,
    52px -39px #ffdf65,
    60px 22px white,
    34px 54px #f9ead2,
    -25px 58px white,
    -57px 22px #ffc961,
    -51px -36px white;
}
.jewel:hover,
.jewel:focus-visible {
  transform: translateY(-3px);
}
.quote {
  width: 98%;
  color: #164b47;
  line-height: 1.7;
  font-size: clamp(16px, 4.2cqw, 19px);
  font-weight: 400;
  padding: 6px 3% 16px;
}
.quote:before {
  content: '✦';
  color: #966321;
  background: linear-gradient(90deg, transparent, #c79c46 40%, transparent 41% 59%, #c79c46 60%, transparent)
    center/100% 1px no-repeat;
  width: 55%;
  line-height: 1;
  margin-bottom: 10px;
}
.quote span {
  text-wrap: balance;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.quote:hover {
  color: #764514;
}
.resources {
  display: flex;
  gap: 1em;
  flex-wrap: wrap;
}
@media (prefers-reduced-motion: no-preference) {
  .jewel:focus i {
    animation: burst 0.56s ease-out;
  }
  @keyframes burst {
    from {
      opacity: 1;
      transform: scale(0.6);
    }
    to {
      opacity: 0;
      transform: scale(1.5) rotate(16deg);
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .jewel {
    transition: none;
  }
}
</style>
