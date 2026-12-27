<template>
  <IllustratedDefaultDivinityPanel
    v-if="vm.nameText !== '露弥' || vm.divinityGodTitle || buildDivinitySections(vm).length"
    v-bind="$props"
  />
  <section v-else>
    <button type="button" :aria-pressed="turned" aria-label="翻转露弥的愚者牌" @click="turned = !turned">
      <span :key="Number(turned)" class="tarot" :class="{ turned }">
        <span class="number">✧ 0 ✧</span>
        <template v-if="!turned">
          <img
            v-if="sources[sourceIndex]"
            :src="sources[sourceIndex]"
            alt="露弥扶着蓝玫瑰礼帽，正要踏上旅途"
            referrerpolicy="no-referrer"
            @error="sourceIndex++"
          />
          <strong>愚者</strong>
          <small>THE FOOL</small>
        </template>
        <template v-else>
          <strong>露弥</strong>
          <span class="verse">归零启程的假面旅人，<br />怀揣空白过往<br />奔赴向往的舞台。</span>
          <span class="aside">「明天再见面，<br />你还会记得我的名字吗？」</span>
        </template>
      </span>
    </button>
  </section>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import type { CharacterViewModel } from '../../../services/characterViewModel';
import IllustratedDefaultDivinityPanel from '../default/IllustratedDefaultDivinityPanel.vue';
import { buildDivinitySections } from '../default/divinitySections';
import { assetSources } from '../../assetSources';
import portrait from './themes/lumi-fool.webp?url';
defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
const sources = assetSources(portrait);
const sourceIndex = ref(0);
const turned = ref(false);
</script>
<style scoped>
section {
  flex: 1;
  min-height: 0;
  container-type: size;
  display: grid;
  place-items: center;
  background: radial-gradient(ellipse closest-side, #bd859057, transparent);
}
button {
  cursor: pointer;
  width: min(86cqw, 55cqh, 350px);
  aspect-ratio: 0.59;
  padding: 0;
  border: 0;
  background: none;
  color: #ffdc9f;
  font-family: var(--lumi-serif);
  container-type: inline-size;
  perspective: 900px;
}
.tarot {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  padding: 7%;
  border: 4px double #efc584;
  border-radius: 9px;
  background:
    radial-gradient(circle at 50% 31%, #efb792 0 21%, #ffdeab 21% 21.6%, transparent 22%),
    linear-gradient(155deg, #0b1530, #445689 51%, #512539 78%, #160f25);
  box-shadow:
    inset 0 0 0 6px #121a30,
    inset 0 0 0 7px #f1cc8f88,
    0 12px 34px #030a1f99;
}
.number {
  word-spacing: 0.65em;
  font: 6cqw Georgia;
}
img {
  width: 100%;
  height: 74%;
  object-fit: contain;
  min-height: 0;
}
strong {
  font-size: 10cqw;
  letter-spacing: 0.36em;
  text-indent: 0.36em;
}
small {
  font: 4cqw Georgia;
  letter-spacing: 0.35em;
}
.turned {
  background: linear-gradient(150deg, #fff2d4, #ebc696);
  color: #27213a;
}
.verse,
.aside {
  font-size: 5.8cqw;
  line-height: 2;
}
.aside {
  color: #802041;
  border-top: 1px solid #aa794d;
  padding-top: 9%;
}
@media (prefers-reduced-motion: no-preference) {
  .tarot {
    animation: turn 0.42s ease-out;
  }
  @keyframes turn {
    from {
      transform: rotateY(90deg);
    }
  }
}
</style>
