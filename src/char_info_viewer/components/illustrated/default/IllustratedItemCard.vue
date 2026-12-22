<template>
  <article
    class="illustrated-list-item"
    :class="[
      qualityClass(item),
      {
        'is-compact-row': isCompactVariant,
        'is-compact-skill': isSkillVariant,
        'is-compact-holding': isHoldingVariant,
      },
    ]"
  >
    <div class="illustrated-list-item-header">
      <h3>
        <span
          v-if="isSkillVariant"
          class="illustrated-skill-kind-marker"
          :class="`is-${skillKind}`"
          :aria-label="skillKindLabel"
          role="img"
        >
          {{ skillKindSymbol }}
        </span>
        {{ itemName(item) }}
      </h3>
      <span v-if="!isSkillVariant && subtitle" class="illustrated-list-item-type">{{ subtitle }}</span>
      <span v-else-if="cost" class="illustrated-skill-cost"><small>消耗</small>{{ cost }}</span>
    </div>

    <div class="illustrated-list-item-body">
      <div v-if="tags.length > 0" class="illustrated-tags">
        <span v-for="tag in tags" :key="tag" class="illustrated-tag">{{ tag }}</span>
      </div>

      <p v-if="cost && !isSkillVariant" class="illustrated-line"><span>消耗</span>{{ cost }}</p>
      <p v-if="position" class="illustrated-line"><span>位置</span>{{ position }}</p>
      <p v-if="quantity" class="illustrated-line"><span>数量</span>{{ quantity }}</p>

      <ul v-if="effects.length > 0" class="illustrated-effect-list">
        <li v-for="entry in effects" :key="`${entry.name}-${entry.content}`" class="illustrated-effect-item">
          <span v-if="!entry.fallback" class="illustrated-effect-name">{{ entry.name }}</span>
          <span class="illustrated-effect-text">{{ entry.content }}</span>
        </li>
      </ul>

      <div v-if="statusLines.length > 0" class="illustrated-status-lines">
        <p v-for="line in statusLines" :key="line.label" class="illustrated-line">
          <span>{{ line.label }}</span>{{ line.value }}
        </p>
      </div>

      <p v-if="description" class="illustrated-description">{{ description }}</p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import {
  itemCost,
  itemDescription,
  itemEffectEntriesOrDescription,
  itemName,
  itemPosition,
  itemQuality,
  itemQuantity,
  itemTags,
  itemType,
  qualityClass,
  statusEffectDuration,
  statusEffectLayers,
  statusEffectSource,
  type ItemObject,
} from '../../../services/characterViewModel';

const props = withDefaults(
  defineProps<{
    item: ItemObject;
    showCost?: boolean;
    variant?: 'item' | 'skill' | 'holding' | 'status';
  }>(),
  {
    showCost: false,
    variant: 'item',
  },
);

const tags = computed(() => itemTags(props.item));
const quality = computed(() => itemQuality(props.item));
const typeText = computed(() => itemType(props.item));
const position = computed(() => itemPosition(props.item));
const quantity = computed(() => itemQuantity(props.item));
const isSkillVariant = computed(() => props.variant === 'skill');
const isHoldingVariant = computed(() => props.variant === 'holding');
const isCompactVariant = computed(() => isSkillVariant.value || isHoldingVariant.value);
const skillKind = computed<'active' | 'passive' | 'other'>(() => {
  const type = typeText.value.trim();
  if (type.includes('被动')) return 'passive';
  if (type.includes('主动')) return 'active';
  return 'other';
});
const skillKindSymbol = computed(() => {
  if (skillKind.value === 'active') return '◆';
  if (skillKind.value === 'passive') return '◎';
  return '✦';
});
const skillKindLabel = computed(() => {
  const type = typeText.value.trim();
  return type ? `${type}技能` : '技能';
});
const subtitle = computed(() => [quality.value, typeText.value].filter(Boolean).join(' / '));
const effects = computed(() => itemEffectEntriesOrDescription(props.item));
const description = computed(() => {
  const text = itemDescription(props.item);
  if (!text) return '';

  const isDescriptionFallback =
    effects.value.length === 1 && effects.value[0].fallback && effects.value[0].content === text;
  return isDescriptionFallback ? '' : text;
});
const cost = computed(() => (props.showCost ? itemCost(props.item) : ''));
const statusLines = computed(() => {
  if (props.variant !== 'status') return [];
  return [
    { label: '层数', value: statusEffectLayers(props.item) },
    { label: '剩余时间', value: statusEffectDuration(props.item) },
    { label: '来源', value: statusEffectSource(props.item) },
  ].filter(line => line.value);
});
</script>

