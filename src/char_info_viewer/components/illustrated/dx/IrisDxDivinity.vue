<template>
  <section class="dream-realm">
    <svg class="canopy" viewBox="0 0 500 310" fill="none" aria-hidden="true">
      <defs>
        <linearGradient :id="id + 'veil'" x2="0" y2="1">
          <stop stop-color="#b8ffff" />
          <stop offset=".45" stop-color="#8daaff" stop-opacity=".8" />
          <stop offset="1" stop-color="#ffacf4" stop-opacity=".9" />
        </linearGradient>
        <linearGradient :id="id + 'silk'" x2="0" y2="1">
          <stop stop-color="#ffc2fa" />
          <stop offset=".4" stop-color="#8feafa" />
          <stop offset="1" stop-color="#b7aeff" stop-opacity="0" />
        </linearGradient>
      </defs>
      <circle cx="250" cy="145" r="137" stroke="#d1eaff" opacity=".55" stroke-dasharray="2 6" />
      <circle cx="250" cy="145" r="119" fill="#91defb" fill-opacity=".08" stroke="#b4eafa" stroke-opacity=".5" />
      <ellipse cx="250" cy="150" rx="222" ry="60" stroke="#fff" opacity=".55" transform="rotate(-14 250 150)" />
      <g v-for="side in [-1, 1]" :key="side" :transform="'translate(250 0) scale(' + side + ' 1)'">
        <g :stroke="'url(#' + id + 'silk)'" stroke-linecap="round">
          <path
            d="M122 175C140 245 54 232 117 295M78 170C37 217 132 255 44 307M26 180C-12 218 48 240 20 285"
            stroke-width="5"
          />
          <path
            d="M102 183C99 230 161 213 172 260Q177 277 159 298M56 170C110 228 10 234 61 305"
            stroke-width="13"
            opacity=".75"
          />
          <path d="M142 164C208 228 134 243 195 289M7 166C60 231 -2 247 9 303" stroke-width="2" />
        </g>
        <path
          d="M0 119V51L13 82V98L25 88V57L37 33L49 57V90H57V75L67 61L77 75V99L91 87V69L100 50L109 69V110L119 93L131 112V145H0Z"
          fill="#7370c3"
          stroke="#bedbff"
          stroke-width="2"
        />
        <path d="M0 20L15 58H0M25 57L37 30L49 57ZM91 69L100 47L109 69Z" fill="#ffccf3" stroke="#ffeedd" />
        <path d="M6 65V76M34 65V77M43 65V77M67 79V87M100 75V87" stroke="#ffe89e" stroke-width="4" />
        <path
          d="M0 88C80 88 139 132 151 179Q139 197 114 179Q91 202 65 178Q33 203 0 180"
          :fill="'url(#' + id + 'veil)'"
          stroke="#efffff"
          stroke-width="3"
        />
        <path
          d="M0 88C66 96 104 127 114 179M0 88Q53 108 65 178M0 88V180"
          stroke="#fff"
          stroke-opacity=".58"
          stroke-width="2"
        />
        <path d="M136 153Q108 175 86 162T39 160Q20 172 0 161" stroke="#ffe7ff" stroke-width="3" />
        <circle v-for="n in 6" :key="n" :cx="n * 21" :cy="150 - (n % 3) * 5" r="2.4" fill="white" />
        <path
          d="M190 50Q191 74 207 75Q191 76 190 100Q188 76 173 75Q188 74 190 50M161 205L166 219L179 224L166 228L161 242L157 228L143 224L157 219Z"
          fill="#ffe7a7"
        />
      </g>
      <path d="M250 0L256 14L270 18L256 22L250 37L244 22L230 18L244 14Z" fill="#fff1ad" />
    </svg>
    <h2 v-if="vm.divinityGodTitle">{{ vm.divinityGodTitle }}</h2>
    <article v-for="(part, index) in sections" :key="index">
      <div class="kind">{{ part.kind }} · {{ part.typeLabel }}</div>
      <h3>{{ part.title }}</h3>
      <template v-if="part.details?.length">
        <p v-for="(detail, i) in part.details" :key="i">
          <b>{{ detail.label }}</b> {{ detail.body }}
        </p>
      </template>
      <p v-else>{{ part.body }}</p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import type { CharacterViewModel } from '../../../services/characterViewModel';
import { buildDivinitySections } from '../default/divinitySections';
const props = defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
const sections = computed(() => buildDivinitySections(props.vm));
const id = useId();
</script>

<style scoped>
.dream-realm {
  display: flex;
  flex-direction: column;
  justify-content: safe center;
  flex: 1;
  width: min(100%, 640px);
  margin: 0 auto;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  color: #fff;
  text-align: center;
  padding: 0 12px 14px;
  box-sizing: border-box;
  container-type: inline-size;
}
.dream-realm > * {
  flex-shrink: 0;
}
.canopy {
  display: block;
  width: 100%;
  max-height: 55%;
  margin: 0 auto 16px;
  filter: drop-shadow(0 0 12px #91ebff77);
}
@media (prefers-reduced-motion: no-preference) {
  .canopy {
    animation: tide 6s ease-in-out infinite alternate;
  }
}
@keyframes tide {
  to {
    transform: translateY(9px);
  }
}
article + article {
  margin-top: 24px;
}
.kind {
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: #ffebac;
  font-weight: 600;
}
h3 {
  margin: 6px 0 14px;
  letter-spacing: 0.14em;
  font-size: clamp(25px, 7cqw, 36px);
  text-shadow: 0 3px 9px #3d3277;
}
p {
  margin: 6px auto 0;
  padding: 1em 1.4em;
  font-size: calc(clamp(14px, 3.8cqw, 17px) + var(--ci-font-size-adjust, 0px));
  line-height: 1.85;
  background: #2d286caa;
  border: 1px solid #d6eeff7d;
  border-radius: 22px;
  text-align: left;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
b {
  color: #a2f8e9;
}
</style>
