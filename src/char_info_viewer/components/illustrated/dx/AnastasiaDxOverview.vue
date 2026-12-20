<template>
  <section class="logbook">
    <div class="instruments">
      <svg class="chart" viewBox="0 0 460 365" fill="none" aria-hidden="true">
        <g stroke="#376680" opacity=".38">
          <circle cx="230" cy="188" r="160" />
          <circle cx="230" cy="188" r="153" stroke-dasharray="1 6" stroke-width="5" />
          <path d="M230 0V365M0 188H460M95 53L365 323M95 323L365 53" stroke-dasharray="9 4 1 4" />
          <path
            v-for="i in 6"
            :key="i"
            :transform="'translate(' + -7 * i + ' ' + -5 * i + ')'"
            d="M-32 206C89 163 42 126 131 108S105 38 215 -8M260 390Q273 340 375 330T510 209"
          />
        </g>
        <g fill="#b22527" opacity=".94">
          <path
            d="M4 236L86 196L47 209L170 147L115 183L191 151L57 227L91 203L17 232L52 212ZM303 122L398 60L359 92L458 42L391 89L456 67L323 150L335 135L284 160Z"
          />
          <path d="M56 227L181 162L51 239L102 205ZM12 216L139 153L83 186ZM346 106L449 42L393 81Z" />
          <circle
            v-for="(p, i) in [
              [11, 202, 3],
              [18, 216, 2],
              [70, 184, 6],
              [108, 168, 4],
              [122, 155, 2],
              [120, 218, 1.5],
              [46, 252, 2],
              [340, 75, 3],
              [358, 63, 1],
              [376, 45, 5],
              [438, 42, 2],
              [448, 89, 4],
              [26, 239, 5],
              [40, 192, 1.5],
              [58, 176, 2],
              [115, 151, 2],
              [93, 215, 4],
              [67, 229, 1.5],
            ]"
            :key="i"
            :cx="p[0]"
            :cy="p[1]"
            :r="p[2]"
          />
          <path d="M36 224L118 181M63 203L97 185M314 141L391 96" stroke="#ffebcc" opacity=".7" fill="none" />
        </g>
        <path
          stroke="#b12f31"
          stroke-dasharray="7 5"
          stroke-width="2"
          d="M-6 303Q80 194 125 214T317 91Q341 54 414 26"
        />
        <path d="M402 18L427 37M422 13L404 40" stroke="#b12f31" stroke-width="4" />
        <g fill="#284762" font-size="12" font-family="Georgia" letter-spacing="2">
          <text x="223" y="19">N</text>
        </g>
      </svg>
      <button
        v-for="attr in attributes"
        :key="attr.key"
        type="button"
        class="dial"
        :class="[attr.key, { warning: attr.isTotalAbnormal || attr.hasFormulaWarning }]"
        :aria-pressed="attr.showFormula"
        @click="readDial(attr.key)"
      >
        <svg viewBox="0 0 160 160" fill="none" aria-hidden="true">
          <circle cx="80" cy="80" r="75" stroke="currentColor" stroke-width=".8" />
          <g v-for="i in 41" :key="i" :transform="'rotate(' + (i - 21) * 6.5 + ' 80 80)'">
            <path
              :d="i % 5 === 1 ? 'M80 11V24' : 'M80 12V18'"
              :stroke="i > 35 ? '#d93b30' : 'currentColor'"
              :stroke-width="i % 5 === 1 ? 2.7 : 1.2"
            />
          </g>
          <g
            :key="sweeps[attr.key]"
            class="needle"
            :style="{ '--angle': Math.min(20, Math.max(0, attr.total)) * 13 - 130 + 'deg' }"
          >
            <path d="M80 7L84 80L80 89L76 80Z" fill="#e64532" stroke="#912d26" />
          </g>
          <circle cx="80" cy="80" r="30" fill="var(--face)" stroke="#b89a60" />
          <path d="M54 121H106M61 126H99" stroke="#b89a60" />
          <circle v-for="x in [42, 118]" :key="x" :cx="x" cy="106" r="2.6" fill="#c7a05d" />
        </svg>
        <strong v-if="!attr.showFormula || !attr.formula">{{ attr.total }}</strong>
        <small v-else
          ><template v-for="part in attr.formulaParts" :key="part.index"
            ><span v-if="part.index">+</span><span :class="{ warning: part.isWarning }">{{ part.text }}</span></template
          ></small
        >
        <span class="label">{{ attr.short }}</span>
      </button>
      <AnastasiaJack class="jack" />
      <button class="ship" type="button" :aria-expanded="plan" @click="plan = !plan">
        <svg viewBox="0 0 140 40" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path
            d="M6 21L134 9L102 30L12 35ZM38 18L53 6H72L92 13M67 7L76 15M24 25L107 17L94 24L29 30ZM14 18L4 9L29 12L36 18M1 37H94"
          /></svg
        >风暴旗号
      </button>
      <button v-if="plan" type="button" class="plan" aria-label="收起风暴旗号图纸" @click="plan = false">
        <svg viewBox="0 0 320 132" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M5 66H312M40 5V127M274 24V109" stroke-dasharray="5 4" />
          <path
            d="M36 19Q212 4 303 66Q212 128 36 113ZM50 26Q207 13 285 66Q207 119 50 106ZM40 38H17V57H40M40 94H17V75H40M159 31Q216 66 159 101L179 66Z"
          />
          <path
            v-for="x in [82, 128]"
            :key="x"
            :transform="'translate(' + x + ' 43)'"
            d="M0 0H22V46H0ZM7 4V41M0 7H22M0 39H22M7 4L22 39"
          />
          <path d="M120 64C116 20 57 32 65 77S129 104 117 49M88 93L69 126" stroke="#ff886b" stroke-width="3" />
        </svg>
        <span>副驾驶座 · 安全带与防冲气垫</span><em><s>给艾璃丝的。</s> ……只是配重而已。</em>
      </button>
    </div>
    <div v-if="resourceBoxes.length">
      <span v-for="r in resourceBoxes" :key="r.key">{{ r.label }} {{ r.value }} </span>
    </div>
    <button
      v-if="entranceQuoteText"
      type="button"
      class="quote"
      aria-label="查看完整台词"
      @click="$emit('openEntranceQuote')"
    >
      {{ entranceQuoteText }}
    </button>
  </section>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import type { ResourceBox } from '../../../services/characterViewModel';
