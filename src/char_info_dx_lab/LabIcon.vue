<template>
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="paths[name]" />
  </svg>
</template>
<script setup lang="ts">
const paths = {
  layers: 'M2 7 12 2l10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  panel: 'M3 4h18v16H3zM9 4v16',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  desktop: 'M2 4h20v13H2zM12 17v4m-5 0h10',
  narrow: 'M5 2.5h14v19H5zM11 18.5h2',
  mobile: 'M7 2h10v20H7zM11 19h2',
  check: 'M4 12l5 5L20 6',
  close: 'M5 5l14 14M5 19 19 5',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
  default: 'M3 4h18v16H3zM12 4v16M15 9h3m-3 4h3',
  'astra-01': 'M12 1l2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5z',
  'astra-01-auto': 'M3 18 15 6l3 3L6 21zM11 10l3 3M5 3v6M2 6h6M19 14v6m-3-3h6M19 2v3m-1.5-1.5h3',
  'folio-02': 'M3 3h18v17l-9-5-9 5zM12 5l1.6 3.4L17 10l-3.4 1.6L12 15l-1.6-3.4L7 10l3.4-1.6z',
  'folio-01': 'M4 3h16v10q0 5-8 9-8-4-8-9zM8 8h8m-4 0v8',
};
defineProps<{ name: keyof typeof paths }>();
</script>
