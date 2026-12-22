<script setup lang="ts">
import { computed } from 'vue';
import type { CurrentCharacterSnapshot } from './currentCharacterLibrary';
import { characterStatus, groupStatusChanges, statusChanges } from './characterStatus';
const props = defineProps<{ character: CurrentCharacterSnapshot; messageId: number }>();
const status = computed(() => characterStatus(props.character));
const changes = computed(() => statusChanges(status.value, props.character.baseline?.status));
const groups = computed(() => groupStatusChanges(changes.value));
const changedEquipment = computed(() => {
  const before = props.character.baseline?.status.equipment;
  if (!before || !changes.value.some(change => change.kind === 'equipment')) return [];
  return status.value.equipment.filter(
    item => !before.some(old => old.slot === item.slot && old.name === item.name && old.quality === item.quality),
  );
});
</script>
<template>
  <div class="ci-status" aria-label="当前状态">
    <div class="ci-status-page">
      <section class="ci-diff">
        <h3>
          {{ changes.length ? '本楼变化' : '当前状态' }} <small>第 {{ messageId }} 楼</small
          ><small v-if="character.baseline">{{
            character.baseline.messageId === messageId
              ? '与本楼首次读取时相比'
              : `与第 ${character.baseline.messageId} 楼相比`
          }}</small>
        </h3>
        <p v-if="!changes.length">
          {{
            !character.baseline
              ? '暂无可比较的记录，以下为当前数值。'
              : character.baseline.messageId === messageId
                ? '本楼暂无变化。首次读取的数值已作为比较基准。'
                : '本楼暂无变化。'
          }}
        </p>
        <section v-for="group in groups" :key="group.title" class="ci-change-group">
          <h4>
            {{ group.title }}<small v-if="group.items.length > 1">{{ group.items.length }} 项</small>
          </h4>
          <div v-for="item in group.items" :key="item.name" class="ci-change-item">
            <strong v-if="item.name" class="ci-subject">{{ item.name }}</strong>
            <div
              v-for="entry in item.fields"
              :key="JSON.stringify(entry.path)"
              :class="entry.narrative ? 'ci-narrative' : 'ci-comparison'"
            >
              <span v-if="entry.field" class="ci-field">{{ entry.field }}</span>
              <template v-if="entry.narrative">
                <div class="ci-current">
                  <small>现在</small><span>{{ entry.to }}</span>
                </div>
                <details v-if="entry.from !== '未记录' && entry.from !== '暂无'" class="ci-history">
                  <summary>之前</summary>
                  <div>{{ entry.from }}</div>
                </details>
              </template>
              <template v-else>
                <span class="ci-before">{{ entry.from }}</span
                ><span class="ci-arrow" aria-label="变为">→</span>
                <strong>{{ entry.to }}</strong>
                <b v-if="entry.delta != null" :class="entry.delta > 0 ? 'gain' : 'loss'"
                  >{{ entry.delta > 0 ? '+' : '' }}{{ entry.delta }}</b
                >
              </template>
            </div>
          </div>
        </section>
      </section>
      <div v-if="!changes.length" class="ci-values">
        <div>
          <small>好感度</small><strong>{{ status.affinity ?? '—' }}</strong>
        </div>
        <div v-for="(value, key) in status.resources" :key="key">
          <small>{{ key }}</small
          ><strong>{{ value.current?.toLocaleString() ?? '—' }}</strong
          ><small v-if="value.max"> 上限 {{ value.max.toLocaleString() }}</small>
        </div>
      </div>
      <section v-if="status.thought && !changes.some(c => c.kind === 'thought')" class="ci-thought">
        <h3>心里话</h3>
        <p>{{ status.thought }}</p>
      </section>
      <div v-if="status.effects.length || changedEquipment.length" class="ci-status-details">
        <section v-if="status.effects.length">
          <h3>
            状态效果 <small>{{ status.effects.length }}</small>
          </h3>
          <article v-for="e in status.effects" :key="e.name">
            <strong
              ><b :class="{ gain: e.type === '增益', loss: e.type === '减益' }">{{ e.type }}</b
              >{{ e.name }}<small v-if="e.stacks > 1"> ×{{ e.stacks }}</small></strong
            ><small>{{ e.duration }}</small>
            <p>{{ e.description }}</p>
            <small v-if="e.source">来源 · {{ e.source }}</small>
          </article>
        </section>
        <section v-if="changedEquipment.length">
          <h3>
            新装备 <small>{{ changedEquipment.length }}</small>
          </h3>
          <article v-for="item in changedEquipment" :key="item.name">
            <strong
              ><b>{{ item.slot }}</b
              >{{ item.name }}</strong
            ><small>{{ item.quality }}</small>
            <p>{{ item.description }}</p>
          </article>
        </section>
      </div>
    </div>
  </div>
