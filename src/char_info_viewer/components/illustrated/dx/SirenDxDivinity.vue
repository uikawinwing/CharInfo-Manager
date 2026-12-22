<template>
  <section>
    <SirenDreamWhale />
    <article v-for="(s, i) in sections" :key="i">
      <small>{{ s.kind }}</small>
      <h2>{{ s.title }}</h2>
      <p v-if="s.body">{{ s.body }}</p>
      <p v-for="(detail, j) in s.details" :key="j">
        <strong>{{ detail.label }}</strong
        >{{ detail.body }}
      </p>
    </article>
  </section>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { CharacterViewModel } from '../../../services/characterViewModel';
import { buildDivinitySections } from '../default/divinitySections';
import SirenDreamWhale from './SirenDreamWhale.vue';
const props = defineProps<{ vm: CharacterViewModel; compact?: boolean }>();
const sections = computed(() => buildDivinitySections(props.vm));
</script>
<style scoped>
section {
  width: min(100%, 540px);
  margin: auto;
  text-align: center;
  color: #f5faff;
  font-family: var(--siren-serif);
}
small {
  color: #ffcbc9;
  letter-spacing: 0.4em;
}
h2 {
  font-weight: 500;
  font-size: 32px;
  letter-spacing: 0.25em;
  margin: 10px auto;
}
p {
  white-space: pre-line;
  line-height: 2;
  text-align: left;
  font-size: calc(16px + var(--ci-font-size-adjust, 0px));
}
strong {
  color: #b2f7ff;
}
</style>
