<template>
  <svg class="mode-art" aria-hidden="true" viewBox="0 0 440 156" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
    <g transform="translate(220 82)">
      <g v-if="quick">
        <g transform="skewX(-16)" stroke-width="2">
          <path d="M-164-25h91m-121 23h120m-78 24h83m-50 17h61M83-32h57M78 9h103M66 32h58" opacity=".48" />
          <path d="M-125-13h74m-96 23h65m139-27h57M42 22h55" stroke-width="4" />
        </g>
        <path d="M-58 31A65 65 0 0139-52M58-28A65 65 0 01-40 51" stroke-dasharray="74 7 3 8" stroke-width="2" />
        <path d="M-2-57h49L9-9h33l-76 69 18-51h-30Z" fill="currentColor" stroke-width="2" />
        <path d="M-29 1 3-47h21" stroke="var(--art-base)" stroke-width="3" opacity=".55" />
        <path d="M84-56v17m-8-8h16M-81 37v14m-7-7h14" stroke-width="2" />
      </g>
      <g v-else stroke-width="2.5">
        <path d="M-182 0h92M93 0h89M-147-7h36m221 14h36" opacity=".5" />
        <g v-for="side in [-1,1]" :key="side" :transform="`scale(${side} 1)`">
          <path d="M112 0l8-5 8 5-8 5zM146 0l4-3 4 3-4 3z" fill="currentColor" />
        </g>
        <rect x="-66" y="-50" width="132" height="100" rx="10" fill="var(--art-base)" />
        <path d="M-51-8a15 15 0 1 0 30 0 15 15 0 1 0-30 0M-57 29q3-19 21-19t21 19Z" fill="currentColor" stroke="none" />
        <path d="M-5-22h54M-5 0h54M-5 22h54" />
        <g fill="var(--art-base)" stroke-width="4"><circle cx="12" cy="-22" r="6"/><circle cx="37" r="6"/><circle cx="18" cy="22" r="6"/></g>
        <path d="M40 40 79 1l12 12-39 39-18 6Z" fill="currentColor" stroke="var(--art-base)" stroke-width="5" />
        <path d="M71 9l12 12M41 39l12 12" stroke="var(--art-base)" />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ quick?: boolean }>();
</script>