</template>
<style lang="scss">
.ci-status {
  min-height: 0;
  container: ci-detail / inline-size;
  flex: 1;

  color: var(--ci-text);
  font-size: 16px;
  line-height: 1.7;
  overflow-wrap: anywhere;
  .ci-status-page {
    max-width: 1200px;
    margin: auto;
    padding: 8px 0 18px;
    display: grid;
    gap: 20px;
  }
  h3 {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 10px;
    color: var(--ci-text);
    font-size: 18px;
    margin: 0;
  }
  small {
    font-size: 14px;
    color: var(--ci-text-muted);
    font-weight: 400;
  }
  p {
    margin: 8px 0 0;
    color: var(--ci-text-secondary);
    white-space: pre-wrap;
  }
  .ci-diff > h3 {
    padding-bottom: 12px;
    border-bottom: 1px solid var(--ci-border);
    small:last-child {
      margin-left: auto;
    }
  }
  .ci-change-group {
    margin-top: 20px;
    h4 {
      margin: 0 0 10px;
      display: flex;
      gap: 10px;
      align-items: center;
      font: 700 17px/1.5 var(--ci-normal-title, serif);
      letter-spacing: 0.06em;
      color: var(--section, var(--ci-text));
      &::before {
        content: '';
        width: 3px;
        height: 1em;
        background: currentColor;
        border-radius: 2px;
      }
      &::after {
        content: '';
        height: 1px;
        background: var(--ci-border);
        flex: 1;
      }
    }
  }
  .ci-change-item {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px 14px;
    padding: 4px 0;
    min-width: 0;
    & + .ci-change-item {
      margin-top: 8px;
      padding-top: 14px;
      border-top: 1px dashed var(--ci-border);
    }
  }
  .ci-subject {
    flex: 1 1 14em;
  }
  .ci-comparison {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 10px;
    font-variant-numeric: tabular-nums;
    b {
      font-size: 15px;
    }
  }
  .ci-comparison + .ci-comparison {
    margin-left: 14px;
  }
  .ci-before,
  .ci-arrow,
  .ci-field {
    color: var(--ci-text-muted);
  }
  .ci-narrative {
    flex: 1 0 100%;
    min-width: 0;
    .ci-field {
      display: block;
      font-size: 14px;
      margin-bottom: 5px;
    }
  }
  .ci-current,
  .ci-history {
    padding: 10px 14px;
    border-left: 2px solid var(--ci-border);
    white-space: pre-line;
    line-height: 1.8;
  }
  .ci-current {
    background: var(--ci-primary-soft);
    border-color: var(--section, var(--ci-primary));
    small {
      margin-right: 12px;
      color: var(--section, var(--ci-primary));
      font-weight: 700;
    }
  }
  .ci-history {
    margin-top: 4px;
    padding-block: 0;
    color: var(--ci-text-muted);
    font-size: 15px;
    summary {
      cursor: pointer;
      display: list-item;
      font-size: 14px;
      line-height: 2.4;
    }
    summary:hover {
      color: var(--ci-text);
    }
    div {
      padding-bottom: 10px;
    }
  }
  .gain {
    color: var(--ci-success);
  }
  .loss {
    color: var(--ci-danger);
  }
  .ci-values {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 18px;
    div {
      border-left: 2px solid var(--accent);
      padding-left: 16px;
      --accent: var(--ci-affinity);
    }
    div:nth-child(2) {
      --accent: var(--ci-danger);
    }
    div:nth-child(3) {
      --accent: var(--ci-success);
    }
    div:nth-child(4) {
      --accent: var(--ci-primary);
    }
    small:first-child {
      display: block;
      color: var(--accent);
      font-weight: 700;
    }
    strong {
      font:
        600 26px/1.45 Georgia,
        serif;
    }
  }
  .ci-status-details {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: 36px;
  }
  article {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    border-top: 1px solid var(--ci-border);
    margin-top: 14px;
    padding: 16px 0 5px;
    p,
    small:not(:nth-child(2)) {
      grid-column: 1/-1;
    }
    b {
      margin-right: 12px;
      font-size: 14px;
      color: var(--ci-primary);
    }
    small {
      margin-top: 6px;
    }
  }
  .ci-thought p {
    font:
      500 18px/1.9 'Noto Serif SC',
      SimSun,
      serif;
  }
}
@container ci-detail (max-width:740px) {
  .ci-status .ci-status-details {
    grid-template-columns: 1fr;
  }
  .ci-status .ci-values {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ci-status .ci-values small:last-child {
    display: block;
    white-space: nowrap;
  }
  .ci-status .ci-values strong {
    font-size: 22px;
  }
}
@container ci-detail (max-width:520px) {
  .ci-status .ci-comparison + .ci-comparison {
    margin-left: 0;
  }
  .ci-status .ci-change-item {
    gap: 6px 18px;
  }
  .ci-status .ci-subject {
    flex-basis: 100%;
  }
  .ci-status .ci-current,
  .ci-status .ci-history {
    padding-inline: 10px;
  }
}
</style>
