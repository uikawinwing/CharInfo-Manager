<template>
  <div class="dx-decoration anastasia-dx-decoration" aria-hidden="true">
    <div class="anastasia-dx-panel-rim"></div>
    <div class="anastasia-dx-inner-frame"></div>
    <svg class="marker" viewBox="0 0 176 108" fill="none">
      <path d="M22 70L174 6L181 33L34 91L28 83Z" fill="#ffec28" opacity=".84" />
      <path d="M44 81L181 25L177 42L49 95L50 90Z" fill="#ffdf18" opacity=".72" />
      <path d="M26 77L168 19M40 87L174 35M20 68L157 11M59 94L157 54" stroke="#ffed55" stroke-width="1.6" />
      <path d="M32 89L145 43M57 76L139 41M30 74L81 52" stroke="white" opacity=".5" />
      <g transform="translate(88 60) rotate(-22)" stroke="#1e344a" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-10 -10L5 0L-10 10L-2 0ZM7 -10L23 0L7 10L15 0Z" fill="#1e344a" stroke-width="1.8" />
        <path d="M-37 -3L-13 -4M-27 1L-10 0M-49 6L-17 4" stroke-width="2" />
      </g>
    </svg>
    <svg class="tracks" viewBox="0 0 156 78" fill="#453926">
      <g
        v-for="(pose, i) in [
          'translate(132 22) rotate(-101)',
          'translate(98 49) rotate(-125) scale(-.95 .95)',
          'translate(58 34) rotate(-87)',
          'translate(22 61) rotate(-120) scale(-.9 .9)',
        ]"
        :key="pose"
        :transform="pose"
        :opacity="0.72 - i * 0.13"
      >
        <path
          d="M-4 2Q-6 -1 -1 -4Q4 -5 5 1Q2 6 -4 2M-4 -3Q-10 -12 -8 -17Q-5 -15 -4 -10L-1 -5ZM1 -5Q2 -14 9 -14Q7 -8 4 -3ZM-3 3Q-5 11 -12 9Q-9 5 -5 2ZM2 4L5 2Q12 5 10 10Q5 9 2 4"
        />
        <path d="M-8 -18L-9 -22L-10 -18M10 -14L13 -18L9 -16M-12 9L-16 11L-12 11M10 11L14 13L12 10" />
        <path d="M-6 -7L-2 -8M3 -6L6 -4M-8 6L-5 8M4 10L9 8" stroke="#fff9eb" opacity=".65" />
      </g>
    </svg>
    <svg class="grease" viewBox="0 0 260 230" fill="#382a1e" aria-hidden="true">
      <g transform="rotate(-29 66 160)" stroke="#37291f" fill="none">
        <ellipse
          v-for="n in 17"
          :key="n"
          cx="66"
          cy="160"
          :rx="n * 2.1"
          :ry="n * 2.9"
          :stroke-dasharray="n * 4 + ' 2 3 1 7 1'"
          :stroke-width="n % 3 === 0 ? 2 : 1.4"
        />
        <path d="M50 111Q97 79 103 160T75 212" stroke-width="7" opacity=".4" />
      </g>
      <path d="M8 125L48 190L19 162L74 235H0ZM6 80L22 131L40 163L1 119ZM52 220L146 204L98 219L206 213L144 227H36" />
      <path d="M0 94L46 175M24 191L130 163M0 126L52 216" stroke="#573913" stroke-width="7" opacity=".4" />
      <circle
        v-for="(p, i) in [
          [39, 109, 6],
          [57, 79, 2],
          [19, 36, 4],
          [21, 88, 3],
          [90, 93, 2],
          [14, 51, 1.4],
          [123, 187, 3],
          [162, 191, 6],
          [173, 179, 2],
          [152, 173, 1.4],
          [189, 199, 2],
          [144, 203, 4],
          [172, 204, 1],
          [127, 153, 1],
        ]"
        :key="i"
        :cx="p[0]"
        :cy="p[1]"
        :r="p[2]"
      />
    </svg>
    <div class="anastasia-dx-blueprint-grid dx-desktop-decoration dx-data-decoration"></div>
    <svg
      v-for="corner in ['tl', 'tr', 'bl', 'br']"
      :key="corner"
      class="dx-corner anastasia-dx-corner"
      :class="corner"
      viewBox="0 0 48 48"
      fill="none"
    >
      <path d="M2 44V14L14 2H44" stroke="currentColor" stroke-width="2" />
      <path d="M7 38V17L17 7H38" stroke="currentColor" stroke-width="1" stroke-opacity=".7" />
      <rect x="11" y="11" width="5" height="5" transform="rotate(45 13.5 13.5)" fill="#38bdf8" />
    </svg>
    <div class="anastasia-dx-portrait-fx dx-desktop-decoration dx-portrait-fx">
      <span class="anastasia-dx-mote m1"></span>
      <span class="anastasia-dx-mote m2"></span>
      <span class="anastasia-dx-mote m3"></span>
      <span class="anastasia-dx-mote m4"></span>
      <span class="anastasia-dx-mote m5"></span>
    </div>
    <div class="dx-crest anastasia-dx-crest"><i></i><span>SOLENTIS NAVAL ACADEMY</span></div>
  </div>
