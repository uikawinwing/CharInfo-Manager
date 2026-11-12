<template>
  <div class="dx-decoration iris-dx-decoration" aria-hidden="true">
    <div class="iris-dx-panel-rim"></div>
    <div class="iris-dx-inner-frame"></div>
    <div class="iris-dx-data-pattern dx-desktop-decoration dx-data-decoration"></div>
    <div class="iris-v2-portrait-bubbles dx-portrait-fx">
      <span class="iris-v2-bubble bubble-one"></span>
      <span class="iris-v2-bubble bubble-two"></span>
      <span class="iris-v2-bubble bubble-three"></span>
      <span class="iris-v2-bubble bubble-four"></span>
      <span class="iris-v2-bubble bubble-five"></span>
      <span class="iris-v2-toy-node toy-one"></span>
      <span class="iris-v2-toy-node toy-two"></span>
    </div>
    <div class="iris-v2-jellyfish dx-desktop-decoration dx-portrait-fx">
      <span class="iris-v2-jellyfish-dome"></span>
      <span class="iris-v2-jellyfish-tentacles"><i></i><i></i><i></i></span>
    </div>
    <div class="iris-v2-dream-dice dx-desktop-decoration"><i></i><i></i><i></i><i></i></div>
    <div class="iris-dx-dream-backdrop">
      <span class="iris-dx-ambient-bubble b1"></span>
      <span class="iris-dx-ambient-bubble b2"></span>
      <span class="iris-dx-ambient-bubble b3"></span>
      <svg class="iris-dx-wrench-charm" viewBox="0 0 100 100" fill="none">
        <path
          d="M68 18C57 18 48 27 48 38C48 41 49 44 50 47L20 77C16 81 16 87 20 91C24 95 30 95 34 91L64 61C67 62 70 63 73 63C84 63 93 54 93 43C93 39 92 36 90 33L78 45L68 42L65 32L77 20C74 19 71 18 68 18Z"
          stroke="#7258ba"
          stroke-width="3.5"
          fill="rgba(169, 140, 232, .18)"
          stroke-linejoin="round"
        />
        <circle cx="27" cy="84" r="4" fill="#f078a6" />
      </svg>
    </div>
    <svg
      v-for="corner in ['tl', 'tr', 'bl', 'br']"
      :key="corner"
      class="dx-corner iris-dx-corner"
      :class="corner"
      viewBox="0 0 48 48"
      fill="none"
    >
      <path d="M3 42V16C3 8.82 8.82 3 16 3H42" stroke="#1cb5a3" stroke-width="2.5" stroke-linecap="round" />
      <path
        d="M9 36V18C9 13.03 13.03 9 18 9H36"
        stroke="#a98ce8"
        stroke-width="1.5"
        stroke-dasharray="4 3"
        stroke-linecap="round"
      />
      <circle cx="15" cy="15" r="4" fill="#f078a6" />
    </svg>
    <span class="iris-dx-sparkle s1">✦</span>
    <span class="iris-dx-sparkle s2">✧</span>
    <span class="iris-dx-sparkle s3 dx-desktop-decoration">✦</span>
    <span class="iris-dx-sparkle s4">★</span>
    <div class="dx-crest iris-dx-crest"><i></i><span>SERELIA SKY-CANOPY · DREAM WEAVER</span></div>
  </div>
</template>

<style scoped>
.iris-dx-panel-rim {
  position: absolute;
  inset: 0 var(--dx-nav-inline-size) var(--dx-nav-block-size) 0;
  z-index: 9;
  border: 1px solid rgba(118, 73, 217, 0.45);
  border-radius: 16px;
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.92),
    inset 0 0 0 5px rgba(131, 220, 203, 0.85),
    inset 0 0 0 7px rgba(169, 140, 232, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.98);
}

.iris-dx-inner-frame {
  position: absolute;
  inset: 8px calc(var(--dx-nav-inline-size) + 8px) calc(var(--dx-nav-block-size) + 8px) 8px;
  z-index: 9;
  border: 1.5px dashed rgba(139, 98, 232, 0.45);
  border-radius: 12px;
  box-shadow:
    inset 0 0 0 1px rgba(131, 220, 203, 0.48),
    inset 0 0 0 4px rgba(169, 140, 232, 0.14),
    inset 0 0 0 2px rgba(255, 255, 255, 0.82),
    inset 0 0 28px rgba(131, 220, 203, 0.16);
}

