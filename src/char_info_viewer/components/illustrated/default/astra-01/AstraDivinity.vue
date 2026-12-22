<template>
  <IllustratedDefaultDivinityPanel v-if="hasContent" :vm="vm" :compact="compact" />
  <section v-else class="empty-path">
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="60" cy="60" r="52" stroke-dasharray="1 5" />
      <circle cx="60" cy="60" r="43" />
      <path d="M60 1 65 52 97 60 65 68 60 119 55 68 23 60 55 52Z" />
      <path d="m32 32 28 20 28-20-23 28 23 28-28-20-28 20 23-28Z" />
    </svg>
    <h3>登神长阶</h3>
    <p>暂无登神资料</p>
  </section>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { CharacterViewModel } from '../../../../services/characterViewModel';
import { buildDivinitySections } from '../divinitySections';
import IllustratedDefaultDivinityPanel from '../IllustratedDefaultDivinityPanel.vue';
const props = defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
const hasContent = computed(
  () => props.vm.divinityGodTitle || props.vm.divinityKingdom || buildDivinitySections(props.vm).length,
);
</script>
<style scoped>
.empty-path {
  margin: auto;
  text-align: center;
  font-family: var(--astra-serif);
  color: var(--gold);
  letter-spacing: 0.18em;
}
svg {
  width: 105px;
}
h3 {
  font-size: 24px;
  margin: 18px 0;
}
p {
  color: var(--illustrated-fg-muted);
  font-size: 15px;
}
</style>
