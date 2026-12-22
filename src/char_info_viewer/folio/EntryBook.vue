<template>
  <div class="entry-book" :class="tab">
    <section v-for="group in groups" :key="group.key" class="book-section">
      <h3 v-if="group.title" class="subsection-title">{{ group.title }}</h3>
      <article v-for="(entry, index) in group.entries" :key="index" class="book-entry" :class="entry.grade">
        <div class="entry-head">
          <div class="entry-line">
            <h4>{{ entry.name }}</h4>
            <span v-if="entry.quality" class="quality">{{ entry.quality }}</span>
            <b v-if="entry.quantity" class="count">× {{ entry.quantity }}</b>
          </div>
          <SkillCost v-if="entry.cost" class="cost" :text="entry.cost" />
          <div v-if="entry.meta.length" class="metadata terms">
            <span v-for="(tag, i) in entry.meta" :key="i">{{ tag }}</span>
          </div>
        </div>
        <div v-if="entry.effects.length" class="effects">
          <div v-for="(effect, i) in entry.effects" :key="i" class="effect-line">
            <strong v-if="!effect.fallback">{{ effect.name }}</strong
            ><EntryText class="prose" :text="effect.content" />
          </div>
        </div>
        <div v-else-if="!entry.description" class="metadata">效果：无</div>
        <EntryText v-if="entry.description" class="lore" :text="entry.description" />
      </article>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import EntryText from './EntryText.vue';
