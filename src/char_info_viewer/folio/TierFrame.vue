<template>
  <svg
    aria-hidden="true"
    class="engraving"
    :viewBox="`-200 ${-height / 2} 400 ${height}`"
    fill="none"
    stroke="currentColor"
    stroke-width=".72"
  >
    <g v-if="rank === 3">
      <path d="M-189 5V-4H-15L-10 1H10L15-4H189V5M-180-1H-20M20-1H180" />
      <path fill="currentColor" d="M-4-4 0-7 4-4 0-1Z" />
    </g>
    <template v-else>
      <g v-for="sign in [-1, 1]" :key="sign" :transform="`scale(${sign} 1)`">
        <g v-if="rank <= 5">
          <path d="M18 0H114Q155 0 178-10M40 3H105Q142 3 163-4M185 12Q185-11 160-11H48" />
          <path
            fill="currentColor"
            stroke="none"
            d="M116 0Q131-6 138-3Q131 0 116 0M137-2Q148-11 155-7Q150-3 137-2M149-3Q169-4 173-1Q162 3 149-3M163-6Q178-6 181-11Q171-12 163-6M183-8Q175 3 182 8Q184 3 183-8M108 3Q120 9 137 3Z"
          />
          <circle cx="32" r="1.7" fill="currentColor" />
        </g>
        <g v-else>
          <path d="M188 35V-10Q188-36 162-36H100C62-36 59-6 33-6M188-14Q180-29 162-29H125Q83-29 70-17" />
          <path d="M188-36Q188 0 154 0C118 0 87-12 43 9M175 0Q140 0 135-36M170-36Q164-18 188-18" />
          <path
            d="M185 18Q175 0 157 0Q182 4 185 18M146-21Q152-21 153-29Q154-21 160-21Q154-21 153-14Q152-21 146-21"
            fill="currentColor"
          />
          <circle cx="173" cy="-9" r="2" />
          <path
            v-if="rank === 6"
            d="M33 0C69 0 85-23 120-23S171 13 188 17M51 5C92-13 125-8 145 7S175 23 188 23"
            stroke-dasharray="1 2"
          />
        </g>
      </g>
      <g v-if="rank === 4">
        <path v-for="a in [-48, 0, 48]" :key="a" :transform="`rotate(${a} 0 9)`" d="M0 9Q-8-2 0-13Q8-2 0 9ZM0-7V4" />
      </g>
      <g v-if="rank === 5">
        <circle r="17" />
        <circle r="14.5" stroke-dasharray=".65 1.6" />
        <ellipse v-for="a in 3" :key="a" rx="6" ry="13" :transform="`rotate(${60 * a})`" />
        <circle r="3" fill="currentColor" />
      </g>
      <g v-if="rank === 6">
        <ellipse rx="118" ry="14" transform="rotate(-8)" />
        <ellipse rx="118" ry="14" transform="rotate(8)" />
        <circle r="38" />
        <circle r="34" stroke-width="3" stroke-dasharray=".65 2.02" />
        <circle r="30" fill="var(--paper)" />
        <path v-for="a in 3" :key="a" :transform="`rotate(${a * 60})`" d="M0-29 25 14H-25Z" />
        <circle r="13" fill="var(--paper)" />
        <path d="M0-18 3-3 11 0 3 3 0 18 -3 3 -11 0 -3-3Z" fill="currentColor" />
        <circle cx="-81" cy="1" r="3" fill="currentColor" />
        <circle cx="95" cy="-5" r="2" fill="currentColor" />
      </g>
      <g v-if="rank === 7">
        <path :d="rays" stroke-width=".62" />
        <circle r="43" stroke-dasharray=".6 2.2" />
        <circle r="36" />
        <circle r="33" />
        <g v-for="a in 12" :key="a" :transform="`rotate(${30 * a})`"><path d="M0-32Q-14-14 0 0Q14-14 0-32Z" /></g>
        <circle r="16" fill="var(--paper)" />
        <circle r="12.5" fill="currentColor" />
        <path d="M0-13Q0 0 11 0Q0 0 0 13Q0 0-11 0Q0 0 0-13" stroke="var(--paper)" fill="var(--paper)" />
        <path d="M-165 27Q-108 52-36 27M165 27Q108 52 36 27M-150 37Q-113 52-55 37M150 37Q113 52 55 37" />
      </g>
    </template>
  </svg>
</template>
<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ rank: number }>();
const height = computed(() => [0, 0, 0, 16, 32, 40, 84, 108][props.rank]);
// Engraved sunbeams taper towards the horizontal axis of the page.
const rays = computed(() =>
  Array.from({ length: 144 }, (_, i) => {
    const a = (i * Math.PI) / 72,
      x = Math.cos(a),
      y = Math.sin(a);
    const r = (i % 3 ? 0.87 : 1) * Math.hypot(142 * x ** 7, 52);
    return `M${(x * 37).toFixed(1)} ${(y * 37).toFixed(1)}L${(x * r).toFixed(1)} ${(y * r).toFixed(1)}`;
  }).join(''),
);
</script>
<style scoped>
.engraving {
  display: block;
  width: 100%;
  pointer-events: none;
  color: var(--etch);
}
</style>