.iris-dx-data-pattern {
  position: absolute;
  inset: 0 84px 0 45%;
  z-index: 0;
  background-image:
    radial-gradient(circle at 15% 16%, rgba(240, 120, 166, 0.14) 0 3px, transparent 4px),
    radial-gradient(circle at 82% 23%, rgba(169, 140, 232, 0.15) 0 4px, transparent 5px),
    radial-gradient(circle at 62% 78%, rgba(66, 169, 150, 0.12) 0 5px, transparent 6px),
    radial-gradient(circle at 34% 55%, transparent 0 19px, rgba(114, 88, 186, 0.08) 20px 21px, transparent 22px);
  background-size:
    88px 88px,
    126px 126px,
    148px 148px,
    180px 180px;
  opacity: 0.6;
}

.iris-v2-portrait-bubbles {
  position: absolute;
  inset: 2.1% auto 2.1% 1.3%;
  width: 42.4%;
  overflow: hidden;
  border-radius: 10px;
  z-index: 8;
}

.iris-v2-bubble {
  position: absolute;
  width: var(--iris-bubble-size);
  aspect-ratio: 1;
  border: 1.5px solid rgba(255, 255, 255, 0.92);
  border-radius: 50%;
  background: radial-gradient(
    circle at 30% 28%,
    rgba(255, 255, 255, 0.72),
    rgba(131, 220, 203, 0.22) 48%,
    rgba(240, 120, 166, 0.28) 85%,
    rgba(169, 140, 232, 0.38) 100%
  );
  box-shadow:
    inset -3px -4px 10px rgba(169, 140, 232, 0.35),
    0 4px 12px rgba(66, 169, 150, 0.22);
  animation: iris-bubble-float 5.8s ease-in-out infinite alternate;
}

.iris-v2-bubble::after {
  content: '';
  position: absolute;
  top: 20%;
  left: 22%;
  width: 22%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.76);
}

.bubble-one {
  top: 5%;
  left: 7%;
  --iris-bubble-size: 24px;
  animation-delay: -1.2s;
}
.bubble-two {
  top: 12%;
  left: 16%;
  --iris-bubble-size: 50px;
  animation-delay: -3.8s;
}
.bubble-three {
  top: 18%;
  right: 5%;
  --iris-bubble-size: 32px;
  animation-delay: -2.4s;
}
.bubble-four {
  right: 10%;
  bottom: 20%;
  --iris-bubble-size: 55px;
  animation-delay: -4.7s;
}
.bubble-five {
  bottom: 10%;
  left: 9%;
  --iris-bubble-size: 27px;
  animation-delay: -0.6s;
}

.iris-v2-toy-node {
  position: absolute;
  width: 14px;
  aspect-ratio: 1;
  border: 2px solid #f7fbfa;
  border-radius: 4px;
  background: #f078a6;
  box-shadow: 0 2px 6px rgba(23, 50, 74, 0.24);
}
.toy-one {
  top: 14px;
  left: 14px;
  transform: rotate(15deg);
}
.toy-two {
  right: 14px;
  bottom: 14px;
  background: #a98ce8;
  transform: rotate(34deg);
}

.iris-v2-jellyfish {
  position: absolute;
  top: 14px;
  left: 46.5%;
  z-index: 8;
  width: 66px;
  height: 72px;
  color: #7258ba;
  opacity: 0.72;
  transform: scale(0.82);
  transform-origin: top left;
  filter: drop-shadow(0 6px 12px rgba(114, 88, 186, 0.22)) drop-shadow(0 0 10px rgba(131, 220, 203, 0.4));
  animation: iris-jellyfish-bob 4.8s ease-in-out infinite alternate;
}
.iris-v2-jellyfish-dome {
  position: absolute;
  top: 5px;
  left: 8px;
  width: 50px;
  height: 33px;
  border: 2px solid currentColor;
  border-bottom: 0;
  border-radius: 28px 28px 10px 10px;
  background: rgba(169, 140, 232, 0.18);
  box-shadow: inset 7px 5px 0 rgba(255, 255, 255, 0.42);
}
.iris-v2-jellyfish-dome::after {
  content: '';
  position: absolute;
  top: 8px;
  right: 10px;
  width: 8px;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #f078a6;
}
.iris-v2-jellyfish-tentacles {
  position: absolute;
  top: 34px;
  left: 13px;
  display: flex;
  gap: 7px;
}
.iris-v2-jellyfish-tentacles i {
  display: block;
  width: 7px;
  height: 24px;
  border-left: 2px solid currentColor;
  border-radius: 50%;
}
.iris-v2-jellyfish-tentacles i:nth-child(1) {
  transform: rotate(9deg);
}
.iris-v2-jellyfish-tentacles i:nth-child(2) {
  transform: rotate(-8deg);
}
.iris-v2-jellyfish-tentacles i:nth-child(3) {
  transform: rotate(11deg);
}

