<template>
  <div class="folio-controls">
    <div class="switches">
      <label
        >{{ night ? '紋章' : '版式'
        }}<select v-model="format">
          <option v-for="(label, k) in formats" :key="k" :value="k">{{ label }}</option>
        </select></label
      >
      <div class="rank-options" role="group" aria-label="層級預覽">
        <span>層級</span>
        <button
          v-for="(tier, i) in tiers"
          :key="tier"
          type="button"
          :aria-label="tier"
          :aria-pressed="data.生命层级 === tier"
          @click="previewTier(i)"
        >
          {{ i + 1 }}
        </button>
      </div>
    </div>
    <details>
      <summary>
        試改 NPC 資料
        <span
          >{{ night ? data.生命层级 : documentFor(data, format).title || mark.label }} ·
          {{ mark.peaks.join(' / ') || '無主屬性' }}</span
        >
      </summary>
      <div class="workbench">
        <template v-if="!night && mark.theme.tier >= 3"
          ><Crest v-if="format === 'classic'" :mark="mark" /><OfficeSeal v-else :kind="documentFor(data, format).kind"
        /></template>
        <div class="fields">
          <label>姓名<input v-model="data.姓名" /></label>
          <label>種族<input v-model="data.种族" list="folio-races" /></label>
          <datalist id="folio-races"><option v-for="race in races" :key="race" :value="race" /></datalist>
          <label>職業<input v-model="data.职业" list="folio-jobs" /></label>
          <datalist id="folio-jobs"><option v-for="job in jobs" :key="job" :value="job" /></datalist>
          <label
            >層級<select
              :value="data.生命层级"
              @change="previewTier(($event.target as HTMLSelectElement).selectedIndex)"
            >
              <option v-for="t in tiers" :key="t">{{ t }}</option>
            </select></label
          >
          <template v-if="data.属性"
            ><label v-for="key in ATTRIBUTE_KEYS" :key="key"
              >{{ key }}<input v-model.number="data.属性[key]" type="number" /></label
          ></template>
          <button type="button" class="dx-lab-btn" @click="reset(index)">還原範例</button>
          <label class="long">身份<input v-model="data.身份" list="folio-factions" placeholder="帝国骑士" /></label>
          <datalist id="folio-factions">
            <option v-for="o in rules.organizations" :key="o" :value="o" />
            <option v-for="f in rules.factions" :key="f.name" :value="f.name + '骑士'" />
          </datalist>
          <label class="long">性格碼<input v-model="code" placeholder="RrEtAwCtPf-Sk" /></label>
          <div class="reading">
            <div>{{ mark.faction?.name || '未辨識到明確勢力' }} {{ mark.faction?.symbol }}</div>
            <template v-if="mark.personality">
              <span v-for="t in mark.personality.traits" :key="t.code">{{ t.code }} · {{ t.label }}</span>
            </template>
            <div v-else>{{ code ? '性格碼格式或順序不符' : '無性格碼' }}</div>
          </div>
          <label v-for="(axis, i) in rules.axes" :key="axis.name"
            >{{ axis.name }}
            <select
              :value="mark.personality?.traits[i].code || ''"
              @change="choose(i, ($event.target as HTMLSelectElement).value)"
            >
              <option value="" disabled>選擇</option>
              <option v-for="opt in axis.options" :key="opt.code" :value="opt.code">
                {{ opt.code }} {{ opt.label }}
              </option>
            </select></label
          >
          <small v-if="night">第三層級起顯示姓名框與紋章。紋章選項只改變預覽。</small
          ><small v-else-if="format === 'classic'"
            >勢力決定旗飾。下弧五枚刻印由左至右對應關係、情緒、行動、衝突與意義，穩定性改變寶石切面。規則版本
            {{ rules.sha.slice(0, 7) }}。</small
          >
          <small v-else
            >選擇版式只改預覽。無性格碼時，選一項會以第一組選項補齊示範碼。規則 {{ rules.sha.slice(0, 7) }}。</small
          >
        </div>
      </div>
    </details>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { CharacterData } from '../../char_info_viewer/types';
import { ATTRIBUTE_KEYS } from '../../char_info_viewer/services/attributeWarning';
import { heraldry } from '../../char_info_viewer/folio/heraldry';
import rules from './rules.generated';
import { samples, tiers, applySampleTier } from './samples';
import Crest from '../../char_info_viewer/folio/Crest.vue';
import OfficeSeal from '../../char_info_viewer/folio/OfficeSeal.vue';
import { formats, documentFor, type Format } from '../../char_info_viewer/folio/documents';
const format = defineModel<Format>('format', { required: true });
function choose(i: number, value: string) {
  const parts = rules.axes.map((a, j) =>
    i === j ? value : (mark.value.personality?.traits[j].code ?? a.options[0].code),
  );
  code.value = parts.slice(0, 5).join('') + '-' + parts[5];
}
const data = defineModel<CharacterData>({ required: true });
const props = defineProps<{ index: number; night: boolean }>();
const races = samples.map(s => s.种族);
const jobs = [...samples.map(s => String(s.职业)), '牧师', '旅人'];

const mark = computed(() => heraldry(data.value));
const prefix = /^\[([^\]]*)\]\s*/;
const code = computed({
  get: () => String(data.value.性格 ?? '').match(prefix)?.[1] ?? '',
  set: (v: string) => {
    data.value.性格 =
      (v ? '[' + v.replace(/[[\]]/g, '').trim() + '] ' : '') + String(data.value.性格 ?? '').replace(prefix, '');
  },
});
function previewTier(i: number) {
  applySampleTier(data.value, props.index, i);
}
function reset(i: number) {
  data.value = structuredClone(samples[i]);
}
</script>
<style scoped lang="scss">
.folio-controls {
  border-top: 1px solid var(--rule);
  overflow: auto;
  max-height: 62%;
  flex: none;
  scrollbar-width: thin;
  font-size: 13px;
}
.switches {
  padding: 14px 16px 10px;
  label,
  .rank-options {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  select {
    margin-left: auto;
    width: 72%;
  }
}
.rank-options {
  margin-top: 10px;
  span {
    margin-right: auto;
  }
  button {
    padding: 0;
    flex: 1;
    height: 31px;
    border-bottom: 2px solid #39404e;
    font-weight: 600;
    font-size: 14px;
    &[aria-pressed='true'] {
      background: #263953;
      color: var(--accent);
      border-color: currentColor;
    }
  }
}
summary {
  padding: 12px 16px;
  cursor: pointer;
  color: #edf2ff;
  span {
    display: block;
    font-size: 11px;
    color: #a1abba;
    margin: 4px 0 0 15px;
  }
}
details[open] summary {
  position: sticky;
  top: 0;
  background: #191d25;
  z-index: 1;
}
.workbench {
  padding: 0 16px 18px;
  > svg {
    width: 64px;
    display: block;
    margin: 0 auto 10px;
  }
}
.fields {
  display: grid;
  gap: 9px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  label:nth-of-type(-n + 3),
  .long,
  .reading,
  small,
  label:has(select) {
    grid-column: 1/-1;
  }
  input,
  select {
    display: block;
    box-sizing: border-box;
    width: 100%;
    margin-top: 4px;
  }
  button {
    align-self: end;
    background: #293648;
    height: 32px;
  }
  .reading,
  small {
    color: #abb7ca;
    line-height: 1.7;
    font-size: 12px;
  }
  .reading span {
    display: inline-block;
    margin-right: 10px;
  }
}
</style>
