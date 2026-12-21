<template>
  <header :class="{ compact }">
    <template v-if="!stage">
      <div class="rank">
        <span>LV. {{ vm.levelText }}</span>
        <button
          v-if="vm.nameText === '露弥'"
          type="button"
          class="mask"
          aria-label="和露弥玩读心牌戏"
          @click.stop="deal"
        >
          <svg viewBox="0 0 180 86" fill="none" stroke="#e9bd79" stroke-linejoin="round" aria-hidden="true">
            <path d="M1 39Q36 44 49 32M7 43Q42 48 50 38M179 39Q144 44 131 32M173 43Q138 48 130 38" />
            <path
              d="M88 42C65 17 50 39 24 10Q25 28 40 37L34 38C57 78 72 43 88 66Q98 44 118 55Q142 60 154 27Q139 38 125 31Q103 19 88 42Z"
              fill="#0a1025"
              stroke-width="2"
            />
            <path d="M88 50Q69 25 38 25Q58 40 43 40Q58 59 69 53M89 51Q110 22 141 37Q130 39 131 46L120 51" />
            <path d="M53 39Q67 36 79 49Q61 54 53 39ZM100 49Q113 36 125 40Q117 54 100 49Z" fill="#85d5bd" />
            <path
              d="M40 25Q24 0 58 17T78 35M49 30Q29 17 45 9Q56 5 54 16Q52 20 46 16M64 24Q64 0 76 10Q85 19 72 19M117 31Q144 4 147 18Q150 26 141 24"
            />
            <path d="M89 13L93 27L105 30L93 34L89 50L85 34L73 30L85 27Z" fill="#ffdb94" />
            <path d="M89 24L93 30L89 38L85 30Z" fill="#4bbaa2" />
            <path
              d="M53 53Q64 69 76 57M60 58Q67 66 58 69M116 55Q122 68 133 55M88 64V71M84 75L88 69L92 75L88 82Z"
              fill="#e6b877"
            />
          </svg>
          <span>读心牌戏</span>
        </button>
        <span>{{ vm.tierText }}</span>
      </div>
      <h1 :class="{ long: vm.nameText.length > 4 }">{{ vm.nameText }}</h1>
      <p>{{ [vm.raceText, vm.identityText, vm.classText].filter(t => t && t !== '-').join(' · ') }}</p>
    </template>
    <div v-else class="trick" @click.stop>
      <button class="close" type="button" aria-label="收起牌戏" @click="stage = 0">×</button>
      <p aria-live="polite">{{ stage === 1 ? '默选一张，别告诉我。' : '你记住的那张，是不是不见了？' }}</p>
      <div :key="stage" class="hand">
        <b v-for="card in hand" :key="card" :class="{ red: '♥♦'.includes(card[1]) }"
          >{{ card[0] }}<i>{{ card[1] }}</i></b
        >
      </div>
      <button type="button" class="action" @click="stage === 1 ? (stage = 2) : deal()">
        {{ stage === 1 ? '记住了' : '再来一次' }}
      </button>
    </div>
  </header>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { CharacterViewModel } from '../../../services/characterViewModel';
defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
const emit = defineEmits<{ layoutChange: [] }>();
const stage = ref(0);
const deck = ref<string[]>([]);
const hand = computed(() => (stage.value === 1 ? deck.value.slice(0, 5) : deck.value.slice(5, 9)));
function deal() {
  // Pair each face with its other suit of the same colour.
  const pairs = ['J♣♠', 'Q♥♦', 'K♣♠', 'J♥♦', 'Q♣♠', 'K♥♦'];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  const picks = pairs.slice(0, 5).map(pair => {
    const suit = Math.random() < 0.5 ? 1 : 2;
    return [pair[0] + pair[suit], pair[0] + pair[3 - suit]];
  });
  deck.value = [...picks.map(pair => pair[0]), ...[2, 0, 4, 1].map(i => picks[i][1])];
  stage.value = 1;
}
watch(stage, () => emit('layoutChange'), { flush: 'post' });
</script>
<style scoped>
header {
  position: relative;
  flex: none;
  container-type: inline-size;
  text-align: center;
  font-family: var(--lumi-serif);
  color: #ffe8be;
}
header:not(.compact)::before,
header:not(.compact)::after {
  position: absolute;
  content: '✦';
  width: 1.8em;
  height: 22cqw;
  top: -58px;
  left: 2%;
  display: flex;
  align-items: end;
  justify-content: center;
  color: #f8ce8f;
  font-size: 4.2cqw;
  background: linear-gradient(#8a6843, #f3d897) center top/1px calc(100% - 1em) no-repeat;
  text-shadow: 0 0 12px #ffc07999;
  pointer-events: none;
}
header:not(.compact)::after {
  left: auto;
  right: 2%;
}
.close {
  z-index: 1;
}
.rank,
.hand {
  display: flex;
  align-items: center;
  justify-content: center;
}
.rank {
  font:
    bold 3.1cqw Georgia,
    var(--lumi-serif);
  letter-spacing: 0.1em;
  color: #efd5ad;
}
.rank > span {
  flex: 1;
  white-space: nowrap;
}
.rank > span:first-child {
  text-align: right;
}
.rank > span:last-child {
  text-align: left;
}
button {
  color: inherit;
  cursor: pointer;
  font: inherit;
  background: none;
  border: 0;
  padding: 0;
}
.mask {
  width: 36%;
  margin: 0 3%;
  position: relative;
  line-height: 1;
}
.mask svg {
  width: 100%;
  display: block;
  transition: transform 0.32s;
}
.mask:hover svg {
  transform: translateY(-3px) rotate(-6deg);
}
.mask span {
  display: block;
  font: 600 max(11px, 2.45cqw) var(--lumi-serif);
  letter-spacing: 0.2em;
  color: #ffda9f;
}
h1 {
  font: 600 11cqw/1.15 var(--lumi-serif);
  letter-spacing: 0.22em;
  text-indent: 0.22em;
  margin: 3cqw 0 2cqw;
  text-shadow:
    0 2px 8px #090e26,
    0 0 24px #faac7044;
  color: #fff2d9;
}
h1.long {
  font-size: 5cqw;
  letter-spacing: 0.04em;
}
p {
  font: 500 max(12px, 3.15cqw)/1.6 var(--lumi-serif);
  letter-spacing: 0.12em;
  margin: 0;
  color: #e8d7c9;
}
.trick {
  position: relative;
  padding: 2cqw 0;
}
.close {
  position: absolute;
  right: 0;
  top: 0;
  font: 24px Georgia;
  width: 32px;
  height: 32px;
}
.hand {
  gap: 2cqw;
  margin: 3cqw auto;
}
.hand b {
  width: 12cqw;
  aspect-ratio: 0.72;
  display: grid;
  place-content: center;
  font: bold 5.4cqw/1 Georgia;
  color: #162746;
  background: #fff3d9;
  border-radius: 5px;
  box-shadow:
    inset 0 0 0 2px #ffeccc,
    inset 0 0 0 3px #c99f68;
}
.hand i {
  font-style: normal;
}
.hand .red {
  color: #a12847;
}
.action {
  font-size: max(14px, 3cqw);
  letter-spacing: 0.18em;
  border-bottom: 1px solid #deb779;
  padding: 3px 8px;
}
.compact {
  padding: 0 6px 10px;
}
.compact .rank {
  font-size: 13px;
}
.compact .mask {
  width: 28%;
}
.compact h1 {
  font-size: 8cqw;
  margin: 2cqw auto 1cqw;
}
.compact h1.long {
  font-size: 5cqw;
}
.compact .trick {
  background: #0d1730e8;
  border-block: 1px solid #dfa86d88;
}
@media (prefers-reduced-motion: no-preference) {
  .hand b {
    animation: deal 0.42s ease-out both;
  }
  .hand b:nth-child(even) {
    animation-delay: 0.08s;
  }
  @keyframes deal {
    from {
      transform: perspective(150px) rotateY(90deg) translateY(-8px);
      opacity: 0;
    }
  }
}
</style>
