<template>
  <IllustratedItemCard v-if="variant === 'status'" v-bind="$props" />
  <article v-else class="dx-entry">
    <header>
      <svg class="crest" viewBox="0 0 40 40" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true">
        <g class="shell">
          <path d="M17 33Q1 24 2 15Q3 11 8 12Q8 5 15 7Q20 0 25 7Q32 5 32 12Q37 11 38 15Q39 24 23 33Z" />
          <path d="M8 12Q11 23 20 32Q16 21 15 7M32 12Q29 23 20 32Q24 21 25 7M20 9V30" />
          <circle cx="20" cy="31" r="4.5" fill="var(--entry-accent)" />
        </g>
        <g class="melody">
          <path d="M13 28V10L33 5V23M13 15L33 10" />
          <ellipse cx="8" cy="29" rx="5" ry="3.5" fill="currentColor" />
          <ellipse cx="28" cy="24" rx="5" ry="3.5" fill="currentColor" />
          <path d="M21 26Q21 34 14 34Q21 34 21 40Q21 34 28 34Q21 34 21 26" fill="var(--entry-accent)" />
        </g>
        <g class="compass">
          <circle cx="20" cy="20" r="14" />
          <circle cx="20" cy="20" r="18" stroke-dasharray="1 4.65" />
          <path d="M20 2L24 16L38 20L24 24L20 38L16 24L2 20L16 16Z" fill="var(--entry-accent)" />
          <circle cx="20" cy="20" r="3" />
        </g>
        <g class="bubbles">
          <circle cx="16" cy="23" r="13" fill="#d4fcfa" />
          <circle cx="30" cy="10" r="6" fill="#ffe4f5" />
          <path d="M7 23Q7 16 14 15M30 29L33 22L35 29L40 31L35 33L33 39L30 33L25 31Z" fill="#fff" />
        </g>
      </svg>
      <h3>{{ itemName(item) }}</h3>
      <span v-if="meta" class="meta">{{ meta }}</span>
    </header>
    <div v-if="cost" class="cost"><span>消耗</span> {{ cost }}</div>
    <ul v-if="tags.length" class="tags">
      <li v-for="(tag, i) in tags" :key="i">{{ tag }}</li>
    </ul>
    <div v-if="effects.length" class="effects">
      <p v-for="(effect, i) in effects" :key="i">
        <strong v-if="!effect.fallback">{{ effect.name }}</strong
        >{{ effect.content }}
      </p>
    </div>
    <p v-if="description" :class="{ lore: effects.length }">{{ description }}</p>
    <ul v-if="contents.length" class="contents">
      <li v-for="(entry, i) in contents" :key="i">
        <span>{{ itemName(entry) }}</span>
        <span class="meta">{{ itemQuality(entry) }}</span>
        <b v-if="entry.数量 != null">×{{ entry.数量 }}</b>
      </li>
    </ul>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { asNamedObjectArray } from '../../../services/common';
import {
  itemCost,
  itemDescription,
  itemEffectEntries,
  itemName,
  itemQuality,
  itemTags,
  itemType,
  type ItemObject,
} from '../../../services/characterViewModel';
import IllustratedItemCard from '../default/IllustratedItemCard.vue';

const props = defineProps<{
  item: ItemObject;
  variant?: 'item' | 'skill' | 'holding' | 'status';
  showCost?: boolean;
}>();
const tags = computed(() => itemTags(props.item));
const contents = computed(() => (props.variant === 'skill' ? [] : asNamedObjectArray(props.item.内容)));
const effects = computed(() => itemEffectEntries(props.item));
const description = computed(() => itemDescription(props.item));
const cost = computed(() => (props.showCost ? itemCost(props.item) : ''));
const meta = computed(() => {
  const quantity = props.item.数量;
  return [itemQuality(props.item), itemType(props.item), quantity != null ? `×${quantity}` : '']
    .filter(Boolean)
    .join(' · ');
});
</script>

<style scoped>
.dx-entry {
  margin-top: 12px;
  padding: 17px 20px;
  overflow-wrap: anywhere;
  color: var(--entry-ink);
  font-size: calc(14.5px + var(--ci-font-size-adjust, 0px));
  line-height: 1.7;
  text-align: left;
  text-shadow: none;
}
header {
  display: flex;
  align-items: center;
  gap: 6px 10px;
  flex-wrap: wrap;
}
.crest {
  width: 29px;
  height: 29px;
  flex: none;
  color: var(--entry-ornament);
}
.crest g {
  display: none;
}
h3 {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  font-size: calc(19px + var(--ci-font-size-adjust, 0px));
  font-weight: 600;
  line-height: 1.45;
  color: var(--entry-title);
  letter-spacing: 0.035em;
}
.meta,
.cost {
  font-size: calc(13px + var(--ci-font-size-adjust, 0px));
  font-weight: 500;
}
.meta {
  color: var(--entry-secondary);
  margin-left: auto;
}
.contents {
  margin: 8px 0 0;
  list-style: none;
  padding: 0;
}
.contents li {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 6px 0;
}
.contents li + li {
  border-top: 1px solid var(--entry-line);
}
.contents b {
  min-width: 2em;
  text-align: right;
  color: var(--entry-accent);
}
.cost {
  margin-top: 6px;
  font-variant-numeric: tabular-nums;
}
.cost span {
  color: var(--entry-secondary);
  margin-right: 4px;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  margin: 10px 0 0;
  padding: 0;
  gap: 4px 0;
  list-style: none;
  color: var(--entry-accent);
  font-size: calc(13px + var(--ci-font-size-adjust, 0px));
  line-height: 1.5;
  font-weight: 500;
}
.effects,
article > p {
  margin: 12px 0 0;
}
p {
  margin: 0;
  white-space: pre-line;
}
p + p {
  margin-top: 7px;
}
strong {
  color: var(--entry-accent);
  font-weight: 600;
  margin-right: 0.65em;
}
.lore {
  padding-top: 10px;
  border-top: 1px solid var(--entry-line);
  color: var(--entry-secondary);
  font-size: calc(13.5px + var(--ci-font-size-adjust, 0px));
}
@container char-info-viewer (max-width: 640px) {
  .dx-entry {
    padding: 14px;
  }
  h3 {
    font-size: calc(17px + var(--ci-font-size-adjust, 0px));
  }
  .crest {
    width: 24px;
    height: 24px;
  }
}
</style>
