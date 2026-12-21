<template>
  <svg viewBox="0 0 500 274" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="id + 'metal'" x2="0" y2="1">
        <stop stop-color="#fff1cd" />
        <stop offset=".45" stop-color="#c49d7e" />
        <stop offset=".78" stop-color="#ffebc9" />
        <stop offset="1" stop-color="#ac8468" />
      </linearGradient>
      <linearGradient :id="id + 'silk'" x1=".4" y1="0" x2=".6" y2="1">
        <stop stop-color="#ebf9fa" />
        <stop offset=".24" stop-color="#9ac3d1" />
        <stop offset=".7" stop-color="#507c99" />
        <stop offset="1" stop-color="#24415f" />
      </linearGradient>
      <radialGradient :id="id + 'light'">
        <stop stop-color="#c5eeef" stop-opacity=".27" />
        <stop offset="1" stop-color="#9bddec" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="id + 'rays'" x2="0" y2="1">
        <stop stop-color="#e1f6ef" stop-opacity=".15" />
        <stop offset="1" stop-color="#c5e5ef" stop-opacity="0" />
      </linearGradient>
      <g :id="id + 'side'" stroke-linecap="round" stroke-linejoin="round">
        <path d="M96 229C62 199 83 158 33 134M72 194Q62 170 24 167M65 167Q58 143 68 120M81 208Q86 184 101 179" />
        <path
          d="M71 192Q50 175 24 167Q55 167 71 192M65 163Q51 135 68 120Q61 138 65 163M57 153Q29 149 24 126Q34 141 57 153M81 206Q80 185 101 179Q85 194 81 206M58 183Q32 185 14 174Q27 194 58 183"
          fill="currentColor"
          fill-opacity=".42"
          stroke-width=".7"
        />
        <path
          d="M4 189C67 164 62 236 163 244Q208 248 250 262M17 191C72 194 69 248 171 249Q214 250 238 263M134 241C104 246 97 221 111 218C126 216 124 235 114 229M70 219Q43 182 20 206Q43 194 70 219"
          opacity=".74"
        />
      </g>
      <g :id="id + 'whale'" stroke-linecap="round" stroke-linejoin="round">
        <path
          d="M3 42C21 14 69 -1 127 10Q157 15 173 10L167 18C234 43 280 59 337 4Q326 1 311 -17Q301 -28 278 -31Q328 -40 345 -5Q359 -38 402 -43C368 -27 382 -4 346 5C321 51 251 83 175 81C93 82 19 76 3 42Z"
          :fill="'url(#' + id + 'silk)'"
          stroke="#e4e6dc"
          stroke-width="1.4"
        />
        <path
          d="M4 43C27 55 61 48 101 47C171 46 257 99 339 13C301 82 194 87 102 78Q22 71 4 43"
          fill="#dedacb"
          stroke="#e5dfce"
        />
        <path
          v-for="n in 6"
          :key="n"
          :d="'M' + (8 + n * 3) + ' ' + (45 + n * 2.35) + 'Q78 ' + (40 + n * 6) + ' 152 ' + (55 + n * 4)"
          stroke="#577788"
          stroke-width=".8"
        />
        <path
          d="M14 34Q63 2 123 15M23 31Q73 5 126 19M133 18Q247 53 284 39M281 -31Q322 -31 338 1M351 0Q373 -31 392 -38M373 -28Q366 -7 350 1"
          stroke="#f6efe2"
          opacity=".78"
        />
        <path
          d="M105 49C151 37 166 106 231 108C187 123 127 83 105 49Z"
          :fill="'url(#' + id + 'silk)'"
          stroke="#fff2dc"
        />
        <path d="M112 52Q168 107 224 109M137 61Q168 95 199 103M59 40Q64 43 70 38" stroke="#183550" stroke-width="1.5" />
        <path
          d="M50 31l6 -2m3 -4 8 -2m18 4 5 -2m7 -7 6 1m-24 12 2 -1m91 3 6 2m7 4 3 1m6 -2 4 1m8 5 9 1m-57 -12 3 1"
          stroke="#e3e7db"
          stroke-width="1.6"
        />
      </g>
    </defs>
    <ellipse cx="249" cy="92" rx="231" ry="92" :fill="'url(#' + id + 'light)'" />
    <path
      :fill="'url(#' + id + 'rays)'"
      d="M168 48L62 198H116L193 48ZM212 45L158 191H173L226 45ZM244 49L206 220H276L261 49ZM284 48L320 180H366L300 48ZM317 49L389 173H401L326 49Z"
    />
    <g :stroke="'url(#' + id + 'metal)'" color="#e9c89f">
      <use :href="'#' + id + 'side'" />
      <use :href="'#' + id + 'side'" transform="translate(500 0) scale(-1 1)" />
      <path d="M200 46A50 50 0 0 1 300 46" transform="translate(0 9)" stroke-width="1.2" />
      <path d="M209 54A41 41 0 0 1 291 54" fill="#f6d6ac" fill-opacity=".12" />
      <path
        d="M45 55Q82 49 129 55T208 55T285 55T370 54T455 55M79 62Q110 58 144 62T218 62M262 62Q289 58 333 62T419 61M169 70Q192 66 224 70T304 70M231 78Q242 75 274 78"
        opacity=".85"
      />
      <path d="M181 48Q164 30 146 38Q130 44 116 33M309 44Q333 27 352 36T395 30M126 45H165M328 47H389" opacity=".5" />
    </g>
    <use :href="'#' + id + 'whale'" transform="translate(80 90) rotate(5) scale(.84)" />
    <use :href="'#' + id + 'whale'" transform="translate(201 213) rotate(-7) scale(.405)" />
    <path d="M242 261l8 -5 8 5-8 10Z" fill="#dab994" />
  </svg>
</template>
<script setup lang="ts">
import { useId } from 'vue';
const id = useId();
</script>
<style scoped>
svg {
  display: block;
  width: 100%;
  filter: drop-shadow(0 6px 8px #07152655);
}
</style>
