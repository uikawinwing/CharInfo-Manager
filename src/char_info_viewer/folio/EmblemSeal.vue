<template>
  <svg
    viewBox="-60 -60 120 120"
    fill="none"
    stroke="currentColor"
    stroke-width="1.1"
    stroke-linejoin="round"
    stroke-linecap="round"
    role="img"
    :aria-label="emblem.name"
  >
    <title>{{ emblem.name }} · {{ emblem.motif }}</title>
    <circle r="49" />
    <circle r="46" stroke-width=".65" />
    <circle r="42" stroke-dasharray=".7 3.7" stroke-width="1.5" />
    <g v-for="i in 8" :key="i" :transform="`rotate(${i * 45})`">
      <path d="M-12-48Q-4-50 0-58Q4-50 12-48M-17-46Q-9-52-6-51M17-46Q9-52 6-51" />
      <path d="M0-54 2-49 0-45-2-49Z" fill="currentColor" />
    </g>
    <g v-if="cut" stroke-width="1.75">
      <path v-if="cut.line" :d="cut.line" />
      <path v-if="cut.ink" :d="cut.ink" stroke="none" fill="currentColor" fill-rule="evenodd" />
      <g v-for="side in [-1, 1]" :key="side" :transform="`scale(${side} 1)`">
        <path v-if="cut.mirror" :d="cut.mirror" />
        <path v-if="cut.feathers" :d="cut.feathers" fill="currentColor" stroke="none" />
      </g>
    </g>
  </svg>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { Emblem } from '../../char_info_shared/emblems';
import { emblemArt } from './emblemArt';
const props = defineProps<{ emblem: Emblem }>();
const cut = computed(() => emblemArt[props.emblem.id]);
</script>
