<template>
  <div class="stage-pass" :class="{ open: page !== 0 }" @keydown.esc="close">
    <div v-if="page" class="spotlight" aria-hidden="true">
      <i
        v-for="n in 15"
        :key="n"
        :style="{ left: ((n * 37) % 94) + 3 + '%', top: ((n * 17) % 64) + 30 + '%', animationDelay: n * 0.065 + 's' }"
      />
    </div>
    <button
      ref="ticket"
      class="ticket"
      type="button"
      :aria-expanded="!!page"
      aria-label="打开维纳丝的亲签共演券"
      @click="toggle"
    >
      <span class="stub">
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M32 55Q4 41 4 20Q7 13 14 17Q14 8 24 12Q32 1 40 12Q50 8 50 17Q57 13 60 20Q60 41 32 55Z" />
          <path d="M14 17L32 53L50 17M24 12L32 53L40 12M5 22L32 53L59 22M21 57L32 49L43 57Z" />
          <circle cx="32" cy="42" r="7" fill="#fffbdf" />
        </svg>
      </span>
      <span class="voucher">
        <span class="caption">皇家共演券<small>煌海梦幻大剧场</small></span>
        <svg
          class="signature"
          viewBox="0 0 180 88"
          fill="none"
          stroke="currentColor"
          stroke-width="3.3"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-label="Venus"
        >
          <path
            d="M4 37C-2 15 32 2 31 19L23 71C53 33 85 -6 89 6C93 19 49 39 24 48M48 57C73 51 78 34 65 41S39 79 80 47L87 40L77 61Q111 24 99 45T116 40Q97 76 135 38Q110 77 152 32C135 43 164 55 137 60Q124 58 163 48"
          />
          <path
            stroke-width="1.7"
            d="M9 85Q77 62 173 60Q129 63 73 80M157 19L160 28L170 29L161 33L159 42L156 33L148 31L156 28Z"
          />
        </svg>
      </span>
    </button>
    <section v-if="page" class="letter" aria-label="维纳丝的邀请函">
      <button ref="dismiss" type="button" class="close" aria-label="收起邀请函" @click="close">×</button>
      <div :key="page" class="paper" :class="{ debut: !flipped }" aria-live="polite">
        <template v-if="page === 1">
          <small>煌海梦幻大剧场</small>
          <h2>终极共演邀请函</h2>
          <div class="seat">与本王同台</div>
          <p>
            <span>第一束光，给你。</span><br /><span>拿出最得意的那一招，</span><br /><span
              >让全场忘了本王还在台上！</span
            >
          </p>
          <em>“ Sopraffino！ ”</em>
        </template>
        <template v-else>
          <small>维纳丝的诗稿 · 第七次修改</small>
          <h2>致今夜的对手</h2>
          <p>月亮落进海里，<br />珍珠落进杯里，<br />你的眼睛像……<br />两颗剥了皮的荔枝。</p>
          <em>……不许念出声！</em>
        </template>
      </div>
      <button type="button" class="turn" @click="flip">
        {{ page === 1 ? '翻到背面' : '翻回正面' }} ⤾
      </button>
    </section>
  </div>