import SkillCost from './SkillCost.vue';
import { skillCostText } from './entryText';
import {
  itemName,
  itemQuality,
  itemCost,
  itemType,
  itemTags,
  itemEffectEntries,
  itemDescription,
  qualityClass,
  itemQuantity,
  itemPosition,
  type CharacterViewModel,
  type ItemObject,
} from '../services/characterViewModel';
const props = defineProps<{ tab: 'skills' | 'equipment' | 'inventory'; vm: CharacterViewModel }>();
function describe(item: ItemObject) {
  const name = itemName(item),
    quality = itemQuality(item),
    type = itemType(item),
    tags = itemTags(item);
  const grade = /唯一|unique/i.test(quality) ? 'quality-unique' : qualityClass(item);
  const skill = props.tab === 'skills';
  const cost = skill ? skillCostText(itemCost(item)) : '';
  // Keep arbitrary worldbook tags in source order, without inferring their meaning.
  const meta = skill ? tags : [type, props.tab === 'equipment' ? itemPosition(item) : '', ...tags].filter(Boolean);
  return {
    name,
    quality: skill ? [type, quality].filter(Boolean).join(' · ') : quality,
    grade,
    meta,
    cost,
    quantity: props.tab === 'inventory' ? itemQuantity(item) : '',
    effects: itemEffectEntries(item),
    description: itemDescription(item),
  };
}
const groups = computed(() => {
  const { tab, vm } = props;
  if (tab === 'inventory') return vm.inventorySections.map(s => ({ ...s, entries: s.items.map(describe) }));
  return [{ key: tab, title: '', entries: (tab === 'skills' ? vm.skills : vm.equipments).map(describe) }];
});
</script>
<style scoped lang="scss">
.entry-book {
  --font-adjust: var(--ci-font-size-adjust, 0px);
  --heading: color-mix(in srgb, var(--ink) 40%, white);
  --brass: #e6c890;
  --rule: color-mix(in srgb, var(--ink) 20%, transparent);
  font: 400 calc(15px + var(--font-adjust))/1.8 var(--ci-normal-text);
  overflow-wrap: anywhere;
  color: var(--ink);
  text-shadow: none;
}
.day .entry-book {
  --heading: #18253a;
  --brass: #845623;
}
.entry-book + .entry-book,
.book-section + .book-section {
  margin-top: 26px;
}
.book-entry {
  --accent: var(--muted);
  padding: 4px 0 23px;
  &.quality-uncommon {
    --accent: #92d3b7;
  }
  &.quality-rare {
    --accent: #95c7f4;
  }
  &.quality-epic {
    --accent: #cfb2f1;
  }
  &.quality-legendary {
    --accent: var(--brass);
  }
  &.quality-mythic {
    --accent: #ffaca6;
  }
  &.quality-unique {
    --accent: #f1bbb9;
  }
}
.day .book-entry {
  &.quality-uncommon {
    --accent: #266952;
  }
  &.quality-rare {
    --accent: #225f94;
  }
  &.quality-epic {
    --accent: #755193;
  }
  &.quality-mythic {
    --accent: #a6373d;
  }
  &.quality-unique {
    --accent: #96425d;
  }
}
.book-entry + .book-entry {
  padding-top: 23px;
  border-top: 1px solid var(--rule);
}
.entry-line,
.metadata {
  display: flex;
  align-items: baseline;
  gap: 3px 12px;
}
.entry-line h4 {
  margin: 0 !important;
  flex: 1;
  min-width: 0;
  text-wrap: balance;
  font: 700 calc(clamp(20px, 3.4cqw, 24px) + var(--font-adjust))/1.4 var(--serif);
  color: var(--heading);
  letter-spacing: 0.035em;
}
.quality,
.metadata {
  font-size: calc(13px + var(--font-adjust));
  line-height: 1.7;
  color: var(--muted);
}
.quality {
  color: var(--accent);
  letter-spacing: 0.1em;
  max-width: 30%;
}
.metadata {
  flex-wrap: wrap;
  margin-top: 4px;
  color: var(--section);
}
.terms {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.15em;
  max-width: 100%;
  overflow: clip;
  span {
    position: relative;
    max-width: 100%;
  }
  span + span::before {
    content: '·';
    position: absolute;
    right: 100%;
    width: 1.15em;
    text-align: center;
  }
}
.lore {
  display: block;
  margin-top: 10px;
  color: var(--muted);
  font-size: calc(14px + var(--font-adjust));
  white-space: pre-line;
  text-wrap: pretty;
}
.effects {
  margin-top: 13px;
}
.effect-line + .effect-line {
  margin-top: 6px;
}
.effect-line strong {
  color: var(--brass);
  font-weight: 600;
}
.effect-line strong::after {
  content: '——';
  margin-inline: 0.35em;
  color: var(--muted);
  font-weight: 400;
}
.prose {
  white-space: pre-line;
}
.entry-book:not(.inventory) .entry-line {
  flex-wrap: wrap;
  h4 {
    flex: 0 1 auto;
  }
  .quality {
    max-width: 100%;
  }
}
.cost {
  margin-top: 7px;
  font-size: calc(14px + var(--font-adjust));
  color: var(--ink);
}
.skills,
.equipment {
  .entry-line {
    padding-bottom: 7px;
    border-bottom: 1px solid var(--line);
  }
  .metadata {
    margin-top: 7px;
  }
  .cost + .metadata {
    margin-top: 3px;
  }
  .book-entry + .book-entry {
    border: 0;
    padding-top: 12px;
  }
  .effect-line strong {
    display: block;
  }
  .effect-line strong::after {
    content: none;
  }
}
@container char-info-viewer (width >= 520px) {
  .skills .effect-line,
  .equipment .effect-line {
    display: grid;
    grid-template-columns: 5.5em minmax(0, 1fr);
    column-gap: 0.5em;
    .prose:only-child {
      grid-column: 1/-1;
    }
  }
}
.inventory {
  .book-entry {
    padding-block: 13px;
  }
  .entry-line h4 {
    font-size: calc(17px + var(--font-adjust));
  }
  .count {
    font: 600 calc(17px + var(--font-adjust))/1.45 var(--ci-normal-number);
    color: var(--heading);
    font-variant-numeric: lining-nums tabular-nums;
    text-align: right;
    min-width: 3em;
    max-width: 30%;
  }
  .effects,
  .lore {
    margin-top: 5px;
  }
  .metadata {
    color: var(--muted);
  }
}
@container char-info-viewer (width < 520px) {
  .entry-line {
    column-gap: 8px;
  }
  .book-entry {
    padding-bottom: 18px;
  }
  .book-entry + .book-entry {
    padding-top: 18px;
  }
}
</style>
