<template>
  <div class="dossier">
    <section v-if="personality || vm.personalityText" class="character">
      <Temperament v-if="personality" :key="personality.code" :traits="personality.traits" :sharing="sharing" />
      <h3 v-else>性格</h3>
      <p v-if="vm.personalityText">{{ vm.personalityText }}</p>
    </section>
    <div v-if="vm.appearanceText || vm.attireText" class="details">
      <section v-if="vm.appearanceText">
        <h3>
          <svg viewBox="0 0 32 26" aria-hidden="true">
            <path d="M2 14Q16-3 30 14Q16 29 2 14ZM7 6Q16 0 25 6M16 2V0M16 22V25" />
            <circle cx="16" cy="14" r="5.2" />
            <circle cx="16" cy="14" r="1.7" fill="currentColor" /></svg
          >外貌特质
        </h3>
        <p>{{ vm.appearanceText }}</p>
      </section>
      <section v-if="vm.attireText">
        <h3>
          <svg viewBox="0 0 32 26" aria-hidden="true">
            <path
              d="M16 2L25 10L16 24L7 10ZM16 2V24M7 10H25M4 5Q0 15 10 20M28 5Q32 15 22 20M5 16L3 21L10 20M27 16L29 21L22 20"
            /></svg
          >衣物装饰
        </h3>
        <p>{{ vm.attireText }}</p>
      </section>
    </div>
    <section v-if="vm.likesText" class="likes">
      <h3>
        <svg viewBox="0 0 32 26" aria-hidden="true">
          <path
            d="M2 23Q18 18 27 4M8 20Q4 12 12 6Q15 14 8 20ZM14 17Q21 13 27 16Q22 22 14 17ZM18 13Q17 3 29 2Q28 11 18 13Z"
          /></svg
        >喜爱
      </h3>
      <p>{{ vm.likesText }}</p>
    </section>
    <svg v-if="sharing" class="finish" aria-hidden="true" viewBox="0 0 200 16">
      <path
        d="M0 8H78Q89 9 92 3M200 8H122Q111 9 108 3M72 11Q83 10 92 13M128 11Q117 10 108 13M100 1L106 8 100 15 94 8Z"
      />
      <path fill="currentColor" d="M100 5L102 8 100 11 98 8Z" />
    </svg>
  </div>
</template>
<script setup lang="ts">
import type { CharacterViewModel } from '../services/characterViewModel';
import type { heraldry } from './heraldry';
import Temperament from './Temperament.vue';
defineProps<{ vm: CharacterViewModel; personality: ReturnType<typeof heraldry>['personality']; sharing: boolean }>();
</script>
<style scoped lang="scss">
.dossier {
  display: grid;
  gap: 18px;
  overflow-wrap: anywhere;
  color: var(--ink);
}
section {
  min-width: 0;
}
h3 {
  display: flex;
  align-items: center;
  gap: 7px;
  letter-spacing: 0.12em;
  color: var(--print);
  font: 700 17px/1.45 var(--serif);
  margin: 0 0 5px;
  white-space: nowrap;
  &::after {
    content: '';
    height: 1px;
    flex: 1;
    background: linear-gradient(90deg, var(--line), transparent);
  }
}
svg {
  width: 25px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
p {
  white-space: pre-line;
  text-wrap: pretty;
  margin: 0;
  font: inherit;
  font-size: 15px;
  line-height: 1.75;
}
.details {
  display: flex;
  gap: 28px;
  section {
    flex: 1.3;
  }
  section + section {
    flex: 1;
  }
}
.likes {
  border-top: var(--rule);
  padding-top: 12px;
  display: flex;
  gap: 16px;
  align-items: baseline;
  h3 {
    margin: 0;
    flex: none;
    align-self: flex-start;
    line-height: 1.55;
  }
  & h3::after {
    display: none;
  }
}
.finish {
  width: 35%;
  height: 16px;
  color: var(--print);
  stroke-width: 1.15;
  margin: 0 auto;
  opacity: 0.75;
}
@container char-info-viewer (width < 540px) {
  .dossier {
    gap: 12px;
  }
  .details {
    flex-direction: column;
    gap: 12px;
  }
  h3 {
    font-size: 15px;
    gap: 5px;
    margin-bottom: 3px;
  }
  svg {
    width: 21px;
  }
  p {
    font-size: 14px;
    line-height: 1.7;
  }
  .likes {
    padding-top: 10px;
    gap: 9px;
  }
}
</style>
