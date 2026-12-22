<template>
  <section>
    <SirenDreamWhale />
    <div class="measures">
      <button
        v-for="a in attributes"
        :key="a.key"
        type="button"
        :aria-pressed="a.showFormula"
        :class="{ warning: a.isTotalAbnormal || a.hasFormulaWarning }"
        @click="$emit('toggleAttributeFormula', a.key)"
      >
        <span>{{ a.short }}</span>
        <b v-if="!a.showFormula || !a.formula" class="siren-value">{{ a.total }}</b>
        <small v-else
          ><template v-for="part in a.formulaParts" :key="part.index"
            ><span v-if="part.index">+</span><span :class="{ warning: part.isWarning }">{{ part.text }}</span></template
          ></small
        >
      </button>
    </div>
    <div v-if="resourceBoxes.length" class="resources">
      <span v-for="r in resourceBoxes" :key="r.key">{{ r.label }} {{ r.value }}</span>
    </div>
    <button
      v-if="entranceQuoteText"
      class="lullaby"
      type="button"
      aria-label="查看完整台词"
      @click="$emit('openEntranceQuote')"
    >
      {{ entranceQuoteText }}
    </button>
  </section>
</template>
<script setup lang="ts">
import type { ResourceBox } from '../../../services/characterViewModel';
import type { AttributeView } from '../types';
import SirenDreamWhale from './SirenDreamWhale.vue';
defineProps<{ attributes: AttributeView[]; resourceBoxes: ResourceBox[]; entranceQuoteText?: string }>();
defineEmits<{ toggleAttributeFormula: [key: string]; openEntranceQuote: [] }>();
</script>
<style scoped>
section {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-evenly;
  gap: 12px;
  min-height: 100%;
  container-type: inline-size;
  font-family: var(--siren-serif);
}
svg {
  max-width: 500px;
}
.measures {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  width: 100%;
  padding: 18px 0;
  background:
    linear-gradient(90deg, transparent, #ddc6aa, transparent) top center/100% 1px no-repeat,
    linear-gradient(90deg, transparent, #ddc6aa, transparent) bottom center/100% 1px no-repeat;
}
button {
  font: inherit;
  cursor: pointer;
  color: inherit;
  background: none;
  border: none;
  padding: 0;
}
.measures button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  position: relative;
  line-height: 1.2;
  color: #e4cdb4;
  letter-spacing: 0.13em;
  font-size: calc(3.4cqw + var(--ci-font-size-adjust, 0px));
}
.measures button + button::before {
  content: '';
  position: absolute;
  left: 0;
  height: 100%;
  width: 1px;
  background: linear-gradient(transparent, #d4e4ed77, transparent);
}
b {
  font-size: 7.7cqw;
  letter-spacing: 0;
  color: #f6f4ef;
  font-weight: normal;
}
small {
  font-size: 3cqw;
  overflow-wrap: anywhere;
  max-width: 90%;
}
.measures button:hover,
.measures button[aria-pressed='true'] {
  background: linear-gradient(transparent, #ddf6ff12, transparent);
  color: white;
}
.warning,
.warning b {
  color: #ffbaae;
}
.resources {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  font:
    14px Georgia,
    serif;
  color: #acddea;
  gap: 1.3em;
}
.lullaby {
  width: 94%;
  position: relative;
  color: #fff3ee;
  font-size: calc(clamp(16px, 4.1cqw, 20px) + var(--ci-font-size-adjust, 0px));
  line-height: 1.95;
  letter-spacing: 0.05em;
  text-wrap: balance;
  padding: 14px 4%;
}
.lullaby::before,
.lullaby::after {
  position: absolute;
  font: 48px Georgia;
  color: #e0be9f;
  line-height: 1;
}
.lullaby::before {
  content: '“';
  left: 0;
  top: -6px;
}
.lullaby::after {
  content: '”';
  right: 0;
  bottom: -14px;
}
</style>
