<template>
  <div class="siren-sea" :class="{ gathering }">
    <svg width="0" height="0" aria-hidden="true" class="paints">
      <defs>
        <radialGradient :id="id + 'bell'" cx=".39" cy=".23" r=".79">
          <stop stop-color="#f2fffc" stop-opacity=".92" />
          <stop offset=".27" stop-color="#7ffaff" stop-opacity=".57" />
          <stop offset=".64" stop-color="#2adce9" stop-opacity=".37" />
          <stop offset=".81" stop-color="#8beaef" stop-opacity=".8" />
          <stop offset=".94" stop-color="#f7cff3" />
          <stop offset="1" stop-color="#9bbaff" stop-opacity=".56" />
        </radialGradient>
        <linearGradient :id="id + 'veil'" x2="0" y2="1">
          <stop stop-color="#fff5fe" />
          <stop offset=".23" stop-color="#98faff" stop-opacity=".85" />
          <stop offset=".52" stop-color="#a6d9ff" stop-opacity=".37" />
          <stop offset=".76" stop-color="#f5c4ed" stop-opacity=".62" />
          <stop offset="1" stop-color="#79efff" stop-opacity="0" />
        </linearGradient>
        <path
          :id="id + 'whale'"
          d="M8 47Q9 27 52 21Q101 15 143 28L157 22L155 31Q197 45 231 29Q233 9 259 2L242 30Q260 38 266 56Q238 52 230 37Q204 56 149 59Q114 69 86 63Q104 83 132 96Q93 98 66 64Q15 65 8 47Z"
        />
      </defs>
    </svg>
    <div class="distance" aria-hidden="true">
      <svg viewBox="0 0 340 132" fill="#031e35">
        <use :href="'#' + id + 'whale'" />
        <use :href="'#' + id + 'whale'" transform="translate(178 78) scale(.48)" />
      </svg>
    </div>
    <i
      v-for="n in 32"
      :key="n"
      aria-hidden="true"
      :style="{
        left: ((n * 47) % 94) + (n % 7) + '%',
        top: ((n * 31) % 64) + '%',
        width: 1 + (n % 3) * 0.65 + 'px',
        animationDuration: 9 + (n % 10) + 's',
        animationDelay: -((n * 11) % 19) + 's',
      }"
    />
    <button
      v-for="n in 3"
      :key="n"
      class="medusa"
      :class="'j' + n"
      type="button"
      :aria-label="'轻触幻光水母 ' + n"
      @click.stop="gather"
    >
      <svg viewBox="0 0 120 192" aria-hidden="true" fill="none" stroke-linecap="round">
        <g class="roots" :stroke="'url(#' + id + 'veil)'">
          <ellipse cx="60" cy="53" rx="48" ry="12" fill="#194b87" fill-opacity=".48" />
          <path
            v-for="strand in plumes[n - 1]"
            :key="strand.x"
            class="strand"
            :d="strand.d"
            :style="strand.style"
            :opacity="strand.opacity"
            :fill="strand.width ? 'url(#' + id + 'veil)' : 'none'"
            :stroke-width="strand.width ? 0.8 : 1.35"
          />
        </g>
        <g class="mantle">
          <g class="core">
            <ellipse cx="60" cy="51" rx="34" ry="10" fill="#648bde" opacity=".55" />
            <path d="M45 51C35 36 61 39 54 51M68 50C62 35 84 39 77 52" stroke="#fce5ff" stroke-width="4" />
          </g>
          <path
            d="M9 53C8 31 28 7 59 7C91 7 111 30 111 53Q108 67 97 59Q90 71 79 62Q69 75 60 64Q50 75 41 62Q30 71 23 59Q12 67 9 53Z"
            :fill="'url(#' + id + 'bell)'"
            stroke="#d5fdff"
            stroke-width="2"
          />
          <g v-for="s in [-1, 1]" :key="s" :transform="'translate(60 0) scale(' + s + ' 1)'" stroke="#dcfaff">
            <path d="M0 10Q29 21 19 62M5 10Q44 25 37 59M0 10Q9 31 0 64" opacity=".5" />
            <path d="M0 64Q9 73 19 62Q30 71 37 59Q47 65 51 53" stroke="#fff7f2" stroke-width="2.7" />
            <path d="M0 54Q19 47 42 54M8 18Q33 28 30 48" stroke-dasharray="1 4" stroke-width="1.7" />
          </g>
          <path class="glint" d="M20 36Q28 19 46 15M51 14L55 13" stroke="#fffdfb" stroke-width="3" />
        </g>
      </svg>
    </button>
  </div>
