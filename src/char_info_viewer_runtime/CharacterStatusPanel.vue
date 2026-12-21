<script setup lang="ts">
import { computed } from 'vue';
import type { CurrentCharacterSnapshot } from './currentCharacterLibrary';
import { characterStatus, statusChanges } from './characterStatus';
const props = defineProps<{ character: CurrentCharacterSnapshot; messageId: number }>();
const status = computed(() => characterStatus(props.character));
const changes = computed(() => statusChanges(status.value, props.character.baseline?.status));
</script>
<template>
  <main class="ci-status" aria-label="当前状态">
    <div class="ci-status-page">
      <section class="ci-diff">
        <h3>
          本楼变化 <small>第 {{ messageId }} 楼</small
          ><small v-if="character.baseline">{{
            character.baseline.messageId === messageId
              ? '与本楼首次读取时相比'
              : `与第 ${character.baseline.messageId} 楼相比`
          }}</small>
        </h3>
        <p v-if="!changes.length">
          {{
            !character.baseline || character.baseline.messageId === messageId
              ? '暂无上一楼记录，已从当前状态开始追踪。'
              : '本楼没有新的变化。'
          }}
        </p>
        <div v-for="(change, i) in changes" :key="i" class="ci-change" :class="{ narrative: change.from.length + change.to.length > 36 }">
          <strong>{{ change.label }}</strong
          ><span class="ci-before">{{ change.from }}</span
          ><span aria-label="变为">→</span><span>{{ change.to }}</span>
          <b v-if="change.delta != null" :class="change.delta > 0 ? 'gain' : 'loss'"
            >{{ change.delta > 0 ? '+' : '' }}{{ change.delta }}</b
          >
        </div>
      </section>
      <div class="ci-values">
        <div>
          <small>好感度</small><strong>{{ status.affinity ?? '—' }}</strong>
        </div>
        <div v-for="(value, key) in status.resources" :key="key">
          <small>{{ key }}</small
          ><strong>{{ value.current?.toLocaleString() ?? '—' }}</strong
          ><small v-if="value.max"> 上限 {{ value.max.toLocaleString() }}</small>
        </div>
      </div>
      <section v-if="status.thought" class="ci-thought">
        <h3>心里话</h3>
        <p>{{ status.thought }}</p>
      </section>
      <div class="ci-status-details">
        <section>
          <h3>
            状态效果 <small>{{ status.effects.length }}</small>
          </h3>
          <p v-if="!status.effects.length">暂无状态效果</p>
          <article v-for="e in status.effects" :key="e.name">
            <strong
              ><b :class="{ gain: e.type === '增益', loss: e.type === '减益' }">{{ e.type }}</b
              >{{ e.name }}<small v-if="e.stacks > 1"> ×{{ e.stacks }}</small></strong
            ><small>{{ e.duration }}</small>
            <p>{{ e.description }}</p>
            <small v-if="e.source">来源 · {{ e.source }}</small>
          </article>
        </section>
        <section>
          <h3>
            当前装备 <small>{{ status.equipment.length }}</small>
          </h3>
          <p v-if="!status.equipment.length">暂无装备</p>
          <article v-for="item in status.equipment" :key="item.name">
            <strong
              ><b>{{ item.slot }}</b
              >{{ item.name }}</strong
            ><small>{{ item.quality }}</small>
            <p>{{ item.description }}</p>
          </article>
        </section>
      </div>
    </div>
  </main>
</template>
<style lang="scss">
.char-info-library-current-viewer .ci-mode {
  display: flex;
  gap: 4px;
  background: var(--ci-input);
  padding: 4px;
  border-radius: 10px;
  pointer-events: auto;
  button {
    border: 0;
    background: transparent;
    color: var(--ci-text-muted);
    font:
      600 15px/1.5 'Microsoft YaHei',
      sans-serif;
    padding: 7px 20px;
    cursor: pointer;
    border-radius: 7px;
    white-space: nowrap;
  }
  button[aria-pressed='true'] {
    background: var(--ci-surface-soft);
    color: var(--ci-primary-strong);
  }
  button:hover {
    color: var(--ci-primary);
  }
}
.char-info-library-current-viewer {
  container: ci-detail / inline-size;
}
.char-info-library-current-viewer .char-info-library-header h2 {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ci-status {
  min-height: 0;
  overflow: auto;
  flex: 1;
  overscroll-behavior: contain;
  color: var(--ci-text);
  font-size: 16px;
  line-height: 1.7;
  overflow-wrap: anywhere;
  .ci-status-page {
    max-width: 1200px;
    margin: auto;
    padding: 22px clamp(18px, 4cqw, 60px) 42px;
    display: grid;
    gap: 32px;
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
  .ci-diff {
    padding: 20px 24px;
    border-left: 3px solid var(--ci-primary);
    background: linear-gradient(105deg, var(--ci-primary-soft), var(--ci-surface));
    border-radius: 3px 12px 12px 3px;
  }
  .ci-change {
    display: flex;
    gap: 12px;
    align-items: baseline;
    flex-wrap: wrap;
    padding: 12px 0 0;
    margin-top: 12px;
    border-top: 1px solid var(--ci-border);
    strong {
      min-width: 80px;
    }
    .ci-before {
      color: var(--ci-text-muted);
    }
  }
  .ci-change.narrative {
    display: grid;
    gap: 4px;
    span[aria-label] {display: none;}
    .ci-before::before {content: '之前 · ';}
    span:last-child::before {content: '现在 · '; color: var(--ci-primary);}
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
    grid-template-columns: repeat(2, minmax(0, 1fr));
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
  .ci-status .ci-values strong { font-size: 22px; }
  .ci-status .ci-diff {
    padding: 14px;
  }
  .char-info-library-current-viewer .ci-mode button {
    padding: 7px 11px;
  }
  .char-info-library-current-viewer .char-info-library-header {
    gap: 6px;
  }
  .char-info-library-current-viewer .char-info-library-header h2 {
    font-size: 16px;
  }
}
</style>