import type { AttributeView } from '../types';
import AnastasiaJack from './AnastasiaJack.vue';
defineProps<{ attributes: AttributeView[]; resourceBoxes: ResourceBox[]; entranceQuoteText?: string }>();
const emit = defineEmits<{ toggleAttributeFormula: [key: string]; openEntranceQuote: [] }>();
const sweeps = ref<Record<string, number>>({});
function readDial(key: string) {
  sweeps.value[key] = (sweeps.value[key] ?? 0) + 1;
  emit('toggleAttributeFormula', key);
}
const plan = ref(false);
</script>
<style scoped>
.logbook {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  color: #143450;
  container-type: inline-size;
}
.instruments {
  width: 100%;
  aspect-ratio: 460/365;
  position: relative;
  container-type: inline-size;
}
.chart {
  position: absolute;
  inset: 0;
  width: 100%;
  pointer-events: none;
}
button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}
.dial {
  --face: #fffaf0;
  position: absolute;
  width: 29%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: conic-gradient(from 25deg, #91652f, #f7d990, #855d2d, #ffe6a0, #90652d, #fff4b7, #91652f);
  box-shadow:
    0 0 0 1px #715329,
    0 0 0 3px #fff9,
    1px 5px 8px #15335352,
    inset 0 0 0 2px #ffecb280;
  display: grid;
  place-items: center;
  font:
    700 7cqw Georgia,
    serif;
}
.dial:before,
.dial:after {
  content: '';
  position: absolute;
  inset: 5%;
  border-radius: 50%;
  background: var(--face);
  box-shadow:
    inset 0 0 0 2px #0e263a,
    inset 2px 4px 11px #050e2390;
}
.dial:after {
  background: linear-gradient(145deg, #fff3 0%, transparent 37%, #fff2 38%, transparent 48%);
  box-shadow: none;
}
.dial svg {
  width: 90%;
  position: absolute;
  inset: 5%;
}
.力量,
.智力 {
  left: 15.7%;
}
.体质,
.精神 {
  left: 84.3%;
}
.力量,
.体质 {
  top: 28%;
}
.智力,
.精神 {
  top: 77%;
}
.敏捷 {
  left: 50%;
  top: 51%;
  width: 40%;
  --face: #0d304b;
  color: #fff4ce;
  font-size: 10cqw;
  box-shadow:
    0 0 0 2px #122b40,
    0 0 0 4px #deb46e,
    0 0 0 7px #1a364c,
    2px 7px 14px #0e233c70;
}
.dial strong,
.dial small {
  position: relative;
  line-height: 1;
}
.dial small {
  font-size: 0.44em;
  max-width: 80%;
  background: var(--face);
  overflow-wrap: anywhere;
}
.label {
  position: absolute;
  top: 74%;
  font: 700 0.43em/1.1 sans-serif;
  letter-spacing: 0.1em;
}
.needle {
  transform-origin: 80px 80px;
  transform: rotate(var(--angle));
}
.warning {
  color: #db4131;
}
.jack {
  position: absolute;
  width: 18%;
  left: 49%;
  bottom: 72%;
}
.ship {
  position: absolute;
  bottom: 4%;
  left: 35%;
  width: 30%;
  font: bold 3.1cqw serif;
  letter-spacing: 0.2em;
}
.ship svg {
  width: 85%;
  display: block;
  margin: auto;
}
.ship:hover {
  color: #ac3026;
}
.plan {
  position: absolute;
  inset: 13% 4% 9%;
  background:
    repeating-linear-gradient(0deg, #bde9fa16 0 1px, transparent 1px 16px),
    repeating-linear-gradient(90deg, #bde9fa16 0 1px, transparent 1px 16px), #123d5d;
  color: #f2faff;
  box-shadow:
    0 6px 22px #14324b66,
    inset 0 0 0 6px #123d5d,
    inset 0 0 0 7px #b6d3dc;
  transform: rotate(-3deg);
  z-index: 6;
  font-size: 3.9cqw;
}
.plan svg {
  width: 85%;
}
.plan em {
  display: block;
  color: #ffe3a6;
  margin-top: 6px;
}
.quote {
  font:
    600 4cqw/1.75 'KaiTi',
    'STKaiti',
    serif;
  width: 95%;
  text-wrap: balance;
  padding: 4% 5%;
  border-block: 1px solid #b39b68;
  position: relative;
}
.quote:before {
  content: '“';
  position: absolute;
  top: -0.3em;
  left: 0;
  font: bold 12cqw/1 Georgia;
  color: #ad3026;
}
.quote:hover {
  color: #ae3329;
}
@media (prefers-reduced-motion: no-preference) {
  .needle {
    animation:
      sweep 1.25s cubic-bezier(0.22, 0.65, 0.35, 1) both,
      idle 1.2s 1.25s infinite alternate ease-in-out;
  }
  @keyframes sweep {
    0% {
      transform: rotate(-130deg);
    }
    60% {
      transform: rotate(126deg);
    }
    100% {
      transform: rotate(var(--angle));
    }
  }
  @keyframes idle {
    from {
      rotate: -0.7deg;
    }
    to {
      rotate: 0.7deg;
    }
  }
}
</style>
