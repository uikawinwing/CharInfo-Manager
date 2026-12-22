<template>
  <span class="name-frame" aria-hidden="true">
    <svg
      :viewBox="lower ? '-180 0 360 32' : '-180 0 360 50'"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <g v-for="side in [-1, 1]" :key="side" :transform="`scale(${side} 1)`">
        <g v-if="lower" :transform="`translate(${gap} 3) scale(${(171 - gap) / 170} .86)`">
          <path :d="pattern.returnLine" />
          <path d="M7 4H157M152 4l8-2 10 2-10 2Z" fill="currentColor" />
          <path d="M0 4 7 1 13 4 7 7Z" fill="currentColor" />
        </g>
        <template v-else>
          <path :d="pattern.stem" stroke-width="1.1" />
          <path :d="pattern.leaf" fill="currentColor" stroke-width=".45" />
          <path d="M0 46H164M161 46l7-2 11 2-11 2Z" fill="currentColor" />
        </template>
      </g>
      <g v-if="lower" class="tier-stars" fill="currentColor" stroke="none">
        <path
          v-for="n in rank"
          :key="n"
          :transform="`translate(${(n - (rank + 1) / 2) * 18} 9)`"
          d="M0-8 2.25-2.7 8-2.4 3.6 1.5 5 7 0 4-5 7-3.6 1.5-8-2.4-2.25-2.7Z"
        />
      </g>
    </svg>
  </span>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { vines } from './vinePatterns';
const props = defineProps<{ rank: number; lower?: boolean }>();
const gap = computed(() => 9 * props.rank + 5);
const pattern = computed(() => vines[props.rank - 1] ?? vines[0]);
</script>
<style scoped>
.name-frame {
  display: block;
  width: 100%;
  margin: auto;
  color: var(--tint);
}
.tier-stars {
  color: var(--highlight, currentColor);
}
.name-frame svg {
  display: block;
  width: 100%;
  height: auto;
}
</style>
