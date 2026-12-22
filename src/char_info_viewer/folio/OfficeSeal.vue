<template>
  <svg
    :class="band ? 'griffin' : 'office-seal'"
    viewBox="-110 -110 220 220"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linejoin="round"
  >
    <g v-if="kind === 'arcane'">
      <circle r="93" />
      <circle r="89" stroke-dasharray="1 4" stroke-width="5" />
      <circle r="74" />
      <circle r="56" opacity=".6" />
      <g v-for="i in 8" :key="i" :transform="`rotate(${i * 45})`">
        <path d="M-52-52 0-91 52-52 M-10-81 0-106 10-81 0-67Z" />
        <path d="M0-99 4-82 0-75-4-82Z" fill="currentColor" />
        <path d="M-29-69Q0-45 29-69" />
      </g>
      <g transform="rotate(22)">
        <path
          d="M-14 49L-10 9-21-8-31-22Q-33-29-27-26L-14-16-16-40Q-14-46-10-41L-6-22-5-51Q-1-56 1-50L3-22 7-46Q12-51 13-43L11-19 19-36Q24-38 24-31L19-6 10 10 15 49Q0 54-14 49Z"
          stroke-width="3"
        />
        <path d="M0-19 12-6 0 8-12-6ZM-11 11L0 18 11 11M-12 17L0 24 12 17M0 8V50M-13 40L0 32 13 40" />
        <circle cy="-6" r="4" fill="currentColor" />
      </g>
    </g>
    <g v-else-if="kind === 'army'">
      <g v-for="s in [-1, 1]" :key="s" :transform="`scale(${s} 1)`" fill="currentColor">
        <path
          d="M0 64 13 45 23 55 19 34 38 46 28 19 45 25 74-10 48 2 83-29 54-17 97-64 65-54 35-21 20-17Q13-30 24-35L36-34Q36-45 23-46L9-57 11-49 3-52Q-2-43 6-30L0-18ZM13-44 21-42 14-40Z"
        />
        <path d="M29 20Q46 44 55 19Q63 1 71 15Q56 6 60 23Q55 49 29 26Z M20 28 44 48 60 45 58 50 42 55 27 47Z" />
        <path d="M0 81Q78 71 88 6Q64 67 0 76Z" />
        <path
          v-for="j in 7"
          :key="j"
          :transform="`rotate(${-10 * j})`"
          d="M0 79Q12 75 17 85Q9 87 0 79ZM0 76Q10 73 12 65Q0 66 0 76Z"
        />
      </g>
      <path d="M0-89 5-73 22-72 9-61 13-46 0-55-13-46-9-61-22-72-5-73Z" fill="currentColor" />
      <path d="M0-15 22-7Q25 12 0 32Q-25 12-22-7Z" fill="var(--paper)" />
      <path d="M0-9 15-3 0 22-15-3Z" fill="currentColor" />
    </g>
    <g v-else transform="rotate(-12)">
      <circle r="95" stroke-width="3" />
      <circle r="89" />
      <circle r="72" stroke-width="2" />
      <circle r="68" />
      <path v-for="i in 36" :key="i" :transform="`rotate(${i * 10})`" d="M-2-80 0-84 2-80 0-76Z" fill="currentColor" />
      <g v-if="kind === 'guild'" stroke-width="3">
        <g v-for="s in [-1, 1]" :key="s" :transform="`scale(${s} 1) rotate(45)`">
          <path d="M0-65 6-51 4 33H-4L-6-51ZM-15 32H15V37H-15ZM-3 38H3V57H-3Z" fill="currentColor" />
        </g>
        <path d="M0-37 38-25Q39 24 0 49Q-39 24-38-25Z" fill="var(--paper)" />
        <path d="M0-29 30-19Q29 19 0 40Q-29 19-30-19Z" />
        <path d="M0-18 5-3 19 1 5 6 0 26-5 6-19 1-5-3Z" fill="currentColor" />
      </g>
      <path v-else-if="symbol" :d="symbol" transform="scale(3.6)" fill="currentColor" stroke="none" />
      <g v-else>
        <path d="M0-52 9-10 40-38 15-5 55 0 15 5 40 38 9 10 0 52-9 10-40 38-15 5-55 0-15-5-40-38-9-10Z" />
        <path d="M0-49 8 0 0 49-8 0Z" fill="currentColor" />
      </g>
    </g>
  </svg>
</template>
<script setup lang="ts">
defineProps<{ kind: string; band?: boolean; symbol?: string }>();
</script>
