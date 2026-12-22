<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  VIEWER_IMPORT_MVU_LABEL,
  VIEWER_IMPORT_WORLDBOOK_LABEL,
  VIEWER_SAVE_NAV_LABELS,
  type ViewerSavePhase,
} from '../../../../char_info_shared/viewerSaveUi';
import type { CharacterData } from '../../../types';
import type { CharacterViewModel } from '../../../services/characterViewModel';
import type { LibraryActivityPage } from '../../../libraryActivity';
import type { AttributeView } from '../types';
import { useIllustratedSheetController } from '../core/useIllustratedSheetController';
import { useNormalFonts } from '../../normalFonts/offline';
import { heraldry } from '../../../folio/heraldry';
import { frameFor, flagFor } from '../../../folio/rankFrame';
import { tabIcons } from '../../../folio/tabIcons';
import NightHeading from '../../../folio/NightHeading.vue';
import EmblemWatermark from '../../../folio/EmblemWatermark.vue';
import Vitals from '../../../folio/Vitals.vue';
import EntryBook from '../../../folio/EntryBook.vue';
import Dossier from '../../../folio/Dossier.vue';
import StoryPage from '../../../folio/StoryPage.vue';
import FolioGallery from './FolioGallery.vue';
import IllustratedCharacterPanel from './IllustratedCharacterPanel.vue';
import IllustratedItemCard from './IllustratedItemCard.vue';
import { buildDivinitySections } from './divinitySections';
import { readingColors } from '../../../../char_info_shared/readingColors';
import { normalizeCustomHexColor } from '../../../services/themeService';