<style scoped>
.illustrated-list-item {
  position: relative;
  margin-bottom: 24px;
  padding: 24px 32px;
  border: 1px solid var(--illustrated-border-faint);
  border-radius: 2px;
  background: var(--illustrated-surface-card);
  box-shadow: var(--illustrated-item-shadow);
  --item-color: var(--illustrated-race-accent);
}

.illustrated-list-item.quality-mythic {
  --item-color: #f21455;
}

.illustrated-list-item.quality-legendary {
  --item-color: #d4af37;
}

.illustrated-list-item.quality-epic {
  --item-color: #cf95ff;
}

.illustrated-list-item.quality-rare {
  --item-color: #62bbff;
}

.illustrated-list-item.quality-uncommon {
  --item-color: #7be495;
}

.illustrated-list-item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.illustrated-list-item h3 {
  display: flex;
  align-items: center;
  margin: 0;
  color: var(--illustrated-fg);
  font-size: calc(20px + var(--ci-font-size-adjust, 0px));
  font-weight: 700;
  text-shadow: var(--illustrated-heading-shadow);
}

.illustrated-list-item h3::before {
  content: '✦';
  margin-right: 12px;
  color: var(--item-color);
  font-size: calc(20px + var(--ci-font-size-adjust, 0px));
  font-weight: 400;
  text-shadow: var(--illustrated-item-marker-shadow);
}

.illustrated-list-item-type {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 20px;
  color: var(--item-color);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', serif;
  font-size: calc(13px + var(--ci-font-size-adjust, 0px));
  font-weight: 700;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.illustrated-list-item-type::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(90deg, transparent, currentColor, transparent);
  opacity: 0.15;
}

.illustrated-list-item-type::after {
  content: '';
  position: absolute;
  inset: 0;
  border-top: 1px solid currentColor;
  border-bottom: 1px solid currentColor;
  opacity: 0.4;
  mask-image: linear-gradient(90deg, transparent, black 20%, black 80%, transparent);
  -webkit-mask-image: linear-gradient(90deg, transparent, black 20%, black 80%, transparent);
}

.illustrated-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.illustrated-tag {
  padding: 4px 12px;
  border: 1px solid var(--illustrated-tag-border-color);
  border-radius: var(--illustrated-tag-radius);
  background: var(--illustrated-surface-tag);
  color: var(--illustrated-fg-muted);
  font-size: calc(12px + var(--ci-font-size-adjust, 0px));
  box-shadow: var(--illustrated-tag-shadow);
}

.illustrated-effect-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.illustrated-effect-item {
  color: var(--illustrated-fg-soft);
  line-height: 1.7;
}

.illustrated-effect-name,
.illustrated-line span {
  display: inline-block;
  margin-right: 8px;
  color: var(--item-color);
  font-weight: 700;
}

.illustrated-effect-text,
.illustrated-description,
.illustrated-line {
  color: var(--illustrated-fg-soft);
  white-space: pre-line;
}

.illustrated-description,
.illustrated-line {
  margin: 8px 0 0;
  line-height: 1.7;
}

.illustrated-status-lines {
  margin-top: 10px;
}

