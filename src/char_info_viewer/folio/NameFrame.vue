<template>
  <span class="name-frame" aria-hidden="true">
    <svg v-if="!lower" viewBox="0 0 360 58" fill="none" stroke="currentColor" stroke-linecap="round">
      <g v-for="side in [-1, 1]" :key="side" :transform="`translate(180 0) scale(${side} 1)`">
        <path d="M0 55H164M12 55C49 55 52 21 90 29S137 58 152 40C159 31 146 26 144 35" />
        <path d="M26 55C59 54 83 28 97 44C108 57 75 59 76 46C77 40 84 40 85 44M64 33Q103 53 136 49" />
        <path
          fill="currentColor"
          stroke="none"
          d="M29 49C45 44 50 22 81 28C52 28 60 44 29 49ZM51 45Q62 37 74 40Q64 46 51 45M97 32Q116 33 125 43Q103 40 97 32M142 37Q144 28 149 33Q150 36 142 37M158 55L166 53L178 55L166 57Z"
        />
        <path v-if="rank >= 4" d="M32 36Q51 12 80 20T125 26M38 29Q45 14 58 14" />
        <path
          v-if="rank >= 5"
          fill="currentColor"
          stroke="none"
          d="M39 29Q42 15 51 9Q51 21 39 29M53 20Q64 8 75 13Q66 20 53 20M80 20Q96 12 106 20Q92 24 80 20M122 26L128 23L134 26L128 29Z"
        />
        <path v-if="rank >= 6" d="M103 24C125 7 151 15 157 34Q150 25 141 28M113 18C135 1 146 24 133 22" />
        <path v-if="rank === 7" fill="currentColor" d="M158 22L161 31L168 34L161 36L158 45L156 36L149 34L156 31Z" />
      </g>
    </svg>
    <svg v-else viewBox="0 0 360 34" fill="none" stroke="currentColor" stroke-linecap="round">
      <g v-for="side in [-1, 1]" :key="side" :transform="`translate(180 0) scale(${side} 1)`">
        <path d="M0 3H166M0 23C21 23 28 4 51 4S92 18 108 10M12 3C30 3 38 29 58 18C68 12 57 4 52 10Q49 15 55 15" />
        <path
          fill="currentColor"
          stroke="none"
          d="M158 3L166 1L178 3L166 5ZM7 18Q16 6 26 8Q20 16 7 18M65 9Q75 18 91 14Q80 9 65 9M0 8L5 15L0 22Z"
        />
        <path v-if="rank >= 5" d="M1 31Q11 16 33 23C59 34 78 13 64 13M102 13Q122 7 141 10" />
      </g>
    </svg>
    <slot />
  </span>
</template>
<script setup lang="ts">
defineProps<{ rank: number; lower?: boolean }>();
</script>
<style scoped>
.name-frame {
  display: block;
  position: relative;
  width: 100%;
  margin: auto;
  color: var(--tint);
}
.name-frame > svg {
  display: block;
  width: 100%;
  height: auto;
}
.name-frame :slotted(svg) {
  position: absolute;
  width: 17%;
  height: 100%;
  top: 0;
  left: 41.5%;
  color: inherit;
}
</style>
