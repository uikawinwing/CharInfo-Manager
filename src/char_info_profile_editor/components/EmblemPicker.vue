<script setup lang="ts">
import { computed, ref } from 'vue';
import { emblems, type EmblemKind } from '../../char_info_shared/emblems';
import EmblemSeal from '../../char_info_viewer/folio/EmblemSeal.vue';
const choice = defineModel<string>();
const selected = computed(() =>
  Object.values(emblems)
    .flat()
    .find(e => e.id === choice.value),
);
const category = ref<EmblemKind>('organization');
const expanded = ref(false);
function openManual() {
  if (!expanded.value && selected.value)
    category.value = emblems.nation.includes(selected.value) ? 'nation' : 'organization';
  expanded.value = !expanded.value;
}
function select(id?: string) {
  choice.value = id;
  expanded.value = false;
}
</script>
<template>
  <section class="emblem-picker">
    <h3>背景纹章</h3>
    <div class="emblem-modes" role="group" aria-label="背景纹章显示方式">
      <button type="button" :aria-pressed="!expanded && !choice" @click="select()">自动匹配</button>
      <button type="button" :aria-pressed="expanded || !!selected" :aria-expanded="expanded" @click="openManual">
        手动选择
      </button>
      <button type="button" :aria-pressed="!expanded && choice === 'off'" @click="select('off')">不显示</button>
    </div>
    <p v-if="!choice && !expanded">按身份和职业中的关键词匹配，组织优先于国家。没有匹配时留空。</p>
    <button v-if="selected && !expanded" type="button" class="emblem-selected" @click="openManual">
      <EmblemSeal :emblem="selected" /><span
        ><strong>{{ selected.name }}</strong
        ><small>{{ selected.motif }}</small></span
      ><small>更换</small>
    </button>
    <template v-if="expanded">
      <div class="emblem-categories" role="group" aria-label="纹章类别">
        <button type="button" :aria-pressed="category === 'organization'" @click="category = 'organization'">
          组织
        </button>
        <button type="button" :aria-pressed="category === 'nation'" @click="category = 'nation'">国家与势力</button>
      </div>
      <div :key="category" class="emblem-options">
        <button
          v-for="emblem in emblems[category]"
          :key="emblem.id"
          type="button"
          :aria-pressed="choice === emblem.id"
          @click="select(emblem.id)"
        >
          <EmblemSeal :emblem="emblem" />
          <span
            ><strong>{{ emblem.name }}</strong
            ><small>{{ emblem.motif }}</small>
            <small v-if="emblem.source">{{
              emblem.source === 'symbolic'
                ? '创作符号 · 无统一徽记'
                : emblem.source === 'adapted'
                  ? '取自治理家族或团体'
                  : '意象设计'
            }}</small>
          </span>
        </button>
      </div>
    </template>
  </section>
</template>
<style scoped lang="scss">
.emblem-picker {
  margin: 22px 0;
  h3 {
    font-size: 16px;
    margin: 0 0 10px;
  }
  p,
  small {
    color: var(--text-muted);
    font-size: 13px;
    line-height: 1.55;
  }
  p {
    margin: 8px 0 14px;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    text-align: left;
    min-height: 44px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 8px;
    color: var(--text);
    cursor: pointer;
    font: inherit;
  }
  button:is(:hover, :focus-visible, [aria-pressed='true'], [aria-expanded='true']) {
    background: var(--primary-soft);
    border-color: var(--primary);
  }
  svg {
    flex: none;
    width: 60px;
    color: var(--primary);
  }
  span {
    display: grid;
    gap: 3px;
    overflow-wrap: anywhere;
  }
  strong {
    font-size: 14px;
  }
  .emblem-selected {
    width: 100%;
    margin-top: 10px;
    justify-content: flex-start;
    > small {
      margin-left: auto;
    }
  }
  .emblem-options button {
    justify-content: flex-start;
  }
}
.emblem-modes,
.emblem-categories {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 6px;
  font-size: 14px;
}
.emblem-categories {
  margin-top: 16px;
}
.emblem-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 215px), 1fr));
  gap: 8px;
  padding: 12px 0;
  max-height: 340px;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
</style>
