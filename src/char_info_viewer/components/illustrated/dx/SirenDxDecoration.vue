<template>
  <div class="dx-decoration" :style="{ '--fin-prism': 'url(#' + prism + ')' }">
    <SirenSea v-if="!performanceMode" />
    <div class="surface"></div>
    <div v-if="!performanceMode" class="drift">
      <i
        v-for="([left, size, duration, delay], index) in bubbles"
        :key="index"
        :style="{
          left: left + '%',
          width: size + 'px',
          animationDuration: duration + 's',
          animationDelay: -delay + 's',
        }"
      ></i>
    </div>
    <svg aria-hidden="true" class="fracture" viewBox="0 0 146 113" fill="none">
      <defs>
        <linearGradient :id="prism" x1="0" y1="1" x2="1" y2="0">
          <stop stop-color="#86cdd7" stop-opacity=".12" />
          <stop offset=".3" stop-color="#93dbe0" />
          <stop offset=".52" stop-color="#b2b5e2" />
          <stop offset=".7" stop-color="#e3afc6" />
          <stop offset=".86" stop-color="#a9d9e1" />
          <stop offset="1" stop-color="#869acf" stop-opacity=".4" />
        </linearGradient>
      </defs>
      <path
        class="seam"
        opacity=".58"
        d="M146 48L119 40 102 46 94 31 67 35 49 26 28 29 0 18M67 35L59 62 38 57 22 64 4 61M49 26L55 13 43 0M89 19L95 0M36 89L17 95M90 72L109 58 129 69 146 65M129 69L126 91 138 105M111 76L97 90 92 110"
      />
      <path
        class="seam"
        d="M124 0L115 22 94 31 77 57 59 62 36 89M146 17L115 22 119 40 109 58 111 76M94 31L89 19 64 10M77 57L90 72 86 91"
      />
      <path
        d="M116 24L119 40 99 33ZM74 56L59 61 67 53ZM100 27L114 20 122 3Z"
        class="facet"
        stroke="none"
        opacity=".46"
      />
      <path d="M64 69L53 83 56 73ZM96 79L93 90 99 86ZM39 75L32 79 36 72Z" class="facet" stroke="none" opacity=".72" />
      <path class="signal" d="M90 22h43v1H90zM107 25h34v2h-34zM82 32h31v1H82zM56 59h32v1H56zM65 62h13v2H65z" />
    </svg>
    <svg aria-hidden="true" class="chips" viewBox="0 0 94 88" fill="none">
      <path
        class="seam"
        opacity=".62"
        d="M94 17L83 27 80 44 76 55 91 69 94 81M83 27L68 22 54 32 47 54 23 40 4 44M55 60L50 73 29 78 17 88M69 76L50 73 47 88M80 44L65 37 54 32M29 57L21 69 0 72"
      />
      <path class="seam" d="M94 39L76 55 69 76 47 88M76 55L55 60 47 54 29 57M69 76L80 81 85 88" />
      <path d="M74 57L63 68 55 61ZM61 71L66 78 52 84ZM37 69L24 74 31 68Z" class="facet" stroke="none" opacity=".48" />
      <path class="signal" d="M58 54h31v1H58zM46 57h36v2H46zM34 69h26v1H34zM62 76h16v1H62z" />
    </svg>
  </div>