const props = defineProps<{
  vm: CharacterViewModel;
  data: CharacterData;
  attributes: AttributeView[];
  libraryActivity?: LibraryActivityPage;
  readOnly: boolean;
  forceMobileLayout: boolean;
  light: boolean;
  effectsEnabled: boolean;
  debugEnabled: boolean;
  showImportMenu: boolean;
  savePhase: ViewerSavePhase;
  specialNpc: boolean;
}>();
defineEmits<{
  toggleAttributeFormula: [key: string];
  toggleImportMenu: [];
  importMvu: [];
  importWorldbook: [];
  fallbackToDefault: [];
}>();
const root = ref<HTMLElement>();
let release: (() => void) | undefined;
onMounted(() => {
  if (root.value) release = useNormalFonts(root.value.ownerDocument);
});
onBeforeUnmount(() => release?.());
const mark = computed(() => heraldry(props.data));
const frame = computed(() => frameFor(mark.value.theme.tier));
const palette = computed(() => {
  const background = normalizeCustomHexColor(props.data.custom_tiercolor);
  if (!background) return;
  return readingColors(background, normalizeCustomHexColor(props.data.custom_inkcolor) ?? undefined,
    normalizeCustomHexColor(props.data.custom_racecolor) ?? undefined);
});
const lightPaper = computed(() => palette.value?.light ?? props.light);
const paper = computed(() => ({
  ...(palette.value ? { '--paper': palette.value.style['--pf-background'] } : {}),
  ...mark.value.colors,
  ...frame.value.style,
  '--pf-dye': normalizeCustomHexColor(props.data.custom_tiercolor) ?? frame.value.style['--dye'],
  '--pf-thread': normalizeCustomHexColor(props.data.custom_racecolor) ?? frame.value.style['--thread'],
  '--pennant': flagFor(frame.value.rank, mark.value.frame, mark.value.theme.raceHex, props.data.flagStyle),
}));
const {
  tabs,
  activeSpecialTab: page,
  selectTab,
} = useIllustratedSheetController({ vm: () => props.vm, specialNpc: () => true, hasActivity: !!props.libraryActivity });
// The overview already includes the resource panel and the expandable radar.
const pages = computed(() =>
  tabs.value.flatMap(({ key, label }) => (key === 'characterPanel' ? [] : [{ key, label }])),
);
const details = ref(false);
const expandedQuote = ref(false);
const longQuote = computed(() => !props.libraryActivity && props.vm.entranceQuoteText.length > 48);
const spread = ref<HTMLElement>();
watch(
  page,
  () => {
    if (spread.value) spread.value.scrollTop = 0;
  },
  { flush: 'post' },
);
const profile = computed(() => ({
  ...props.vm,
  personalityText: mark.value.personality
    ? props.vm.personalityText.replace(/^\s*[【[]?[A-Za-z]{10}-[A-Za-z]{2}[】\]]?[,，\s]*/, '')
    : props.vm.personalityText,
}));
const divinity = computed(() => buildDivinitySections(props.vm));
</script>
<template>
  <article
    ref="root"
    class="portrait-folio ci-normal-fonts"
    :class="{ 'pf-mobile': forceMobileLayout, 'pf-light': lightPaper }"
    :style="paper"
    :data-illustrated-tab="page"
  >
    <nav class="tab-nav ci-card-tabs pf-nav" aria-label="角色资料分页">
      <button
        v-for="tab in pages"
        :key="tab.key"
        type="button"
        class="tab-button"
        :class="{ active: page === tab.key }"
        :aria-pressed="page === tab.key"
        @click="selectTab(tab.key)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="tabIcons[tab.key]" /></svg>{{ tab.label }}
      </button>
      <button
        v-if="!readOnly"
        type="button"
        class="tab-button"
        :disabled="savePhase === 'pending'"
        :aria-expanded="showImportMenu"
        @click.stop="$emit('toggleImportMenu')"
      >
        {{ VIEWER_SAVE_NAV_LABELS[savePhase] }}
      </button>
    </nav>
    <div v-if="!readOnly && showImportMenu" class="pf-save">
      <button type="button" @click="$emit('importMvu')">{{ VIEWER_IMPORT_MVU_LABEL }}</button>
      <button type="button" @click="$emit('importWorldbook')">{{ VIEWER_IMPORT_WORLDBOOK_LABEL }}</button>
    </div>
    <div ref="spread" class="pf-spread" :class="{ 'pf-reading': page !== 'overview' }">
      <FolioGallery :vm="vm" :debug-enabled="debugEnabled" @fallback-to-default="$emit('fallbackToDefault')" />
      <div :key="page" class="pf-leaf" :class="{ 'pf-custom': palette }" :style="palette?.style">
        <div class="pf-ornament" aria-hidden="true"><EmblemWatermark class="pf-watermark" :data="data" /></div>
        <section v-if="page === 'overview'" class="pf-front folio night ci-normal-fonts" :data-rank="frame.rank">
          <NightHeading
            :frame="frame"
            :vm="vm"
            :folded="false"
            :collapsible="false"
            :effects-enabled="effectsEnabled"
          />
          <button
            type="button"
            class="pf-flags"
            :aria-expanded="details"
            aria-label="五维属性与雷达图"
            @click="details = !details"
          >
            <span v-for="a in attributes" :key="a.key" class="pf-flag"
              ><span>{{ a.key }}</span
              ><b :class="{ warning: a.isTotalAbnormal }">{{ a.total }}</b></span
            >
          </button>
          <button class="pf-radar-toggle" type="button" :aria-expanded="details" @click="details = !details">
            {{ details ? '收起五维' : '五维雷达' }} {{ details ? '−' : '＋' }}
          </button>
          <div v-if="details" class="pf-radar">
            <IllustratedCharacterPanel
              :vm="vm"
              :attributes="attributes"
              :resource-boxes="[]"
              :status-effects="[]"
              :item-card-module="IllustratedItemCard"
            />
            <div v-for="a in attributes.filter(a => a.formula)" :key="a.key" :class="{ warning: a.hasFormulaWarning }">
              {{ a.key }} · {{ a.formula }} = {{ a.total }}
            </div>
          </div>
          <Vitals :resources="vm.resourceBoxes" />
          <section v-if="vm.entranceQuoteText" class="pf-quote">
            <h3>{{ libraryActivity ? '心里话' : '登场台词' }}</h3>
            <p :class="{ 'pf-clamped': longQuote && !expandedQuote }">{{ vm.entranceQuoteText }}</p>
            <button
              v-if="longQuote"
              type="button"
              :aria-expanded="expandedQuote"
              @click="expandedQuote = !expandedQuote"
            >
              {{ expandedQuote ? '收起台词' : '查看完整台词' }}
            </button>
          </section>
          <section v-if="vm.statusEffects.length" class="pf-effects">
            <h3>状态效果</h3>
            <IllustratedItemCard v-for="(effect, i) in vm.statusEffects" :key="i" :item="effect" variant="status" />
          </section>
        </section>
        <section v-else class="pf-page" :class="{ day: lightPaper }">
          <header>
            <small>{{ vm.nameText }}</small>
            <h2>{{ pages.find(t => t.key === page)?.label }}</h2>
          </header>
          <component :is="libraryActivity.panel" v-if="page === 'activity' && libraryActivity" />
          <template v-else-if="page === 'profile'">
            <Dossier :vm="profile" :personality="mark.personality" :sharing="false" />
            <template v-if="vm.storySections.length">
              <section v-for="(section, i) in vm.storySections" :key="i">
                <h3>{{ section.title }}</h3>
                <p>{{ section.content }}</p>
              </section>
            </template>
            <section v-else-if="vm.backstoryText">
              <h3>背景故事</h3>
              <StoryPage :text="vm.backstoryText" />
            </section>
            <footer v-if="vm.storyAuthorText || vm.profileVersionText || vm.authorNoteText">
              <p>{{ [vm.storyAuthorText, vm.profileVersionText].filter(Boolean).join(' · ') }}</p>
              {{ vm.authorNoteText }}
            </footer>
          </template>
          <EntryBook v-else-if="page === 'skills'" tab="skills" :vm="vm" />
          <template v-else-if="page === 'holdings'">
            <template v-if="vm.equipments.length"
              ><h3>装备</h3>
              <EntryBook tab="equipment" :vm="vm"
            /></template>
            <EntryBook v-if="vm.inventorySections.length" tab="inventory" :vm="vm" />
          </template>
          <template v-else-if="page === 'divinity'">
            <h3 v-if="vm.divinityGodTitle">{{ vm.divinityGodTitle }}</h3>
            <section v-for="(part, i) in divinity" :key="i">
              <h3>{{ part.title }}</h3>
              <small>{{ part.kind }} {{ part.typeLabel }}</small>
              <p v-if="part.body">{{ part.body }}</p>
              <p v-for="(line, j) in part.details" :key="j">{{ line.label }} {{ line.body }}</p>
            </section>
          </template>
        </section>
      </div>
    </div>
  </article>
</template>
<style lang="scss" src="./portraitFolio.scss"></style>