</template>
<script setup lang="ts">
import { nextTick, ref } from 'vue';
const page = ref(0);
const flipped = ref(false);
function flip() {
  flipped.value = true;
  page.value = page.value === 1 ? 2 : 1;
}
const ticket = ref<HTMLButtonElement>();
const dismiss = ref<HTMLButtonElement>();
async function toggle() {
  if (page.value) return close();
  flipped.value = false;
  page.value = 1;
  await nextTick();
  dismiss.value?.focus({ preventScroll: true });
}
async function close() {
  page.value = 0;
  await nextTick();
  ticket.value?.focus({ preventScroll: true });
}
</script>
<style scoped>
.stage-pass {
  position: absolute;
  inset: 0 52.5% var(--dx-nav-block-size) 0;
  z-index: 8;
  container-type: inline-size;
  font-family: Georgia, 'Venus Serif', 'Noto Serif SC', serif;
  color: #164e48;
}
button {
  cursor: pointer;
  color: inherit;
  background: none;
  border: none;
  font: inherit;
  padding: 0;
  pointer-events: auto;
}
.ticket {
  display: flex;
  align-items: stretch;
  position: absolute;
  bottom: 7%;
  right: 5%;
  width: 51%;
  aspect-ratio: 3.25;
  transform: rotate(-7deg);
  filter: drop-shadow(1px 5px 5px #32170054);
}
.voucher,
.stub {
  position: relative;
  --edge: 100%;
  mask:
    radial-gradient(circle at var(--edge) 50%, transparent 1.55cqw, #000 1.7cqw),
    radial-gradient(circle at calc(100% - var(--edge)) 50%, transparent 0.36cqw, #000 0.44cqw) 0 0/100% 10%;
  mask-composite: intersect;
}
.voucher {
  display: flex;
  width: 77%;
  background: linear-gradient(115deg, #ffe9b8, #fffdf2 55%, #f9edce);
  transform-origin: left bottom;
}
.stub:before,
.voucher:before,
.letter:before {
  content: '';
  position: absolute;
  inset: 4px;
  border: 1px solid #bf9345;
  outline: 1px solid #be985477;
  outline-offset: 2px;
  pointer-events: none;
}
.stub {
  --edge: 0%;
  transform-origin: right bottom;
  width: 23%;
  display: grid;
  place-items: center;
  background: linear-gradient(130deg, #27786a, #073e3a);
  color: #f9dd95;
}
.stub svg {
  width: 70%;
}
.caption {
  align-self: center;
  padding-left: 2.1cqw;
  letter-spacing: 0.08em;
  font-weight: 700;
  font-size: 3.45cqw;
  line-height: 1.65;
}
.caption small {
  display: block;
  font-size: 1.94cqw;
  letter-spacing: 0.1em;
  color: #895819;
}
.signature {
  position: absolute;
  width: 45%;
  right: 1%;
  top: 23%;
  transform: rotate(-12deg);
  color: #ad631c;
}
.ticket:focus-visible {
  outline: 2px solid #ffd884;
  outline-offset: 4px;
}
.ticket:not([aria-expanded='true']):hover {
  transform: rotate(-4deg) translateY(-4%);
}
.open .ticket {
  visibility: hidden;
}
.letter {
  position: absolute;
  bottom: 12%;
  left: 9%;
  width: 82%;
  box-sizing: border-box;
  text-align: center;
  background:
    radial-gradient(ellipse at 50% 100%, #b4e0d29c, transparent 44%),
    linear-gradient(120deg, #fff3d7, #fffef6 42%, #fff6df);
  box-shadow:
    0 12px 35px #082e33aa,
    inset 0 0 0 2px #976229;
  pointer-events: auto;
  padding: 6cqw 4cqw 4cqw;
  font-size: clamp(14px, 3.4cqw, 19px);
  line-height: 1.7;
}
.letter:before {
  inset: 9px;
}
.letter small {
  font-size: 0.78em;
  letter-spacing: 0.25em;
}
h2 {
  color: #975617;
  font-size: 1.55em;
  letter-spacing: 0.11em;
  margin: 0.12em auto 0.3em;
}
.seat {
  display: inline-block;
  padding: 0.15em 1em;
  border-block: 1px solid #b98e45;
  color: #865216;
  font-weight: 700;
}
p {
  margin: 0.7em auto;
}
em {
  color: #a0551c;
  font:
    italic bold 1.15em Georgia,
    'KaiTi',
    serif;
}
.close {
  position: absolute;
  right: 10px;
  top: 10px;
  font: 24px Georgia;
  width: 40px;
  height: 40px;
  z-index: 1;
}
.turn {
  display: block;
  margin: 1em auto 0;
  border-bottom: 1px solid #b69053;
  font-size: 0.85em;
  font-weight: 600;
  min-height: 32px;
}
.spotlight {
  position: absolute;
  inset: 0;
  background:
    conic-gradient(from 154deg at 50% -5%, transparent, #ffe6a661 9deg, #fff8d625 33deg, transparent 52deg),
    linear-gradient(transparent 36%, #042b36a8);
}
i {
  position: absolute;
  width: 2.2cqw;
  aspect-ratio: 1.5/2;
  clip-path: polygon(50% 0, 63% 37%, 100% 50%, 63% 63%, 50% 100%, 37% 63%, 0 50%, 37% 37%);
  background: #fff3ad;
}
@container char-info-viewer (max-width:900px) {
  .stage-pass {
    right: 0;
  }
  .ticket {
    bottom: 30%;
    right: 6%;
    width: 55%;
  }
  .letter {
    left: 6%;
    width: 88%;
    bottom: 7%;
    padding: 7cqw 4cqw 5cqw;
  }
  .caption {
    font-size: 3.9cqw;
  }
  .caption small {
    font-size: 2.55cqw;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .ticket {
    transition: transform 0.25s;
    animation: arrive 0.65s ease-out both;
  }
  .signature path {
    stroke-dasharray: 700;
    animation: sign 1.1s 0.55s ease-out both;
  }
  .open .ticket {
    visibility: visible;
    pointer-events: none;
    z-index: 2;
    animation: lift 0.95s ease-in-out both;
  }
  .open .stub {
    animation: tear 0.78s ease-in both;
  }
  .open .voucher {
    animation: unfold 0.92s ease-in-out both;
  }
  .letter {
    transform-origin: 65% 85%;
    animation: unseal 0.46s 0.66s both;
  }
  .paper {
    animation: reveal 0.32s ease-out;
  }
  .debut span,
  .debut em {
    display: inline-block;
    animation: reveal 0.36s both;
  }
  .debut span:first-child {
    animation-delay: 0.92s;
  }
  .debut span:nth-of-type(2) {
    animation-delay: 1.13s;
  }
  .debut span:last-child {
    animation-delay: 1.34s;
  }
  .debut em {
    animation-delay: 1.55s;
  }
  .spotlight {
    animation: reveal 0.5s 0.26s both;
  }
  @keyframes lift {
    0% {
      transform: rotate(-5deg);
    }
    28%,
    75% {
      transform: translate(-36%, -55%) rotate(-2deg) scale(1.18);
    }
    100% {
      visibility: hidden;
      transform: translate(-36%, -55%) rotate(0) scale(1.18);
    }
  }
  @keyframes tear {
    0%,
    32% {
      transform: rotate(0);
    }
    48% {
      transform: rotate(-11deg) skewY(4deg);
    }
    56% {
      transform: rotate(-15deg) skewY(4deg);
    }
    65% {
      transform: rotate(-26deg) translate(-7%, -3%);
      opacity: 1;
    }
    100% {
      transform: translate(-105%, 94%) rotate(-58deg);
      opacity: 0;
    }
  }
  @keyframes unfold {
    0%,
    27% {
      transform: rotate(0);
    }
    50% {
      transform: rotate(5deg);
    }
    68% {
      transform: translate(5%, -6%) rotate(1deg);
      opacity: 1;
    }
    100% {
      transform: translate(-9%, -12%) scale(1.12, 1.4);
      opacity: 0;
    }
  }
  @keyframes unseal {
    from {
      opacity: 0;
      transform: scale(0.61, 0.25);
      pointer-events: none;
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
  i {
    animation: flare 1.8s ease-out both;
  }
  @keyframes arrive {
    from {
      opacity: 0;
      translate: 0 30%;
    }
  }
  @keyframes sign {
    from {
      stroke-dashoffset: 700;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes reveal {
    from {
      opacity: 0;
      transform: perspective(700px) rotateX(-14deg) translateY(4%);
    }
  }
  @keyframes flare {
    from {
      opacity: 0;
      transform: translateY(20px) scale(0.2);
    }
    35% {
      opacity: 1;
    }
    to {
      opacity: 0;
      transform: translateY(-80px) rotate(60deg);
    }
  }
}
</style>
