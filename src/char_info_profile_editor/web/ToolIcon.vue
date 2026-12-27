<template>
  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path :d="paths[name]" />
  </svg>
</template>
<script setup lang="ts">
const paths = {
  folder: 'M3 18V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v2M3 19l3-9h16l-3 10H4Z',
  file: 'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6M9 17h4',
  plus: 'M5 12h14M12 5v14',
  down: 'M6 9l6 6 6-6',
  import: 'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
  export: 'M4 15v5h16v-5M12 15V3M7 8l5-5 5 5',
  save: 'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
  preview: 'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
  home: 'm2 11 10-8 10 8M5 10v11h5v-7h4v7h5V10',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  check: 'm4 12 5 5L20 6',
};
defineProps<{ name: keyof typeof paths }>();
</script>
