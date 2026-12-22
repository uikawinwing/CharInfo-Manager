<script setup lang="ts">
import { computed } from 'vue';
import { resolveEmblem } from '../../char_info_shared/emblems';
import type { CharacterData } from '../types';
import EmblemSeal from './EmblemSeal.vue';
const props = defineProps<{ data: CharacterData }>();
const emblem = computed(() => resolveEmblem(props.data));
</script>
<template>
  <EmblemSeal v-if="emblem" class="ink-seals" :emblem="emblem" />
</template>
<style scoped>
.ink-seals {
  aspect-ratio: 1;
  color: var(--section, var(--tint));
}
</style>
