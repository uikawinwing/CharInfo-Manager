<template>
  <section class="astra-overview">
    <div class="stats">
      <button
        v-for="attr in attributes"
        :key="attr.key"
        type="button"
        :disabled="!attr.formula"
        :aria-expanded="attr.formula ? attr.showFormula : undefined"
        @click="$emit('toggleAttributeFormula', attr.key)"
      >
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path opacity=".55" d="M32 1 63 32 32 63 1 32Z" />
          <circle cx="32" cy="32" r="22" opacity=".34" />
          <path
            fill="currentColor"
            stroke="none"
            d="M32 0l3 4-3 4-3-4Zm0 56 3 4-3 4-3-4ZM0 32l4-3 4 3-4 3Zm56 0 4-3 4 3-4 3Z"
          />
          <path stroke-width="1.7" :d="icons[attr.key]" />
        </svg>
        <span>{{ attr.key }}</span>
        <strong :class="{ warn: attr.isTotalAbnormal }">{{ attr.total }}</strong>
        <i v-if="attr.formula" :class="{ warn: attr.hasFormulaWarning }" />
      </button>
    </div>
    <div v-for="attr in attributes.filter(a => a.formula && a.showFormula)" :key="attr.key" class="formula">
      {{ attr.key }} · {{ attr.total }} =
      <template v-for="part in attr.formulaParts" :key="part.index"
        ><span v-if="part.index"> + </span><span :class="{ warn: part.isWarning }">{{ part.text }}</span></template
      >
    </div>
    <div v-for="resource in resourceBoxes" :key="resource.key">{{ resource.label }} · {{ resource.value }}</div>
    <button
      v-if="entranceQuoteText"
      type="button"
      class="quote"
      aria-label="查看完整台词"
      @click="$emit('openEntranceQuote', $event)"
    >
      <span>{{ entranceQuoteText }}</span
      ><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M4 16 16 4M6 4H16V14" />
      </svg>
    </button>
  </section>
</template>
<script setup lang="ts">
import type { ResourceBox } from '../../../../services/characterViewModel';
import type { AttributeView } from '../../types';
defineProps<{ attributes: AttributeView[]; resourceBoxes: ResourceBox[]; entranceQuoteText?: string }>();
defineEmits<{ toggleAttributeFormula: [key: string]; openEntranceQuote: [event: Event] }>();
const icons: Record<string, string> = {
  力量: 'M25 35 39 20l7-2-2 7-15 14M21 31l12 12M20 44l7-7M18 43l3 3M19 19l7 2 4 5-4 4-5-4ZM35 38l8 7m-4-14-7 8',
  敏捷: 'M17 44c6-14 9-20 29-25l-5 8-9 4 6 1-5 5-8 1-8 6Zm0 0 18-17M22 45l6-3',
  体质: 'M32 17c4 4 8 5 13 6-1 14-6 19-13 24-7-5-12-10-13-24 5-1 9-2 13-6Zm0 6 5 9-5 9-5-9Z',
  智力: 'M32 27q-6-6-14-5v17q8-1 14 5 6-6 14-5V22q-8-1-14 5v17M22 27l6 2m-6 3 6 2m14-7-6 2m6 3-6 2M32 16v5',
  精神: 'M16 32Q32 12 48 32 32 52 16 32Zm16-9 4 9-4 9-4-9ZM32 15v5m0 24v5M20 20l3 3m18 0 3-3M20 44l3-3m18 0 3 3',
};
</script>
<style scoped>
.astra-overview {
  font-family: var(--astra-serif);
  text-align: center;
}
.stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  align-items: start;
}
button {
  appearance: none;
  background: none;
  border: 0;
  padding: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.stats button {
  display: grid;
  justify-items: center;
  gap: var(--stat-gap, 8px);
  font-size: calc(var(--astra-small, 15px) + var(--ci-font-size-adjust, 0px));
  letter-spacing: 0.12em;
  color: #dbe4f9;
  opacity: 1;
}
.stats button:disabled {
  cursor: default;
}
.stats svg {
  width: var(--sigil, 65px);
  max-width: 94%;
  color: var(--gold);
  filter: drop-shadow(0 0 8px #efc07033);
}
.stats strong {
  font:
    normal var(--score, 38px)/1 Georgia,
    serif;
  color: #fff6df;
  letter-spacing: 0.015em;
}
.stats i {
  border: solid var(--gold);
  border-width: 0 1px 1px 0;
  width: 6px;
  height: 6px;
  transform: rotate(45deg);
}
.stats [aria-expanded='true'] i {
  transform: rotate(225deg);
}
.stats button:enabled:hover svg,
.quote:hover {
  color: white;
  filter: drop-shadow(0 0 6px #ffe1a98c);
}
.formula {
  padding-top: 10px;
  font: 16px/1.5 var(--astra-serif);
  overflow-wrap: anywhere;
}
.astra-overview .warn {
  color: #ff9897;
  border-color: currentColor;
}
.quote {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  margin-top: var(--quote-gap, 42px);
  padding: 0 4%;
  box-sizing: border-box;
  color: #fff4e0;
  text-shadow: 0 2px 6px #101835;
  font-size: calc(var(--quote-size, 19px) + var(--ci-font-size-adjust, 0px));
  line-height: 1.85;
  letter-spacing: 0.04em;
  text-wrap: balance;
}
.quote:before {
  content: '“';
  font:
    var(--quote-mark, 62px)/0.8 Georgia,
    serif;
  color: var(--gold);
  align-self: start;
}
.quote span {
  flex: 1;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.quote svg {
  width: 16px;
  color: var(--gold);
}
@container char-info-viewer (max-width: 900px) {
  .quote {
    line-height: 1.55;
    gap: 6px;
    padding: 0;
    letter-spacing: 0.02em;
  }
  .quote span {
    -webkit-line-clamp: 2;
  }
  .stats button {
    line-height: 1.25;
  }
  .formula {
    font-size: 14px;
  }
}
</style>
