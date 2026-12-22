<template>
  <article
    ref="article"
    class="folio ci-normal-fonts"
    :data-rank="frame.rank"
    :data-race="mark.frame"
    :class="[night ? 'register' : doc.kind, { folded, sharing, night, day: night && light, papers: !night }]"
    :style="{
      ...mark.colors,
      ...frame.style,
      '--pennant': pennant,
      '--faction-ink': !night && frame.rank > 1 && doc.kind === 'register' ? mark.faction?.color : undefined,
      '--tier-color': mark.theme.tierHex,
      '--tier-color-rgb': mark.theme.tierRgb,
      '--race-color': 'var(--gold)',
      '--race-color-rgb': mark.theme.raceRgb,
    }"
  >
    <EmblemWatermark v-if="night" class="folio-insignia" :data="data" />
    <NightHeading
      v-if="night"
      :vm="vm"
      :frame="frame"
      :folded="folded"
      :effects-enabled="effectsEnabled && !sharing"
      :collapsible="canFold"
      @click="folded = !folded"
    />
    <slot v-else name="paperHeading" v-bind="{ frame, doc, mark, vm, folded, sharing, toggleFold }" />
    <div v-if="night && folded" class="quick-stats">
      <div class="quick-attributes">
        <span v-for="a in attributes" :key="a.key" :class="{ peak: +a.total === peak, warning: a.isTotalAbnormal }">
          {{ a.short }} <b>{{ a.total }}</b>
        </span>
      </div>
      <Vitals :resources="vm.resourceBoxes" compact />
    </div>
    <DefaultCharacterSheet
      v-show="!night || !folded"
      v-bind="$attrs"
      :vm="vm"
      :data="data"
      :theme="mark.theme"
      :attributes="attributes"
      :effects-enabled="false"
      :collapse-mode-enabled="false"
      always-expand-rules=""
      auto-collapse-rules=""
      :level-gap-collapse-enabled="false"
      :level-gap-collapse-threshold="0"
      :player-level="null"
      :read-only="readOnly"
      :save-phase="savePhase ?? 'idle'"
      :show-import-menu="showImportMenu"
      @toggle-attribute-formula="toggle"
    >
      <template v-if="!folded" #resources>
        <Vitals :resources="vm.resourceBoxes" />
      </template>
      <template v-if="night" #entries="{ tab }">
        <EntryBook :tab="tab" :vm="vm" />
      </template>
      <template v-if="night" #backstory>
        <StoryPage :text="vm.backstoryText" />
      </template>
      <template #profile>
        <Dossier :vm="vm" :personality="mark.personality" :sharing="sharing" />
      </template>
    </DefaultCharacterSheet>
  </article>
</template>
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import type { ViewerSavePhase } from '../../char_info_shared/viewerSaveUi';
import { evaluateCharacterCollapse, type CharacterCollapseOptions } from '../services/characterCollapse';
import { useNormalFonts } from '../components/normalFonts/offline';
import DefaultCharacterSheet from '../components/DefaultCharacterSheet.vue';
import { buildAttributeWarningList } from '../services/attributeWarning';
import { buildCharacterViewModel } from '../services/characterViewModel';
import type { CharacterData } from '../types';
import { heraldry } from './heraldry';
import EmblemWatermark from './EmblemWatermark.vue';
import NightHeading from './NightHeading.vue';
import Vitals from './Vitals.vue';
import EntryBook from './EntryBook.vue';
import StoryPage from './StoryPage.vue';
import Dossier from './Dossier.vue';
import { frameFor, flagFor } from './rankFrame';
import { documentFor, type Format } from './documents';

defineOptions({ inheritAttrs: false });
const article = ref<HTMLElement | null>(null);
let releaseFonts: (() => void) | undefined;
onMounted(() => {
  if (article.value) releaseFonts = useNormalFonts(article.value.ownerDocument);
});
onBeforeUnmount(() => releaseFonts?.());
const props = defineProps<{
  collapse?: CharacterCollapseOptions;
  savePhase?: ViewerSavePhase;
  effectsEnabled?: boolean;
  night: boolean;
  light: boolean;
  data: CharacterData;
  readOnly: boolean;
  showImportMenu: boolean;
  format: Format;
  sharing: boolean;
}>();
const doc = computed(() => documentFor(props.data, props.format));
const canFold = computed(() => !props.sharing && (props.collapse?.enabled ?? true));
const manualFold = ref<boolean | null>(null);
watch(
  () => props.data,
  () => {
    manualFold.value = null;
  },
);
const folded = computed({
  get: () =>
    canFold.value &&
    (manualFold.value ?? (props.collapse ? evaluateCharacterCollapse(props.data, props.collapse).collapsed : false)),
  set: (value: boolean) => {
    manualFold.value = value;
  },
});
function toggleFold() {
  folded.value = !folded.value;
}
const mark = computed(() => heraldry(props.data));
const frame = computed(() => frameFor(mark.value.theme.tier));
const pennant = computed(() =>
  flagFor(frame.value.rank, mark.value.frame, props.night ? mark.value.theme.raceHex : undefined, props.data.flagStyle),
);
const vm = computed(() => {
  const view = buildCharacterViewModel(props.data);
  const code = mark.value.personality?.code;
  if (code)
    view.personalityText = view.personalityText.replace(/^\s*[【[]?[A-Za-z]{10}-[A-Za-z]{2}[】\]]?[,，\s]*/, '');
  return view;
});
const shown = ref<Record<string, boolean>>({});
function toggle(key: string) {
  shown.value[key] = !shown.value[key];
}
const attributes = computed(() =>
  buildAttributeWarningList(props.data.属性, props.data.等级).map(a => ({
    ...a,
    short: folded.value ? a.short : a.key,
    formulaParts: a.formulaPartWarnings,
    showFormula: !!a.formula && !!shown.value[a.key] && !folded.value,
  })),
);
const peak = computed(() => {
  const totals = attributes.value.map(a => Number(a.total));
  return new Set(totals).size > 1 ? Math.max(...totals) : null;
});
</script>
<style lang="scss" src="./folio.scss"></style>

<style lang="scss" src="./night.scss"></style>
