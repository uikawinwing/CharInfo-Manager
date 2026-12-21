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
    <NightHeading
      v-if="night"
      :doc="doc"
      :mark="mark"
      :vm="vm"
      :frame="frame"
      :folded="folded"
      :effects-enabled="effectsEnabled && !sharing"
      :collapsible="canFold"
      @click="folded = !folded"
    />
    <button
      v-else
      type="button"
      class="folio-heading"
      :disabled="sharing"
      :aria-expanded="!folded"
      :aria-label="(folded ? '展开' : '收起') + vm.nameText + '角色卡'"
      @click="folded = !folded"
    >
      <TierFrame v-if="!folded && frame.rank >= 3 && (doc.kind !== 'army' || frame.rank === 5)" :rank="frame.rank" />
      <span v-if="doc.kind === 'army' && frame.rank !== 5 && !folded" class="imperial-band" aria-hidden="true">
        <svg
          v-if="frame.rank >= 6"
          class="imperial-wings"
          viewBox="-200 -48 400 96"
          fill="none"
          stroke="currentColor"
          stroke-width=".9"
        >
          <g v-for="side in [-1, 1]" :key="side" :transform="'scale(' + side + ' 1)'">
            <path
              d="M57-23C110-23 120-2 184-30Q172-14 160-11C135-2 93-17 57-16ZM57-10Q108-7 163-9C138 10 99-1 57-4ZM57 2Q96 2 139 4Q119 15 57 9ZM57 14H117Q104 26 57 20Z"
            />
            <path d="M58-20Q126-5 171-21M58-7L150-6M58 6L124 7M58 17H107" />
            <g v-if="frame.rank === 7">
              <path d="M58-32H188V32H58 M62 27H160L180 8V-11" stroke-dasharray="2 2" />
              <path d="M164-12Q164 4 151 4Q164 4 164 19Q164 4 177 4Q164 4 164-12Z" fill="currentColor" />
            </g>
          </g></svg
        ><i v-else /><OfficeSeal v-if="frame.rank >= 3" kind="army" band /><i v-if="frame.rank < 6" />
      </span>
      <span class="rank"
        >Lv. {{ vm.levelText }} <i /> {{ vm.tierText
        }}<span v-if="mark.theme.tier >= 1 && mark.theme.tier <= 7" class="rank-title">{{ frame.title }}</span></span
      >
      <span v-if="!folded && doc.title" class="bureau">{{ doc.title }}</span>
      <template v-if="frame.rank >= 3 && (doc.kind !== 'army' || frame.rank === 5 || folded)">
        <Crest v-if="doc.kind === 'classic'" class="office-seal" :mark="mark" :small="folded || frame.rank === 3" />
        <OfficeSeal v-else :kind="doc.kind" :symbol="doc.kind === 'register' ? mark.faction?.path : undefined" />
      </template>
      <strong class="name">{{ vm.nameText }}</strong>
      <span v-if="!folded" class="role">{{ vm.raceText }} ✧ {{ vm.classText }}</span>
      <span v-if="!folded" class="identity"
        ><span v-for="(part, i) in vm.identityText.split(' / ')" :key="i">{{ part }}</span></span
      >
      <svg v-if="!sharing" class="chevron" viewBox="0 0 20 20">
        <path d="M4 13 10 7 16 13" stroke="currentColor" stroke-width="1.6" fill="none" />
      </svg>
    </button>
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
import NightHeading from './NightHeading.vue';
import Crest from './Crest.vue';
import Vitals from './Vitals.vue';
import EntryBook from './EntryBook.vue';
import StoryPage from './StoryPage.vue';
import Dossier from './Dossier.vue';
import OfficeSeal from './OfficeSeal.vue';
import TierFrame from './TierFrame.vue';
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
const mark = computed(() => heraldry(props.data));
const frame = computed(() => frameFor(mark.value.theme.tier));
const pennant = computed(() =>
  flagFor(frame.value.rank, mark.value.frame, props.night ? mark.value.theme.raceHex : undefined),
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
<style lang="scss" src="./papers.scss"></style>

<style lang="scss" src="./night.scss"></style>
