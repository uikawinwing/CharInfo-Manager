<template>
  <button type="button" class="jelly-button" :aria-label="'戳戳小水母，当前表情：' + mood" @click.stop="nextFace">
    <svg :key="mood" viewBox="0 0 160 180" fill="none" aria-hidden="true">
      <defs>
        <radialGradient :id="id" cx=".34" cy=".24" r=".8">
          <stop stop-color="#fff" />
          <stop offset=".26" stop-color="#b9fff9" />
          <stop offset=".55" stop-color="#9acbff" />
          <stop offset=".81" stop-color="#b298ff" />
          <stop offset="1" stop-color="#ffb9ea" />
        </radialGradient>
        <linearGradient :id="id + 'tail'" x2="0" y2="1">
          <stop stop-color="#fff" />
          <stop offset=".5" stop-color="#a2f9ff" />
          <stop offset="1" stop-color="#ffb0ed" />
        </linearGradient>
      </defs>
      <g :stroke="'url(#' + id + 'tail)'" stroke-linecap="round">
        <path
          d="M27 84C8 129 58 112 21 147M128 81C143 104 123 120 143 128M83 88C104 108 70 126 89 147"
          stroke-width="3"
        />
        <path d="M44 85C24 115 83 129 51 163M109 86C94 116 136 126 109 157" stroke-width="9" />
        <path d="M59 78C86 122 32 114 76 172M99 87C74 112 125 129 95 164" stroke-width="4" />
      </g>
      <ellipse cx="80" cy="83" rx="62" ry="21" fill="#835bcb" stroke="#fbd2ff" stroke-width="3" />
      <path
        d="M14 82C13 40 39 13 80 13S148 41 146 82Q139 101 119 87Q101 104 80 89Q60 104 41 87Q22 99 14 82Z"
        :fill="'url(#' + id + ')'"
        stroke="#faffff"
        stroke-width="3"
      />
      <path d="M26 58Q33 34 55 29M64 25L67 24" stroke="#fff" stroke-width="6" stroke-linecap="round" />
      <ellipse v-for="x in [43, 117]" :key="x" :cx="x" cy="74" rx="8" ry="4" fill="#f28fbe" />
      <g stroke="#37346e" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
        <path v-if="mood === '开心'" d="M50 57L64 65L50 71M110 57L96 65L110 71M69 68Q73 82 80 70Q87 82 91 68" />
        <g v-else-if="mood === '放电'">
          <g v-for="x in [56, 104]" :key="x" :transform="'translate(' + x + ' 63)'">
            <circle r="10" fill="#37346e" />
            <path d="M1 -9L-6 1H-1L-3 9L6 -2H1L4 -9Z" fill="#fff88b" stroke="none" />
          </g>
          <path d="M71 68H89Q80 89 71 68Z" fill="#ff9abf" />
          <g class="sparks" stroke="#fffde0" stroke-width="2" fill="#ffdb46">
            <path d="M14 46L-12 69L1 68L-10 94L18 60L6 61Z M145 76L172 50L159 52L169 28L141 60L154 58Z" />
            <path d="M36 99L15 114L26 115L17 133L45 108L32 110Z M123 99L141 110L133 114L149 127L120 114L129 110Z" />
          </g>
        </g>
        <g v-else-if="mood === '好奇'">
          <ellipse v-for="x in [57, 103]" :key="x" :cx="x" cy="64" rx="6" ry="9" fill="white" />
          <path d="M73 68L80 76L87 68" />
        </g>
        <g v-else-if="mood === '气鼓鼓'">
          <path d="M47 56L65 63M113 56L95 63M72 76Q80 64 88 76" />
          <path d="M59 63V68M101 63V68" stroke-width="7" />
          <path d="M31 32L33 40L25 42M39 31L41 38L49 36M35 47L28 49M43 45L50 43" stroke="#e86a94" />
        </g>
        <g v-else-if="mood === '委屈'">
          <path d="M50 66V82M110 66V82" stroke="#ecffff" stroke-width="7" />
          <path d="M45 64Q54 66 62 59M115 64Q106 66 98 59M70 77Q74 69 80 74Q86 69 90 77" />
        </g>
        <g v-else-if="mood === '惊呆了'">
          <circle v-for="x in [56, 104]" :key="x" :cx="x" cy="62" r="8" fill="white" />
          <path d="M56 62h.1M104 62h.1" stroke-width="5" />
          <ellipse cx="80" cy="74" rx="5" ry="7" fill="#ff9fc9" />
        </g>
        <g v-else-if="mood === '调皮'">
          <path d="M56 60V67" stroke-width="9" />
          <path d="M110 56L96 64L110 67M71 69Q80 74 90 68" />
          <path d="M78 72Q86 88 90 69Z" fill="#ff92be" stroke-width="2" />
        </g>
        <g v-else-if="mood === '喜欢'">
          <path
            v-for="x in [56, 104]"
            :key="x"
            :transform="'translate(' + x + ' 63)'"
            d="M0 9C-22 -6 -5 -15 0 -6C5 -15 22 -6 0 9Z"
            fill="#ff579a"
            stroke="#ad427e"
            stroke-width="2"
          />
          <path d="M71 68Q80 85 89 68Z" fill="#ffa2c5" />
        </g>
        <path
          v-else-if="mood === '犯困'"
          d="M47 64Q56 72 65 64M95 64Q104 72 113 64M76 74H84M26 33H38L26 45H38M13 15H22L13 24H22"
        />
        <g v-else>
          <ellipse v-for="x in [58, 102]" :key="x" :cx="x" cy="65" rx="4" ry="6" fill="#37346e" stroke="none" />
          <path d="M73 70Q80 78 87 70" />
        </g>
      </g>
      <path
        d="M116 9L122 22L137 24L126 34L129 49L116 42L103 49L105 34L95 24L110 22Z"
        fill="#ffe58a"
        stroke="#fff"
        stroke-width="3"
      />
      <path
        d="M9 15Q10 27 20 28Q10 29 9 40Q8 29 0 28Q8 27 9 15M149 120Q151 134 160 135Q151 136 149 148Q147 136 138 135Q147 134 149 120"
        fill="#fff6ad"
      />
    </svg>
  </button>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
