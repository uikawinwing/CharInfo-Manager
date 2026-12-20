<template>
  <div
    class="biography"
    :class="{
      brief: text.length < 40,
      illuminated: paragraphs[0]?.length >= 40 && /^[\p{Script=Han}]/u.test(paragraphs[0]),
    }"
  >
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
  max-width: 38em;
  margin: 0 auto;
  padding-top: 6px;
  color: var(--ink);
  font-size: calc(16px + var(--ci-font-size-adjust, 0px));
  line-height: 2;
  letter-spacing: 0.035em;
  overflow-wrap: anywhere;
  text-wrap: pretty;
}
.brief {
  text-align: center;
  text-wrap: balance;
}
.passage + .passage {
  margin-top: 0.85em;
  text-indent: 2em;
}
.illuminated .passage:first-child::first-letter {
  float: left;
  font: 700 2.95em/1.17 var(--ci-normal-title) !important;
  color: var(--section);
  margin: 0.06em 0.19em 0 0;
}
.finis {
  display: block;
  width: min(48%, 196px);
  margin: 1.15em auto 0;
  color: var(--section);
  opacity: 0.8;
}
@container char-info-viewer (width < 520px) {
  .biography {
    font-size: calc(15px + var(--ci-font-size-adjust, 0px));
    letter-spacing: 0.01em;
    line-height: 1.9;
    padding-top: 0;
  }
  .illuminated .passage:first-child::first-letter {
    font-size: 2.8em !important;
  }
}
</style>
