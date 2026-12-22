<template>
  <div class="biography">
    <div v-for="(paragraph, index) in paragraphs" :key="index" class="passage">{{ paragraph }}</div>
    <svg class="finis" viewBox="0 0 220 48" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">
      <g v-for="side in [-1, 1]" :key="side" :transform="`translate(110 0) scale(${side} 1)`">
        <path d="M20 31C50 15 71 41 93 27Q102 22 99 29C97 33 91 31 95 28M29 31Q47 22 61 31T83 33" stroke-width=".85" />
        <path d="M23 30C48 13 51 26 68 25Q51 27 46 24T23 30M79 29 106 28 79 30Z" fill="currentColor" stroke="none" />
      </g>
      <g transform="translate(94 1)">
        <path
          d="M6 35Q5 14 21 8Q29 5 39 0L33 10 26 14 32 13Q29 19 23 21L17 22 23 23Q18 29 8 31Z"
          fill="currentColor"
          stroke="none"
        />
        <path d="M6 34Q15 18 33 6M12 24 14 16M16 20 24 17M10 28 17 25" stroke="var(--reading)" />
        <path d="M2 41Q7 31 14 23M6 38Q20 34 27 38T37 36" />
      </g>
    </svg>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ text: string }>();
const paragraphs = computed(() => {
  const lines = props.text.split(/\r?\n/).filter(line => line.trim());
  // Respect the author's paragraphs. Break up unformatted biographies only at sentence ends.
  if (lines.length !== 1 || props.text.length < 115) return lines;
  const blocks: string[] = [];
  let start = 0;
  for (const match of props.text.matchAll(/[。！？][」』”’]?/gu)) {
    const end = match.index + match[0].length;
    if (end - start >= 66 && props.text.length - end >= 32) {
      blocks.push(props.text.slice(start, end));
      start = end;
    }
  }
  blocks.push(props.text.slice(start));
  return blocks;
});
</script>
<style scoped lang="scss">
.biography {
  overflow-wrap: anywhere;
  text-wrap: pretty;
}
.passage + .passage {
  margin-top: 0.85em;
}
.finis {
  display: block;
  width: min(48%, 196px);
  margin: 1.15em auto 0;
  color: var(--section);
  opacity: 0.8;
}
</style>