</template>

<style scoped>
.marker,
.tracks,
.grease {
  position: absolute;
  z-index: 13;
  pointer-events: none;
  mix-blend-mode: multiply;
}
.marker {
  width: clamp(104px, 13%, 152px);
  right: var(--dx-nav-inline-size);
  top: 0;
}
.tracks {
  display: none;
  width: clamp(108px, 12%, 140px);
  top: 10px;
  right: calc(var(--dx-nav-inline-size) + 15px);
}
:global(.illustrated-v2-theme-anastasia:has([data-illustrated-tab='profile']) .anastasia-dx-decoration .tracks) {
  display: block;
}
:global(.illustrated-v2-theme-anastasia:has([data-illustrated-tab='holdings']) .anastasia-dx-decoration .tracks) {
  display: block;
  width: 82px;
  top: 6px;
  right: calc(var(--dx-nav-inline-size) + 42px);
  transform: scaleX(-1);
  opacity: 0.8;
}
.grease {
  width: clamp(108px, 16%, 195px);
  left: 46%;
  bottom: var(--dx-nav-block-size);
  opacity: 0.43;
}
:global(
  .illustrated-v2-surface:has([data-illustrated-tab]:not([data-illustrated-tab='overview']))
    .anastasia-dx-decoration
    :is(.marker, .grease)
) {
  display: none;
}
@container char-info-viewer (max-width:900px) {
  .grease {
    left: -16px;
    opacity: 0.28;
  }
}
.anastasia-dx-panel-rim {
  position: absolute;
  inset: 0 var(--dx-nav-inline-size) var(--dx-nav-block-size) 0;
  z-index: 9;
  border: 1px solid rgba(197, 155, 67, 0.48);
  border-radius: 16px;
  box-shadow:
    inset 0 0 0 1px rgba(197, 155, 67, 0.42),
    inset 0 0 0 5px rgba(12, 35, 60, 0.85),
    inset 0 0 0 6px rgba(197, 155, 67, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
}

.anastasia-dx-inner-frame {
  position: absolute;
  inset: 8px calc(var(--dx-nav-inline-size) + 8px) calc(var(--dx-nav-block-size) + 8px) 8px;
  z-index: 9;
  border: 1px solid rgba(197, 155, 67, 0.52);
  border-radius: 11px;
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.75),
    inset 0 0 0 3px rgba(15, 56, 92, 0.14),
    inset 0 0 32px rgba(15, 56, 92, 0.06);
}

.anastasia-dx-blueprint-grid {
  position: absolute;
  inset: 0 84px 0 45%;
  z-index: 0;
  background-image:
    linear-gradient(rgba(15, 56, 92, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 56, 92, 0.05) 1px, transparent 1px),
    linear-gradient(rgba(15, 56, 92, 0.024) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 56, 92, 0.024) 1px, transparent 1px),
    radial-gradient(circle at 50% 42%, rgba(197, 155, 67, 0.08) 0%, transparent 62%);
  background-size:
    80px 80px,
    80px 80px,
    16px 16px,
    16px 16px,
    100% 100%;
  background-position: center;
  opacity: 0.85;
}

.anastasia-dx-corner {
  color: #c59b43;
  filter: drop-shadow(0 2px 4px rgba(10, 30, 52, 0.35));
}
.anastasia-dx-portrait-fx {
  position: absolute;
  inset: 16px auto 16px 16px;
  z-index: 5;
  width: 42.5%;
  overflow: hidden;
}
.anastasia-dx-mote {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, #fff 0%, #56ccf2 55%, rgba(56, 189, 248, 0) 100%);
  box-shadow:
    0 0 12px #38bdf8,
    0 0 22px rgba(56, 189, 248, 0.6);
  animation: anastasia-mote-float 5.5s ease-in-out infinite alternate;
}
.m1 {
  width: 10px;
  height: 10px;
  left: 18%;
  bottom: 32%;
  animation-delay: -0.5s;
}
.m2 {
  width: 7px;
  height: 7px;
  left: 26%;
  bottom: 38%;
  animation-delay: -2.1s;
}
.m3 {
  width: 12px;
  height: 12px;
  left: 14%;
  bottom: 26%;
  animation-delay: -3.4s;
}
.m4 {
  width: 6px;
  height: 6px;
  right: 16%;
  top: 24%;
  animation-delay: -1.8s;
}
.m5 {
  width: 8px;
  height: 8px;
  left: 34%;
  bottom: 29%;
  animation-delay: -4.2s;
}
.anastasia-dx-crest {
  border: 1px solid rgba(197, 155, 67, 0.45);
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.78), rgba(245, 238, 220, 0.82));
  color: #103252;
  font-family: Georgia, 'Noto Serif SC', serif;
}
.anastasia-dx-crest i {
  background: #a82e3e;
  border: 1px solid #c59b43;
  transform: rotate(45deg);
}

@keyframes anastasia-mote-float {
  from {
    transform: translateY(0) scale(0.9);
    opacity: 0.55;
  }
  to {
    transform: translateY(-12px) scale(1.15);
    opacity: 0.95;
  }
}
</style>
