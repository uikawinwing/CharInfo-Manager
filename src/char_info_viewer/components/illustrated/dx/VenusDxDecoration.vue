<template>
  <div ref="stage" class="dx-decoration venus-stage">
    <div class="rim" aria-hidden="true">
      <div class="lights"></div>
      <div class="foam">
        <i
          v-for="n in 7"
          :key="n"
          :style="{
            left: ((n * 37) % 98) + '%',
            width: 3 + ((n * 13) % 10) + 'px',
            animationDelay: -n * 1.7 + 's',
            animationDuration: 12 + (n % 6) + 's',
          }"
        ></i>
      </div>
      <svg class="tide dx-desktop-decoration" viewBox="0 0 520 72" fill="none" stroke="#886121">
        <g v-for="side in [-1, 1]" :key="side" :transform="`translate(260 50) scale(${side} 1)`">
          <path d="M0 0C30 -16 68 10 109 -5S174 -36 190 -18C201 -5 181 7 174 -4C168 -14 184 -18 183 -9" />
          <path d="M21 -1C85 18 120 -5 147 -15C180 -29 191 17 226 -1C242 -9 244 -27 232 -29C219 -31 218 -15 228 -17" />
          <path d="M54 4Q93 13 133 -2T190 1Q227 19 252 -14M115 -7Q138 -32 164 -31Q133 -25 115 -7Z" opacity=".67" />
          <path
            d="M8 -7Q29 -20 56 -8Q32 -13 8 -7ZM189 -24Q214 -19 208 -44Q227 -16 189 -24Z"
            fill="#fffaf0"
            fill-opacity=".78"
          />
          <circle cx="68" cy="-7" r="1.8" />
          <circle cx="214" cy="-7" r="2.4" />
        </g>
        <path d="M260 38L267 49 260 60 253 49Z" fill="#fffaf0" />
      </svg>
      <svg ref="bell" class="bells" viewBox="0 0 52 190" fill="none" stroke="#996522" stroke-width="1.4">
        <path d="M26 0V130M26 54L33 74 26 94 19 74Z" />
        <circle v-for="y in [41, 105, 116]" :key="y" cx="26" :cy="y" r="3" fill="#fff3d2" />
        <path d="M26 123Q12 141 19 170Q26 178 33 170Q40 141 26 123ZM26 123L9 162Q26 190 43 162Z" fill="#103239bf" />
        <ellipse cx="26" cy="157" rx="5" ry="11" fill="#9ac4ae" />
      </svg>
    </div>
    <VenusInvitation v-if="overview" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue';
import VenusInvitation from './VenusInvitation.vue';
import serifUrl from './themes/fonts/venus-serif.woff2?url';
import sansUrl from './themes/fonts/venus-sans.woff2?url';

const fonts = [
  new FontFace('Venus Serif', `url("${serifUrl}")`, { weight: '200 900', display: 'swap' }),
  new FontFace('Venus Sans', `url("${sansUrl}")`, { weight: '100 900', display: 'swap' }),
];
const stage = ref<HTMLElement>();
const bell = ref<SVGElement>();
const overview = ref(false);
const activity = new AbortController();
let observer: MutationObserver;
onMounted(() => {
  for (const font of fonts) stage.value!.ownerDocument.fonts.add(font);
  const sheet = stage.value!.parentElement!.querySelector('[data-illustrated-tab]')!;
  overview.value = sheet.getAttribute('data-illustrated-tab') === 'overview';
  const postponeChime = () => {
    for (const animation of bell.value!.getAnimations()) animation.currentTime = 0;
  };
  for (const event of ['pointerdown', 'keydown', 'pointerenter']) {
    sheet.addEventListener(event, postponeChime, { signal: activity.signal });
  }
  const panels = sheet.querySelector('.illustrated-panels')!;
  observer = new MutationObserver(() => {
    overview.value = sheet.getAttribute('data-illustrated-tab') === 'overview';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    panels.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  });
  observer.observe(sheet, { attributes: true, attributeFilter: ['data-illustrated-tab'] });
});
onBeforeUnmount(() => {
  for (const font of fonts) stage.value!.ownerDocument.fonts.delete(font);
  observer.disconnect();
  activity.abort();
});
</script>

<style scoped>
.rim {
  position: absolute;
  inset: 0 var(--dx-nav-inline-size) var(--dx-nav-block-size) 0;
  z-index: 6;
  border: 1px solid #c1a47288;
  border-radius: inherit;
  overflow: hidden;
}
:global(.illustrated-v2-theme-venus:has([data-illustrated-tab='overview']) .venus-stage .rim) {
  --show-stage: block;
}
.tide,
.lights,
.foam,
.bells {
  position: absolute;
  display: var(--show-stage, none);
}
.tide {
  bottom: 0;
  right: 3.5%;
  width: 41%;
  opacity: 0.74;
}
.bells {
  top: 0;
  left: 1.2%;
  width: 1.9%;
  transform-origin: 50% 0;
  filter: drop-shadow(0 2px 3px #784c1766);
  animation: chime 13s 7s infinite;
}
.lights {
  inset: 0;
  background: conic-gradient(
    from 140deg at 48% -10%,
    transparent,
    #ffffefab 15deg,
    transparent 26deg 45deg,
    #fff6b7ab 60deg,
    transparent 73deg
  );
  animation: lights 1.4s ease-out both;
  opacity: 0;
}
.foam {
  inset: 0;
  opacity: 0.63;
  mask-image: linear-gradient(to right, black, #0003 19% 34%, black 48%, #0002 67% 85%, black);
}
.foam i {
  position: absolute;
  bottom: -40px;
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(circle at 28% 20%, white 3%, transparent 16%),
    radial-gradient(circle at 55% 46%, transparent 47%, #ffdbfcaa 61%, #7fffff91 69%, white 71%);
  border: 1px solid #fff9;
  animation: float-up linear infinite;
}
@keyframes float-up {
  0% {
    transform: translateY(0);
    opacity: 0;
  }
  15% {
    opacity: 0.48;
  }
  55% {
    transform: translate(-18px, -360px);
  }
  100% {
    transform: translate(10px, -850px);
    opacity: 0;
  }
}
@keyframes lights {
  from {
    opacity: 0.45;
    transform: scaleX(2);
  }
  to {
    opacity: 0;
    transform: scaleX(0.75);
  }
}
@keyframes chime {
  0%,
  12%,
  100% {
    transform: rotate(0);
  }
  3%,
  8% {
    transform: rotate(-11deg);
  }
  6%,
  10% {
    transform: rotate(6deg);
  }
}
</style>