</template>
<script setup lang="ts">
import { onUnmounted, ref, useId } from 'vue';
const id = useId();
// Back filaments, folded oral arms, then the fine filaments nearest the viewer.
const strands = [
  [19, 135, 0, 0.45],
  [79, 123, 0, 0.46],
  [45, 116, 7, 0.42],
  [71, 114, 9, 0.68],
  [34, 126, 10, 0.8],
  [57, 95, 8, 0.95],
  [96, 140, 0, 0.86],
  [29, 110, 0, 0.92],
  [68, 133, 0, 0.74],
];
const plumes = [0, 1, 2].map(jelly =>
  strands.map(([x, length, width, opacity], index) => {
    const phase = index * 2.4 + jelly * 1.8;
    // Eight wave segments share the same 24 Hz clock across all three bells.
    const steps = 11 + ((index * 7 + jelly * 3) % 9);
    const style: Record<string, string> = {
      animationDuration: steps / 3 + 's',
      animationTimingFunction: 'steps(' + steps + ')',
    };
    function contour(frame: number) {
      const angle = (frame * Math.PI) / 4 + phase;
      // The root stays attached. The current reaches the tip later and twists the ribbon edge.
      const points = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const wave = angle - t * (width ? 9 : 6);
        const center =
          x +
          t * (60 - x) * 0.28 +
          Math.sin(wave) * (width ? 13 : 18) * Math.sqrt(t) +
          12 * t * Math.sin(angle - phase - 3 * t + jelly);
        const edge = width * (1 - t) * (0.68 + 0.47 * Math.sin(wave * 2));
        const y = 51 + t * length * (1 + 0.045 * Math.cos(wave));
        return [center - edge, center + edge, y];
      });
      function curve(k: number) {
        let path = 'Q';
        for (let i = 1; i < points.length - 1; i++) {
          const a = points[i];
          const b = points[i + 1];
          const end = (axis: number) => (i === points.length - 2 ? b[axis] : (a[axis] + b[axis]) / 2);
          path += [a[k], a[2], end(k), end(2)].map(Math.round).join(' ') + ' ';
        }
        return path;
      }
      const left = 'M' + Math.round(points[0][0]) + ' 51' + curve(0);
      if (!width) return left;
      points.reverse();
      return left + curve(1) + 'Z';
    }
    for (let i = 0; i < 8; i++) style['--wave' + i] = 'path("' + contour(i) + '")';
    return { x, width, opacity, style, d: contour(0) };
  }),
);
const gathering = ref(false);
let release: number | undefined;
function gather() {
  gathering.value = true;
  window.clearTimeout(release);
  release = window.setTimeout(() => {
    gathering.value = false;
  }, 8500);
}
onUnmounted(() => window.clearTimeout(release));
</script>
<style scoped>
.siren-sea {
  position: absolute;
  inset: 11px 53% 11px 1%;
  overflow: hidden;
  border-radius: 45% 45% 3px 3px / 15% 15% 3px 3px;
  display: none;
  z-index: 5;
}
:global(
  .illustrated-v2-theme-seren:has([data-illustrated-tab='overview'] .illustrated-portrait-video.is-loaded) .siren-sea
) {
  display: block;
}
.paints,
.distance,
i,
.medusa {
  position: absolute;
}
.distance {
  inset: 0;
  mask-image: radial-gradient(ellipse 28% 29% at 50% 31%, transparent 70%, black 100%);
}
.distance svg {
  position: absolute;
  width: 50%;
  top: 9%;
  left: 100%;
  filter: blur(2.2px);
  opacity: 0;
}
i {
  background: #dafcff;
  aspect-ratio: 1;
  box-shadow: 0 0 4px #91eafa;
  border-radius: 50%;
  opacity: 0;
}
.medusa {
  pointer-events: auto;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  width: var(--size);
  aspect-ratio: 1.4;
  line-height: 0;
  touch-action: manipulation;
  border-radius: 50%;
  filter: drop-shadow(0 0 9px #3bddff87);
  opacity: var(--light);
  transition:
    left 3.7s,
    top 3.7s,
    opacity 1.3s,
    filter 1.3s;
}
.medusa:focus-visible {
  outline: 1px dashed #e8ffff;
  outline-offset: 4px;
}
.medusa svg {
  width: 100%;
  position: absolute;
  left: 0;
  top: 0;
  overflow: visible;
  transform-origin: 50% 20%;
  transform: rotate(var(--tilt));
  pointer-events: none;
}
.j1 {
  --size: 19%;
  --tilt: 22deg;
  --light: 0.9;
  --pace: 4.6s;
  left: 7%;
  top: 23%;
}
.j2 {
  --size: 14%;
  --tilt: -26deg;
  --light: 0.8;
  --pace: 3.8s;
  left: 78%;
  top: 16%;
}
.j3 {
  --size: 10%;
  --tilt: -13deg;
  --light: 0.65;
  --pace: 5.1s;
  left: 80%;
  top: 37%;
}
.gathering .j1 {
  left: 16%;
  top: 34%;
}
.gathering .j2 {
  left: 72%;
  top: 29%;
  transition-delay: 0.34s;
}
.gathering .j3 {
  left: 68%;
  top: 42%;
  transition-delay: 0.55s;
}
.gathering .medusa,
.medusa:hover {
  opacity: 1;
  filter: drop-shadow(0 0 6px #8fffff) drop-shadow(0 0 19px #5fecffb0);
}
.siren-sea:before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 44% 30% at 50% 35%, #b7ffff19, #86e9f332 61%, transparent);
  opacity: 0;
  transition: opacity 2.2s;
}
.gathering:before {
  opacity: 1;
}
@container char-info-viewer (max-width:900px) {
  i:nth-of-type(even),
  .strand:is(:nth-of-type(2), :nth-of-type(3), :nth-of-type(8), :nth-of-type(9)) {
    display: none;
  }
  .medusa {
    filter: none;
    background: radial-gradient(ellipse, #64eaff44, transparent 72%);
  }
  .gathering .medusa,
  .medusa:hover {
    filter: drop-shadow(0 0 6px #8fffff99);
  }
  .siren-sea {
    inset: 11px 10px calc(var(--dx-nav-block-size) + 10px);
  }
  .j3 {
    --size: 12%;
    left: 78%;
    top: 35%;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .distance svg {
    animation: passage 48s -3s linear infinite;
  }
  i {
    animation: snow linear infinite;
  }
  .medusa svg {
    animation: swim calc(var(--pace) * 2) ease-in-out alternate infinite;
  }
  .mantle,
  .roots {
    transform-origin: 60px 55px;
    animation: pulse var(--pace) ease-in-out infinite;
  }
  .roots {
    animation-name: contract;
  }
  .strand {
    animation-name: ripple;
    animation-iteration-count: infinite;
  }
  .core {
    animation: roll var(--pace) ease-in-out infinite alternate;
  }
  .glint {
    animation: roll var(--pace) ease-in-out infinite alternate-reverse;
  }
  @keyframes roll {
    from {
      transform: translate(-4px, 2px);
      opacity: 0.5;
    }
    to {
      transform: translate(6px, -2px);
      opacity: 1;
    }
  }
  @keyframes ripple {
    0%,
    100% {
      d: var(--wave0);
    }
    12.5% {
      d: var(--wave1);
    }
    25% {
      d: var(--wave2);
    }
    37.5% {
      d: var(--wave3);
    }
    50% {
      d: var(--wave4);
    }
    62.5% {
      d: var(--wave5);
    }
    75% {
      d: var(--wave6);
    }
    87.5% {
      d: var(--wave7);
    }
  }
  @keyframes passage {
    0% {
      transform: translateX(0);
    }
    7%,
    26% {
      opacity: 0.24;
    }
    36%,
    100% {
      transform: translate(-306%, -48%);
      opacity: 0;
    }
  }
  @keyframes snow {
    0% {
      transform: translate(0, -20px);
    }
    30% {
      opacity: 0.53;
    }
    60% {
      transform: translate(13px, 44px);
      opacity: 0.18;
    }
    100% {
      transform: translate(-7px, 105px);
      opacity: 0;
    }
  }
  @keyframes swim {
    from {
      transform: translate(-6%, 4%) rotate(var(--tilt));
    }
    to {
      transform: translate(7%, -6%) rotate(calc(var(--tilt) - 13deg));
    }
  }
  @keyframes pulse {
    0%,
    100% {
      transform: scale(1.03, 0.93);
    }
    32% {
      transform: translateY(-8px) scale(0.84, 1.1);
    }
    75% {
      transform: translateY(-3px) scale(1, 0.97);
    }
  }
  @keyframes contract {
    0%,
    100% {
      transform: scaleX(1.03);
    }
    32% {
      transform: translateY(-8px) scale(0.84, 1.04);
    }
    75% {
      transform: translateY(-3px) scaleY(0.96);
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .medusa,
  .siren-sea:before {
    transition: none;
  }
}
</style>