const id = useId();
const faces = ['微笑', '开心', '放电', '好奇', '气鼓鼓', '委屈', '惊呆了', '调皮', '喜欢', '犯困'];
const index = ref(0);
const mood = computed(() => faces[index.value]);
function nextFace() {
  index.value = (index.value + 1) % faces.length;
}
</script>

<style scoped>
.jelly-button {
  display: block;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
  touch-action: manipulation;
  border-radius: 50%;
}
.jelly-button:focus-visible {
  outline: 2px dashed white;
}
svg {
  display: block;
  width: 100%;
  overflow: visible;
}
.sparks {
  pointer-events: none;
  filter: drop-shadow(0 0 4px #ffdc4a);
}
@media (prefers-reduced-motion: no-preference) {
  .sparks path {
    transform-box: fill-box;
    transform-origin: center;
    animation: discharge 1.65s infinite;
  }
  .sparks path + path {
    animation-delay: -0.18s;
  }
  @keyframes discharge {
    0%,
    30%,
    100% {
      transform: scale(0.89);
      opacity: 0.42;
    }
    8%,
    21% {
      transform: scale(1.04) rotate(2deg);
      opacity: 1;
    }
    15% {
      transform: scale(0.96) rotate(-3deg);
      opacity: 0.7;
    }
  }
  .jelly-button:hover {
    filter: drop-shadow(0 0 8px #b5ffff);
  }
  svg {
    animation: bounce 0.42s ease-out;
  }
  @keyframes bounce {
    20% {
      transform: scale(1.13, 0.84);
    }
    52% {
      transform: translateY(-8%) scale(0.91, 1.12) rotate(-6deg);
    }
    80% {
      transform: scale(1.04, 0.97) rotate(3deg);
    }
  }
}
</style>
