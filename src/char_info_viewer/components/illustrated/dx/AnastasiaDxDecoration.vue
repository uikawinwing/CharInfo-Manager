<template>
  <div class="dx-decoration anastasia-dx-decoration" aria-hidden="true">
    <div class="anastasia-dx-panel-rim"></div>
    <div class="anastasia-dx-inner-frame"></div>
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
    <div class="dx-crest anastasia-dx-crest"><i></i><span>VALERIUS NAVAL ENGINEERING</span></div>
  </div>
</template>

<style scoped>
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
