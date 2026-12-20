<template>
  <header class="iris-name" :class="{ compact }">
    <IrisJelly v-if="compact" class="mascot" />
    <div>
      <h1>{{ vm.nameText }}</h1>
      <p>{{ [vm.raceText, vm.identityText, vm.classText].filter(t => t && t !== '-').join('  ·  ') }}</p>
    </div>
    <div class="rank">
      <span>LV. {{ vm.levelText }}</span
      ><i aria-hidden="true">✦</i>{{ vm.tierText }}
    </div>
  </header>
</template>

<script setup lang="ts">
import type { CharacterViewModel } from '../../../services/characterViewModel';
import IrisJelly from './IrisJelly.vue';
defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
defineEmits<{ layoutChange: [] }>();
</script>

<style scoped>
.iris-name {
  flex: none;
  container-type: inline-size;
  text-align: center;
  color: white;
  padding-bottom: 6px;
}
h1 {
  margin: 0;
  font-size: calc(clamp(26px, 8cqw, 38px) + var(--ci-font-size-adjust, 0px));
  line-height: 1.3;
  letter-spacing: 0.07em;
  font-weight: 800;
  text-shadow:
    0 3px #595399,
    0 0 22px #95cdff85;
}
h1::before,
h1::after {
  content: '✦';
  display: inline-block;
  margin: 0 0.65em;
  font-size: 0.52em;
  vertical-align: middle;
  color: #ffdf95;
}
p {
  margin: 9px 0 0;
  font-size: calc(clamp(13px, 3.5cqw, 16px) + var(--ci-font-size-adjust, 0px));
  letter-spacing: 0.08em;
  color: #c9fbff;
  white-space: pre-wrap;
}
.rank {
  margin-top: 12px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.09em;
}
.rank::before,
.rank::after {
  content: '';
  width: 18%;
  height: 1px;
  background: linear-gradient(90deg, transparent, #e0c9ff);
}
.rank::after {
  transform: scaleX(-1);
}
.rank span,
i {
  color: #ffe4a4;
  font-style: normal;
}
.compact {
  display: grid;
  grid-template-columns: 16% 1fr;
  align-items: center;
  padding: 0;
  gap: 0 6px;
}
.mascot {
  width: 100%;
  grid-row: span 2;
  transform: rotate(-10deg);
}
.compact h1 {
  font-size: calc(clamp(18px, 6.8cqw, 24px) + var(--ci-font-size-adjust, 0px));
}
.compact p {
  margin: 3px 0;
  font-size: 12px;
  letter-spacing: 0.02em;
  white-space: normal;
}
.compact .rank {
  margin: 0;
  font-size: 12px;
  gap: 7px;
}
</style>