.illustrated-list-item.is-compact-row {
  margin: 10px 4px;
  padding: 16px 18px 16px 20px;
  border: var(--illustrated-compact-row-border);
  border-left: var(--illustrated-compact-row-border-left-width) solid var(--item-color);
  border-bottom: 1px solid var(--illustrated-compact-divider-color);
  border-radius: var(--illustrated-compact-row-radius);
  background: var(--illustrated-compact-row-background);
  box-shadow: var(--illustrated-item-shadow);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.illustrated-list-item.is-compact-row:hover {
  transform: var(--illustrated-compact-row-hover-transform);
  box-shadow: var(--illustrated-compact-row-hover-shadow);
}

.illustrated-list-item.is-compact-row .illustrated-list-item-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) max-content;
  align-items: start;
  gap: 10px;
  margin-bottom: 7px;
  padding: 0;
  border: 0;
}

.illustrated-list-item.is-compact-row h3 {
  min-width: 0;
  margin: 0;
  font-size: calc(17px + var(--ci-font-size-adjust, 0px));
  line-height: 1.38;
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
}

.illustrated-list-item.is-compact-row h3::before {
  margin-right: 7px;
  font-size: calc(12px + var(--ci-font-size-adjust, 0px));
}

.illustrated-list-item.is-compact-skill h3::before {
  content: none;
}

.illustrated-skill-kind-marker {
  flex: 0 0 auto;
  margin-right: 8px;
  color: var(--item-color);
  font-size: calc(15px + var(--ci-font-size-adjust, 0px));
  font-weight: 600;
  line-height: 1;
  text-shadow: var(--illustrated-skill-marker-shadow);
}

.illustrated-skill-cost {
  max-width: 150px;
  color: var(--illustrated-skill-cost-fg);
  font-size: calc(12px + var(--ci-font-size-adjust, 0px));
  line-height: 1.4;
  text-align: right;
}

.illustrated-skill-cost small {
  display: block;
  color: var(--illustrated-skill-cost-label-fg);
  font-size: inherit;
  font-weight: 700;
}

.illustrated-list-item.is-compact-holding .illustrated-list-item-header {
  grid-template-columns: minmax(0, 1fr);
}

.illustrated-list-item.is-compact-holding .illustrated-list-item-type {
  justify-self: start;
  padding: 2px 0 0 19px;
  font-size: calc(12.5px + var(--ci-font-size-adjust, 0px));
  letter-spacing: 0.06em;
}

.illustrated-list-item.is-compact-holding .illustrated-list-item-type::before,
.illustrated-list-item.is-compact-holding .illustrated-list-item-type::after {
  display: none;
}

.illustrated-list-item.is-compact-row .illustrated-list-item-body {
  padding-left: 20px;
}

.illustrated-list-item.is-compact-row .illustrated-tags {
  gap: 6px;
  margin-bottom: 10px;
}

.illustrated-list-item.is-compact-row .illustrated-tag {
  padding: 3px 10px;
  font-size: calc(12.5px + var(--ci-font-size-adjust, 0px));
  font-weight: 600;
  line-height: 1.35;
}

.illustrated-list-item.is-compact-row .illustrated-effect-list {
  gap: 8px;
}

.illustrated-list-item.is-compact-row .illustrated-effect-item {
  margin: 0;
  font-size: calc(14.5px + var(--ci-font-size-adjust, 0px));
  line-height: 1.68;
}

.illustrated-list-item.is-compact-row .illustrated-effect-name {
  padding: 1px 8px;
  border: 1px solid color-mix(in srgb, var(--item-color) 38%, transparent);
  border-radius: 5px;
  background: color-mix(in srgb, var(--item-color) 15%, var(--illustrated-compact-effect-name-background));
  color: var(--illustrated-compact-effect-name-fg);
  font-size: calc(13.5px + var(--ci-font-size-adjust, 0px));
  line-height: 1.45;
}

