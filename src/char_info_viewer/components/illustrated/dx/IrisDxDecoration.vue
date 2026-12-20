<template>
  <div class="dx-decoration" aria-hidden="true">
    <div v-if="!performanceMode" class="iris-flight">
      <svg viewBox="0 0 225 400" class="race" fill="none">
        <defs>
          <clipPath :id="id + 'sky'">
            <path d="M0 187Q33 222 72 224L90 260L59 269L54 292H0Z M140 228L174 211Q177 237 225 237V292H173L146 258Z" />
          </clipPath>
          <radialGradient :id="id + 'halo'">
            <stop stop-color="white" />
            <stop offset=".35" stop-color="#fffbea" stop-opacity=".88" />
            <stop offset="1" stop-color="#a689ff" stop-opacity="0" />
          </radialGradient>
          <linearGradient v-for="(color, i) in spectrum" :id="id + i" :key="color">
            <stop :stop-color="color" stop-opacity="0" />
            <stop offset=".64" :stop-color="color" stop-opacity=".85" />
            <stop offset=".94" :stop-color="color" />
            <stop offset="1" stop-color="#fff" />
          </linearGradient>
          <g :id="id + 'meteor'">
            <path
              v-for="(color, i) in spectrum"
              :key="color"
              :d="`M-86 ${i - 2} Q-36 ${i - 2.9} 0 0 Q-36 ${i - 1.1} -86 ${i - 2}`"
              :fill="'url(#' + id + i + ')'"
            />
            <circle r="5" :fill="'url(#' + id + 'halo)'" />
            <path d="M-12 0L-1 -.65L0 -3.6L.8 -.6L5 0L.8 .6L0 3.6L-1 .65Z" fill="white" />
          </g>
        </defs>
        <g :clip-path="'url(#' + id + 'sky)'">
          <g v-for="scale in [1, 0.72, 0.86]" :key="scale" class="racer">
            <use :href="'#' + id + 'meteor'" :transform="`scale(${scale})`" />
          </g>
        </g>
      </svg>
    </div>
    <div class="frame">
      <svg v-for="corner in ['tl', 'tr', 'bl', 'br']" :key="corner" :class="corner" viewBox="0 0 70 70" fill="none">
        <path d="M5 62V23Q5 5 23 5H62M11 47V26Q11 11 26 11H47" stroke="#fff" stroke-width="2" />
        <path d="M18 3Q19 17 33 18Q19 19 18 33Q17 19 3 18Q17 17 18 3" fill="#ffdf89" stroke="#fff" stroke-width="1.5" />
        <circle cx="40" cy="11" r="4" fill="#89f2e7" stroke="white" />
        <circle cy="40" cx="11" r="4" fill="#ffb8e2" stroke="white" />
      </svg>
    </div>
  </div>
</template>
<script setup lang="ts">
import { useId } from 'vue';
defineProps<{ performanceMode: boolean }>();
const id = useId();
const spectrum = ['#ff7baf', '#ffbe60', '#ffed8c', '#34ddd5', '#9675ff'];
</script>
<style scoped>
.iris-flight {
  display: none;
  position: absolute;
  inset: 15px calc(53% + 11px) 15px 15px;
  overflow: hidden;
  border-radius: 16px;
}
@container char-info-viewer (max-width: 900px) {
  .iris-flight {
    right: 11px;
    bottom: calc(var(--dx-nav-block-size) + 15px);
  }
}
.race {
  position: absolute;
  width: 100%;
  top: 48%;
  transform: translateY(-48%);
}
@media (prefers-reduced-motion: no-preference) {
  :global(
    .illustrated-v2-theme-iris:has([data-illustrated-tab='overview'] .illustrated-portrait-video.is-loaded) .iris-flight
  ) {
    display: block;
  }
  .racer {
    --height: 256px;
    --angle: -4deg;
    animation: dash 13s linear infinite;
  }
  .racer:nth-child(2) {
    --height: 244px;
    --angle: -1.5deg;
    animation-delay: 0.12s;
  }
  .racer:nth-child(3) {
    --height: 259px;
    --angle: -5deg;
    animation-delay: 0.72s;
  }
  @keyframes dash {
    0%,
    7% {
      transform: translateY(var(--height)) rotate(var(--angle)) translateX(-10px);
    }
    11%,
    100% {
      transform: translateY(var(--height)) rotate(var(--angle)) translateX(320px);
    }
  }
}
.frame {
  position: absolute;
  inset: 0 var(--dx-nav-inline-size) var(--dx-nav-block-size) 0;
  z-index: 5;
  border-radius: 16px;
  border: 1px solid #cfc2ff;
  box-shadow:
    inset 0 0 0 3px #ffffffad,
    inset 0 0 0 5px #9898e58c;
}
.frame svg {
  position: absolute;
  width: clamp(44px, 6%, 68px);
}
.tl {
  top: 4px;
  left: 4px;
}
.tr {
  top: 4px;
  right: 4px;
  transform: scaleX(-1);
}
.bl {
  bottom: 4px;
  left: 4px;
  transform: scaleY(-1);
}
.br {
  bottom: 4px;
  right: 4px;
  transform: scale(-1);
}
</style>
