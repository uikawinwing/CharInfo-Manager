<template>
  <button type="button" aria-label="逗逗领航鸟杰克" @click.stop="turn = (turn + 1) % (lines.length + 1)">
    <span v-if="turn" role="status">{{ lines[turn - 1] }}</span>
    <svg
      :key="turn"
      viewBox="0 0 108 120"
      fill="none"
      stroke="#172941"
      stroke-width="2.2"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M65 74Q86 94 103 105L87 103L95 114Q70 104 57 84" fill="#167592" />
      <path d="M61 73L89 109L73 102L78 112L51 82" fill="#d74936" />
      <path d="M38 88L34 101M56 89L54 101" stroke-width="5" />
      <path d="M29 49C18 65 24 95 46 96C60 97 72 89 73 76L64 51C63 18 17 16 19 48Z" fill="#be302e" />
      <path d="M33 54Q24 73 37 86Q49 94 55 82L45 53" fill="#fd6542" stroke="none" />
      <path d="M51 63Q63 47 74 64L89 88L77 84L84 95Q55 89 51 63" fill="#278ab3" />
      <path d="M51 65Q71 71 77 81L75 74L83 78Q72 48 55 56" fill="#ffca39" />
      <path d="M51 65Q52 43 71 60L79 70L69 67L70 72Z" fill="#339565" />
      <g class="head">
        <path d="M22 55Q11 24 43 23Q66 22 66 54L71 60L58 56" fill="#e24132" />
        <path d="M20 44Q39 28 51 43Q55 53 34 61L24 55Z" fill="#fff3d5" stroke="none" />
        <circle cx="34" cy="45" r="5" fill="#102238" />
        <circle cx="32.5" cy="43" r="1.8" fill="white" stroke="none" />
        <path d="M22 46Q35 58 17 65L16 53" fill="#172941" />
        <path d="M22 44Q5 43 8 65Q11 57 26 55Z" fill="#ffbd3c" />
        <g class="hat">
          <path d="M28 26L31 4L64 11L55 32" fill="#18273a" />
          <path d="M28 19L59 25L56 31L27 25Z" fill="#edb647" />
          <path d="M18 22Q34 20 67 33Q63 39 36 32Q18 28 18 22" fill="#16283b" />
          <path d="M35 8L33 16" stroke="#728497" stroke-width="4" />
        </g>
      </g>
      <path
        d="M27 104Q31 94 35 103Q39 95 40 104M47 104Q51 94 55 103Q59 95 60 104"
        stroke="#ae6925"
        stroke-width="4"
        stroke-linecap="round"
      />
    </svg>
  </button>
</template>
<script setup lang="ts">
import { ref } from 'vue';
const turn = ref(0);
const lines = ['右舷！右舷！那是左啊！', '全校第一！……火控除外！', '又留级啦！又留级啦！', '安娜！糖！快吃糖！'];
</script>
<style scoped>
button {
  background: none;
  border: 0;
  cursor: pointer;
  padding: 0;
  z-index: 5;
  touch-action: manipulation;
}
svg {
  display: block;
  width: 100%;
  overflow: visible;
  filter: drop-shadow(1px 3px 1px #44250538);
}
span {
  position: absolute;
  right: 96%;
  top: 3%;
  width: max-content;
  max-width: 155px;
  background: #fffdf1;
  color: #132f48;
  font: bold 13px/1.5 sans-serif;
  border: 1px solid #153449;
  padding: 6px 9px;
  box-shadow: 2px 3px #173448;
  border-radius: 12px 12px 2px 12px;
  transform: rotate(-4deg);
}
@media (prefers-reduced-motion: no-preference) {
  .head {
    transform-origin: 44px 53px;
    animation: tilt 5s infinite;
  }
  .hat {
    transform-origin: 44px 30px;
    animation: hop 0.48s;
  }
  button:hover .head {
    animation: none;
    transform: rotate(-12deg);
  }
  @keyframes tilt {
    0%,
    68%,
    100% {
      transform: rotate(0);
    }
    73%,
    80% {
      transform: rotate(-12deg);
    }
    86% {
      transform: rotate(5deg);
    }
  }
  @keyframes hop {
    45% {
      transform: translateY(-14px) rotate(20deg);
    }
  }
}
</style>
