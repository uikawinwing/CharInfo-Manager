<template>
  <svg class="mode-art" aria-hidden="true" viewBox="0 0 440 156" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
    <g transform="translate(220 82)">
      <circle r="65" opacity=".38" />
      <circle r="59" stroke-dasharray="1 5" opacity=".72" />
      <ellipse rx="143" ry="34" transform="rotate(-12)" opacity=".25" />
      <ellipse rx="130" ry="42" transform="rotate(15)" opacity=".19" />
      <path v-for="n in 24" :key="n" d="M0-64v-5" :transform="`rotate(${n*15})`" opacity=".55" />
      <g v-for="side in [-1,1]" :key="side" :transform="`scale(${side} 1)`">
        <path d="M74 0h84m-68 4h33m-52-7 5 3-5 3-5-3zM146 0l7-3 9 3-9 3z" opacity=".68" />
        <path d="M88-23q9 0 9-12 0 12 9 12-9 0-9 12 0-12-9-12M106 25q6 0 6-8 0 8 6 8-6 0-6 8 0-8-6-8" fill="currentColor" stroke="none" />
        <path d="M142-18l25-16 19 8M129 39l27 8 26-21" opacity=".28" />
        <circle v-for="([x,y], i) in stars" :key="i" :cx="x" :cy="y" :r="i % 3 ? 1 : 1.9" fill="currentColor" stroke="none" />
      </g>
      <g v-if="quick" stroke-width="1.8">
        <path d="M-48 38v-46a48 48 0 0196 0v46l-48 23z" fill="var(--art-base)" />
        <path d="M-42 34v-42a42 42 0 0184 0v42L0 54z" stroke-width=".8" />
        <path d="M-38 31l24-28 9 10 11-16 32 34L0 49z" fill="currentColor" opacity=".22" />
        <path d="M-39 32l25-29 9 10m-16 22L6-4l33 36M-4 11l7-2 5 6 3-7 9 3M-31 36q23-10 45 5M-10 42q18-13 39-9" />
        <path d="M3-36q-16 15 2 24a15 15 0 11-2-24Z" fill="currentColor" stroke="none" />
        <path d="M17-27q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9M41-49q1 17 15 17-15 0-15 17 0-17-15-17 14 0 15-17" fill="currentColor" stroke="none" />
        <path d="M-54 22l6 6 6-6-6-6zM42 22l6 6 6-6-6-6z" fill="var(--art-base)" />
      </g>
      <g v-else stroke-width="1.7">
        <path d="M-59 4q29-7 59 8 27-15 59-8l7 37Q31 34 5 49h-10q-26-15-61-8z" fill="var(--art-base)" />
        <g v-for="side in [-1,1]" :key="side" :transform="`scale(${side} 1)`">
          <path d="M0 11Q18-6 51-3l6 35q-30-3-57 12Z" fill="var(--art-base)" />
          <path d="M0 42Q19 18 47 26M0 45Q29 29 61 36M12 11q12-7 30-7m-31 13q12-7 32-7m-33 13q9-7 26-7" stroke-width="1" opacity=".75" />
        </g>
        <path d="M-7 27Q-5-30 47-60l-4 20-10 9 9-4Q35-5 3 6l-11 25Z" fill="var(--art-base)" />
        <path d="M-7 24Q6-18 41-53M8-7l2-15m6 5 13-5m-6-5 1-13M3 4l15-7" />
        <path d="M-28-45q0 15 13 15-13 0-13 15 0-15-13-15 13 0 13-15M-8-57q0 8 7 8-7 0-7 8 0-8-7-8 7 0 7-8" fill="currentColor" stroke="none" />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ quick?: boolean }>();
const stars = [[142,-18],[167,-34],[186,-26],[156,47],[129,39],[182,26],[77,38],[123,-47],[160,14],[64,-51],[193,4],[98,53]];
</script>
