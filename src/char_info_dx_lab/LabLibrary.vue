<template>
  <div class="lab-library">
    <div class="lab-tabs">
      <button v-for="(label, i) in ['主題', '角色']" :key="label" :aria-pressed="tab === i" @click="open(i)">
        {{ label }} <small>{{ i ? characters.length : themes.length }}</small>
      </button>
    </div>
    <label class="lab-search"
      ><LabIcon name="search" /><input
        v-model="query"
        type="search"
        :placeholder="tab ? '搜尋角色' : '搜尋主題'"
        :aria-label="tab ? '搜尋角色' : '搜尋主題'"
    /></label>
    <div ref="list" class="lab-list">
      <template v-if="!tab">
        <template v-for="(group, i) in groups" :key="i">
          <h4 v-if="group.length">{{ i ? '角色專屬 DX' : '通用版式' }}</h4>
          <button
            v-for="item in group"
            :key="item.id"
            :aria-pressed="item.id === theme"
            @click="emit('select', item.id)"
          >
            <img v-if="canonical[item.id]" :src="stills[canonical[item.id]!]" alt="" /><LabIcon
              v-else
              :name="genericIcon(item.id)"
            />
            <span>{{ item.label }}</span
            ><LabIcon v-if="item.id === theme" name="check" />
          </button> </template
      ></template>
      <template v-else>
        <button
          v-for="item in filtered"
          :key="item.id"
          :aria-pressed="item.id === selected"
          @click="emit('pick', item.id)"
        >
          <img v-if="stills[item.id]" :src="stills[item.id]" alt="" /><LabIcon v-else name="user" />
          <span
            >{{ item.label }}<small>{{ item.note }}</small></span
          ><LabIcon v-if="item.id === selected" name="check" /></button
      ></template>
      <p v-if="tab ? !filtered.length : !groups.some(g => g.length)">
        找不到相符的{{ tab ? '角色' : '主題' }}<button @click="query = ''">清除搜尋</button>
      </p>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, nextTick, watch } from 'vue';
import LabIcon from './LabIcon.vue';
import { dxLabThemes as themes, dxLabFixtures, type LabTheme } from './fixtures';
import { samples } from './folio/samples';
const props = defineProps<{
  theme: LabTheme;
  selected: string;
  canonical: Partial<Record<LabTheme, string>>;
  stills: Record<string, string>;
}>();
const emit = defineEmits<{ select: [theme: LabTheme]; pick: [id: string] }>();
const tab = ref(0),
  query = ref(''),
  list = ref<HTMLElement>();
function genericIcon(id: LabTheme) {
  return id === 'astra-01' || id === 'astra-01-auto' || id === 'folio-01' || id === 'folio-02' ? id : 'default';
}
const matches = (text: string) => text.toLowerCase().includes(query.value.trim().toLowerCase());
function searchNames(id?: string) {
  if (!id) return '';
  const theme = themes.find(t => props.canonical[t.id] === id);
  const fixture = dxLabFixtures.find(f => f.id === id);
  return [theme?.label, fixture?.name, fixture?.data.姓名].join(' ');
}
const groups = computed(() =>
  [false, true].map(dx =>
    themes.filter(
      t =>
        !!props.canonical[t.id] === dx &&
        matches(t.label + ' ' + t.id + ' ' + (dx ? 'DX 角色專屬 ' + searchNames(props.canonical[t.id]) : '通用版式')),
    ),
  ),
);
const characters = computed(() =>
  props.theme === 'folio-01' || props.theme === 'folio-02'
    ? samples.map((s, i) => ({ id: String(i), label: String(s.姓名), note: String(s.职业) }))
    : dxLabFixtures.map(f => ({
        id: f.id,
        label: f.name.split('（')[0],
        note: f.name.split('（')[1]?.replace('）', '') || '',
      })),
);
const filtered = computed(() =>
  characters.value.filter(c => matches(c.label + ' ' + c.note + ' ' + c.id + ' ' + searchNames(c.id))),
);
watch(query, () => {
  if (list.value) list.value.scrollTop = 0;
});
function open(i: number) {
  tab.value = i;
  query.value = '';
  void nextTick(() => list.value?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }));
}
defineExpose({ open });
</script>