.illustrated-list-item.is-compact-row .illustrated-effect-text {
  color: var(--illustrated-compact-effect-text-fg);
  font-size: inherit;
  line-height: inherit;
}

.illustrated-list-item.is-compact-row .illustrated-description {
  margin: 10px 0 0;
  padding-top: 8px;
  border-top: 1px dashed rgba(120, 145, 170, 0.25);
  color: var(--illustrated-compact-row-description-fg);
  font-family: 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
  font-size: calc(13.5px + var(--ci-font-size-adjust, 0px));
  font-style: normal;
  line-height: 1.62;
}

@container char-info-viewer (max-width: 640px) {
  .illustrated-list-item {
    padding: 20px;
  }

  .illustrated-list-item-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .illustrated-list-item.is-compact-row .illustrated-list-item-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    align-items: start;
    gap: 8px;
  }

  .illustrated-list-item.is-compact-skill {
    border-bottom-color: var(--illustrated-compact-mobile-divider-color);
    background: var(--illustrated-compact-skill-background);
  }

  .illustrated-list-item.is-compact-skill .illustrated-skill-cost {
    padding-top: 1px;
    color: var(--illustrated-compact-skill-cost-fg);
  }

  .illustrated-list-item.is-compact-skill .illustrated-skill-cost small {
    margin-bottom: 1px;
    color: var(--illustrated-compact-skill-cost-label-fg);
  }

  .illustrated-list-item.is-compact-skill .illustrated-tag {
    border-color: var(--illustrated-compact-tag-border-color);
    background: var(--illustrated-compact-tag-background);
    color: var(--illustrated-compact-tag-fg);
  }

  .illustrated-list-item.is-compact-skill .illustrated-effect-item {
    color: var(--illustrated-compact-effect-fg);
  }

  .illustrated-list-item.is-compact-skill .illustrated-effect-text {
    color: var(--illustrated-compact-effect-text-fg);
  }

  .illustrated-list-item.is-compact-skill .illustrated-description {
    color: var(--illustrated-compact-description-fg);
    opacity: 0.9;
  }

  .illustrated-list-item.is-compact-holding {
    border-bottom-color: var(--illustrated-compact-mobile-divider-color);
    background: var(--illustrated-compact-holding-background);
  }

  .illustrated-list-item.is-compact-holding .illustrated-list-item-header {
    grid-template-columns: minmax(0, 1fr) max-content;
    gap: 8px;
  }

  .illustrated-list-item.is-compact-holding h3::before {
    margin-right: 6px;
    font-size: calc(13px + var(--ci-font-size-adjust, 0px));
  }

  .illustrated-list-item.is-compact-holding .illustrated-list-item-type {
    justify-self: end;
    align-self: start;
    padding: 2px 0 0;
    color: var(--illustrated-compact-holding-type-fg);
    font-size: calc(12.5px + var(--ci-font-size-adjust, 0px));
    line-height: 1.35;
    letter-spacing: 0.04em;
    text-align: right;
  }

  .illustrated-list-item.is-compact-holding .illustrated-tag {
    border-color: var(--illustrated-compact-tag-border-color);
    background: var(--illustrated-compact-tag-background);
    color: var(--illustrated-compact-tag-fg);
  }

  .illustrated-list-item.is-compact-holding .illustrated-effect-item {
    color: var(--illustrated-compact-effect-fg);
  }

  .illustrated-list-item.is-compact-holding .illustrated-effect-text {
    color: var(--illustrated-compact-effect-text-fg);
  }

  .illustrated-list-item.is-compact-holding .illustrated-description {
    color: var(--illustrated-compact-description-fg);
    opacity: 0.9;
  }
}

@media (prefers-reduced-motion: reduce) {
  .illustrated-list-item.is-compact-row {
    transition: none;
  }

  .illustrated-list-item.is-compact-row:hover {
    transform: none;
  }
}
</style>