.iris-v2-dream-dice {
  position: absolute;
  top: 18px;
  right: 102px;
  z-index: 8;
  display: grid;
  grid-template-columns: repeat(2, 18px);
  gap: 6px;
  transform: rotate(8deg);
  opacity: 0.78;
}
.iris-v2-dream-dice i {
  width: 18px;
  aspect-ratio: 1;
  border: 2px solid #42a996;
  border-radius: 5px;
  background: #f7fbfa;
  box-shadow: 2px 2px 0 rgba(169, 140, 232, 0.28);
}
.iris-v2-dream-dice i:nth-child(2),
.iris-v2-dream-dice i:nth-child(3) {
  border-color: #be4f79;
  background: #fbe7ef;
}

.iris-dx-dream-backdrop {
  position: absolute;
  inset: 0 84px 0 45%;
  z-index: 1;
  overflow: hidden;
}
.iris-dx-ambient-bubble {
  position: absolute;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  background: radial-gradient(
    circle at 30% 30%,
    rgba(255, 255, 255, 0.82) 0%,
    rgba(131, 220, 203, 0.18) 48%,
    rgba(240, 120, 166, 0.16) 78%,
    rgba(169, 140, 232, 0.28) 100%
  );
  box-shadow:
    inset -4px -6px 14px rgba(169, 140, 232, 0.22),
    0 8px 24px rgba(66, 169, 150, 0.1);
  animation: iris-ambient-float 7s ease-in-out infinite alternate;
}
.iris-dx-ambient-bubble::after {
  content: '';
  position: absolute;
  top: 18%;
  left: 20%;
  width: 24%;
  height: 16%;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.88);
  transform: rotate(-32deg);
}
.b1 {
  width: 104px;
  height: 104px;
  right: 5%;
  bottom: 9%;
  opacity: 0.45;
  animation-delay: -1.2s;
}
.b2 {
  width: 58px;
  height: 58px;
  left: 6%;
  bottom: 14%;
  opacity: 0.5;
  animation-delay: -3.6s;
}
.b3 {
  width: 34px;
  height: 34px;
  right: 18%;
  bottom: 22%;
  opacity: 0.55;
  animation-delay: -5.1s;
}
.iris-dx-wrench-charm {
  position: absolute;
  left: 7%;
  bottom: 6%;
  width: 72px;
  height: 72px;
  opacity: 0.18;
  transform: rotate(-18deg);
  filter: drop-shadow(0 4px 10px rgba(114, 88, 186, 0.18));
}
.iris-dx-corner {
  filter: drop-shadow(0 2px 6px rgba(114, 88, 186, 0.25));
}
.iris-dx-sparkle {
  position: absolute;
  z-index: 6;
  color: #ffe680;
  font-size: 16px;
  line-height: 1;
  text-shadow:
    0 0 10px #ff9ec4,
    0 0 18px #7ce8d8;
  animation: iris-sparkle-twinkle 3.2s ease-in-out infinite alternate;
}
.s1 {
  top: 14%;
  left: 41%;
  animation-delay: -0.4s;
}
.s2 {
  top: 68%;
  left: 6%;
  animation-delay: -1.7s;
  font-size: 13px;
}
.s3 {
  top: 22%;
  right: 13%;
  animation-delay: -2.5s;
  font-size: 14px;
}
.s4 {
  bottom: 16%;
  left: 38%;
  animation-delay: -1.1s;
  font-size: 18px;
}
.iris-dx-crest {
  border: 1px solid rgba(139, 98, 232, 0.45);
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.78), rgba(242, 235, 255, 0.82));
  color: #48288a;
}
.iris-dx-crest i {
  border-radius: 50%;
  background: linear-gradient(135deg, #ff7eb3, #7ce8d8);
}

@container char-info-viewer (max-width: 900px) {
  .iris-v2-portrait-bubbles {
    inset: 1.8% 3.2%;
    width: auto;
  }
  .toy-two {
    bottom: 72px;
  }
  .bubble-two {
    --iris-bubble-size: 38px;
  }
  .bubble-four {
    --iris-bubble-size: 44px;
  }
  .iris-dx-dream-backdrop {
    inset: 0;
  }
}

@keyframes iris-bubble-float {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(-7px);
  }
}
@keyframes iris-jellyfish-bob {
  from {
    transform: scale(0.82) translateY(0) rotate(-1deg);
  }
  to {
    transform: scale(0.82) translateY(6px) rotate(2deg);
  }
}
@keyframes iris-ambient-float {
  from {
    transform: translateY(0) scale(1);
  }
  to {
    transform: translateY(-10px) scale(1.04);
  }
}
@keyframes iris-sparkle-twinkle {
  from {
    transform: scale(0.75) rotate(-12deg);
    opacity: 0.55;
  }
  to {
    transform: scale(1.2) rotate(12deg);
    opacity: 1;
  }
}
</style>
