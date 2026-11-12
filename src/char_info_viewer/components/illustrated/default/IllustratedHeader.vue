<template>
  <header ref="headerElement" class="illustrated-header" :class="{ compact, 'has-wrapped-name': hasWrappedName }">
    <h1 class="illustrated-name" :aria-label="shownName === vm.nameText ? undefined : vm.nameText">
      {{ shownName }}
    </h1>
    <span ref="nameMeasurementElement" class="illustrated-name illustrated-name-measure" aria-hidden="true">
      {{ shownName }}
    </span>

    <div v-if="metaItems.length > 0" class="illustrated-subtitle">
      <span v-for="(item, index) in metaItems" :key="`${index}-${item}`" class="illustrated-meta-item">
        <span v-if="index > 0" class="illustrated-meta-sep">◆</span>
        <span class="illustrated-meta-text">{{ item }}</span>
      </span>
    </div>

    <div class="illustrated-level-tier">
      <span class="illustrated-level">LV. {{ vm.levelText }}</span>
      <span class="illustrated-badge-separator">✦</span>
      <span class="illustrated-tier">{{ vm.tierText }}</span>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import type { CharacterViewModel } from '../../../services/characterViewModel';

const props = withDefaults(
  defineProps<{
    vm: CharacterViewModel;
    compact?: boolean;
    displayName?: string;
  }>(),
  {
    compact: false,
    displayName: undefined,
  },
);

const metaItems = computed(() =>
  [props.vm.raceText, props.vm.identityText, props.vm.classText].filter(item => item && item !== '-'),
);
const shownName = computed(() => props.displayName ?? props.vm.nameText);
const emit = defineEmits<{
  layoutChange: [];
}>();
const headerElement = ref<HTMLElement | null>(null);
const nameMeasurementElement = ref<HTMLElement | null>(null);
const hasWrappedName = ref(false);
let nameLayoutFrame: number | undefined;
let nameResizeObserver: ResizeObserver | undefined;

function updateNameLayout(): void {
  if (nameLayoutFrame !== undefined) cancelAnimationFrame(nameLayoutFrame);

  nameLayoutFrame = requestAnimationFrame(() => {
    nameLayoutFrame = undefined;
    const header = headerElement.value;
    const measurement = nameMeasurementElement.value;
    if (!header || !measurement) return;

    const nextHasWrappedName = measurement.scrollWidth > header.clientWidth + 1;
    if (nextHasWrappedName === hasWrappedName.value) return;

    hasWrappedName.value = nextHasWrappedName;
    emit('layoutChange');
  });
}

onMounted(() => {
  nameResizeObserver = new ResizeObserver(updateNameLayout);
  if (headerElement.value) nameResizeObserver.observe(headerElement.value);
  if (nameMeasurementElement.value) nameResizeObserver.observe(nameMeasurementElement.value);
  void nextTick(updateNameLayout);
});

onBeforeUnmount(() => {
  if (nameLayoutFrame !== undefined) cancelAnimationFrame(nameLayoutFrame);
  nameResizeObserver?.disconnect();
});

watch(shownName, updateNameLayout, { flush: 'post' });
</script>

<style scoped>
.illustrated-header {
  position: relative;
  container-type: inline-size;
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-bottom: 24px;
  text-align: center;
}

.illustrated-header:not(.compact) {
  min-height: var(--illustrated-header-min-height);
  justify-content: center;
}

.illustrated-level-tier {
  order: var(--illustrated-level-order);
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 8px;
  margin-bottom: 2px;
  padding: var(--illustrated-level-badge-padding);
  border: var(--illustrated-level-badge-border);
  border-radius: var(--illustrated-level-badge-radius);
  background: var(--illustrated-level-badge-background);
  box-shadow: var(--illustrated-level-badge-shadow);
}

.illustrated-level-tier::before,
.illustrated-level-tier::after {
  content: '';
  position: absolute;
  top: 50%;
  width: var(--illustrated-level-line-width);
  height: var(--illustrated-level-line-height);
  background: var(--illustrated-level-line-background);
  transform: translateY(-50%);
}

.illustrated-level-tier::before {
  right: 100%;
  margin-right: 16px;
}

.illustrated-level-tier::after {
  left: 100%;
  margin-left: 16px;
}

.illustrated-level,
.illustrated-tier {
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Noto Sans SC', serif;
  font-size: calc(var(--illustrated-level-font-size, 13px) + var(--ci-font-size-adjust, 0px));
  font-weight: 700;
  letter-spacing: var(--illustrated-level-letter-spacing);
  text-shadow: var(--illustrated-tier-shadow);
}

.illustrated-level {
  color: var(--illustrated-level-fg);
}

.illustrated-tier {
  color: var(--illustrated-level-fg);
}

.illustrated-badge-separator {
  margin: 0 16px;
  color: var(--illustrated-badge-separator-fg);
  font-size: calc(10px + var(--ci-font-size-adjust, 0px));
}

