<template>
  <span
    ><template v-for="(part, i) in parts" :key="i"
      ><span v-if="i % 2" class="reference" :class="{ short: part.length <= 10 }">{{ part }}</span
      ><template v-else>{{ part }}</template></template
    ></span
  >
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { splitReferences } from './entryText';
const props = defineProps<{ text: string }>();
const parts = computed(() => splitReferences(props.text));
</script>
<style scoped lang="scss">
.reference {
  &.short {
    white-space: nowrap;
  }
  color: #a9d9ff;
  background: color-mix(in srgb, currentColor 9%, transparent);
  box-shadow: inset 0 -1px color-mix(in srgb, currentColor 40%, transparent);
  padding-inline: 0.12em;
  font-weight: 500;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
.day .reference {
  color: #265785;
}
</style>