</template>
<script setup lang="ts">
import { useId } from 'vue';
import SirenSea from './SirenSea.vue';
defineProps<{ performanceMode: boolean }>();
const prism = useId();
const bubbles = [
  [10, 13, 12, 5],
  [13, 5, 12, 4.3],
  [20, 8, 14, 12],
  [24, 5, 11, 2],
  [7, 6, 15, 11],
  [84, 11, 13, 8],
  [87, 4, 13, 7.2],
  [91, 15, 16, 4],
  [80, 6, 12, 0],
  [76, 5, 14, 11],
  [17, 4, 10, 6],
  [88, 7, 15, 14],
];
</script>
<style scoped>
.drift {
  display: none;
  position: absolute;
  inset: 13px 53% 0 1%;
  z-index: 3;
  overflow: hidden;
  border-radius: 45% 45% 0 0 / 15% 15% 0 0;
}
@container char-info-viewer (max-width: 900px) {
  .drift i:nth-child(even) {
    display: none;
  }
  .drift {
    inset: 13px 10px var(--dx-nav-block-size) 10px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  :global(
    .illustrated-v2-theme-seren:has([data-illustrated-tab='overview'] .illustrated-portrait-video.is-loaded) .drift
  ) {
    display: block;
  }
  .drift i {
    position: absolute;
    top: 0;
    aspect-ratio: 1;
    border-radius: 50%;
    background:
      radial-gradient(ellipse at 29% 20%, #f8ffff 4%, transparent 19%),
      radial-gradient(circle at 73% 78%, #a9e4ff99, transparent 21%),
      radial-gradient(circle, transparent 48%, #a6f3ff66 64%, #ecfeff33 68%, transparent 72%);
    animation: siren-rise linear infinite;
  }
  @keyframes siren-rise {
    0% {
      top: 62%;
      transform: scale(0.7);
      opacity: 0;
    }
    18% {
      opacity: 0.48;
    }
    30% {
      transform: translateX(11px) scale(0.82);
    }
    63% {
      transform: translateX(-8px) scale(0.96);
    }
    78% {
      opacity: 0.38;
    }
    100% {
      top: 0;
      transform: translateX(6px) scale(1.12);
      opacity: 0;
    }
  }
}
.surface {
  position: absolute;
  inset: 0 var(--dx-nav-inline-size) 0 0;
  z-index: 3;
  overflow: hidden;
}
.surface::before {
  content: '';
  position: absolute;
  inset: 0 -12% 62%;
  background:
    radial-gradient(ellipse 36% 10% at 48% -2%, #fff9dc77, transparent),
    conic-gradient(
      from 145deg at 47% -36%,
      transparent,
      #acecf922 8deg,
      transparent 10deg 24deg,
      #d6f9ff30 27deg,
      transparent 32deg 45deg,
      #adeaff1c 53deg,
      transparent 60deg
    );
  mask-image: linear-gradient(black, transparent 92%);
}
@media (prefers-reduced-motion: no-preference) {
  .surface::before {
    animation: surface-swell 8s ease-in-out infinite alternate;
  }
  @keyframes surface-swell {
    from {
      transform: translateX(-6%) skewX(-5deg);
      opacity: 0.52;
    }
    to {
      transform: translateX(6%) skewX(5deg);
      opacity: 0.95;
    }
  }
}
svg {
  position: absolute;
  bottom: var(--dx-nav-block-size);
  z-index: 4;
  opacity: 0.085;
  transition: opacity 2s;
}
.dx-decoration:has(.gathering) svg {
  opacity: 0.012;
}
.seam {
  stroke: var(--fin-prism);
  stroke-width: 0.85;
  vector-effect: non-scaling-stroke;
}
.facet,
.signal {
  fill: var(--fin-prism);
  fill-opacity: 0.45;
}
.signal {
  opacity: 0.32;
}
@media (prefers-reduced-motion: no-preference) {
  .signal {
    animation: signal-slip 11s steps(1) infinite;
  }
  .chips .signal {
    animation-delay: -4s;
  }
  @keyframes signal-slip {
    36% {
      transform: translateX(-4px);
      opacity: 0.75;
    }
    37% {
      transform: translateX(2px);
      opacity: 0.5;
    }
    39%,
    100% {
      transform: none;
      opacity: 0.32;
    }
  }
}
.fracture {
  right: var(--dx-nav-inline-size);
  transform: scaleY(-1);
  width: clamp(158px, 30%, 340px);
  mask-image: radial-gradient(ellipse at right top, black 18%, transparent 91%);
}
.chips {
  left: 0;
  transform: scaleX(-1);
  width: clamp(126px, 22%, 252px);
  mask-image: radial-gradient(ellipse at right bottom, black 18%, transparent 93%);
}
</style>