.illustrated-name {
  display: -webkit-box;
  max-width: 100%;
  margin: 0 0 4px;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: var(--illustrated-name-fg);
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Noto Sans SC', serif;
  font-size: calc(clamp(30px, 4.2cqw, 38px) + var(--ci-font-size-adjust, 0px));
  font-weight: 700;
  line-height: 1.12;
  text-shadow: var(--illustrated-name-shadow);
  letter-spacing: var(--illustrated-name-letter-spacing);
  filter: var(--illustrated-name-filter);
}

.illustrated-header.has-wrapped-name .illustrated-name {
  font-size: calc(clamp(26px, 3.7cqw, 32px) + var(--ci-font-size-adjust, 0px));
}

.illustrated-header.has-wrapped-name .illustrated-name-measure {
  font-size: calc(clamp(30px, 4.2cqw, 38px) + var(--ci-font-size-adjust, 0px));
}

.illustrated-subtitle {
  display: flex;
  max-height: 3em;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: var(--illustrated-subtitle-padding);
  border: var(--illustrated-subtitle-border);
  border-top: var(--illustrated-subtitle-border-top);
  border-bottom: var(--illustrated-subtitle-border-bottom);
  border-radius: var(--illustrated-subtitle-border-radius);
  background: var(--illustrated-subtitle-background);
  box-shadow: var(--illustrated-subtitle-shadow);
  color: var(--illustrated-subtitle-fg);
  font-size: calc(var(--illustrated-subtitle-font-size, 14px) + var(--ci-font-size-adjust, 0px));
  font-weight: var(--illustrated-subtitle-font-weight);
  letter-spacing: var(--illustrated-subtitle-letter-spacing);
  line-height: 1.5;
  overflow: hidden;
  text-shadow: var(--illustrated-heading-shadow);
}

.illustrated-meta-item {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.illustrated-meta-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.illustrated-meta-sep {
  display: inline-block;
  flex: 0 0 auto;
  color: var(--illustrated-meta-separator-fg);
  font-size: calc(10px + var(--ci-font-size-adjust, 0px));
  transform: scale(0.8) rotate(45deg);
}

@container char-info-viewer (min-width: 901px) {
  .illustrated-header.overview-density-compact:not(.compact) {
    gap: 6px;
    min-height: 128px;
    margin-bottom: 16px;
  }

  .illustrated-header.overview-density-compact:not(.compact) .illustrated-level-tier {
    margin-bottom: 8px;
  }

  .illustrated-header.overview-density-compact:not(.compact) .illustrated-name {
    font-size: calc(clamp(28px, 3.8cqw, 34px) + var(--ci-font-size-adjust, 0px));
  }

  .illustrated-header.overview-density-dense:not(.compact) {
    gap: 4px;
    min-height: 104px;
    margin-bottom: 10px;
  }

  .illustrated-header.overview-density-dense:not(.compact) .illustrated-level-tier {
    margin-bottom: 4px;
  }

  .illustrated-header.overview-density-dense:not(.compact) .illustrated-name {
    font-size: calc(clamp(25px, 3.4cqw, 30px) + var(--ci-font-size-adjust, 0px));
  }

  .illustrated-header.overview-density-dense:not(.compact) .illustrated-subtitle {
    font-size: calc(var(--illustrated-subtitle-font-size, 12px) + var(--ci-font-size-adjust, 0px));
    line-height: 1.35;
  }
}

@container char-info-viewer (max-width: 640px) {
  .illustrated-header {
    margin-bottom: 20px;
  }

  .illustrated-name {
    font-size: calc(30px + var(--ci-font-size-adjust, 0px));
  }
}

.illustrated-header.compact {
  gap: 8px;
  margin-bottom: 0;
}

.illustrated-header.compact .illustrated-level-tier {
  margin-bottom: 4px;
}

.illustrated-header.compact .illustrated-name {
  font-size: calc(30px + var(--ci-font-size-adjust, 0px));
}

.illustrated-header.compact .illustrated-subtitle {
  font-size: calc(var(--illustrated-subtitle-font-size, 12px) + var(--ci-font-size-adjust, 0px));
}

@media (max-width: 420px) {
  .illustrated-header.compact .illustrated-name {
    font-size: calc(26px + var(--ci-font-size-adjust, 0px));
  }

  .illustrated-header.compact .illustrated-level,
  .illustrated-header.compact .illustrated-tier {
    font-size: calc(var(--illustrated-level-font-size, 12px) + var(--ci-font-size-adjust, 0px));
  }
}

.illustrated-header .illustrated-name.illustrated-name-measure {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  width: max-content;
  max-width: none;
  margin: 0;
  overflow: visible;
  visibility: hidden;
  pointer-events: none;
  white-space: nowrap;
  text-wrap: nowrap;
  -webkit-line-clamp: unset;
}
</style>
