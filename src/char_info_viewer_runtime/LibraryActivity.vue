<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  evaluateCharacterCollapse,
  type CharacterCollapseOptions,
} from '../char_info_viewer/services/characterCollapse';
import { summarizeActivity } from './characterStatus';
import CharacterStatusPanel from './CharacterStatusPanel.vue';
import type { RuntimeLibraryView } from './types';

const props = defineProps<{ popup?: boolean; library: RuntimeLibraryView; collapse: CharacterCollapseOptions }>();
const emit = defineEmits<{ open: [name: string]; read: [name: string] }>();
const expanded = ref(new Map<string, boolean>());
const rows = computed(() =>
  props.library.characters
    .map(character => {
      const row = summarizeActivity(character);
      const rule = evaluateCharacterCollapse({ ...character.data, 姓名: character.name }, props.collapse);
      const open = expanded.value.get(character.name) ?? rule.reason === 'always-expand';
      const excerpt = !open && row.thoughtChanged && character.innerThought;
      return {
        ...row,
        excerpt,
        items: excerpt ? row.items.filter(item => !item.isThought) : row.items,
        compact: rule.collapsed,
        open,
      };
    })
    .sort((a, b) => b.priority - a.priority),
);
const visible = computed(() => rows.value.filter(row => row.priority > 0));
</script>
<template>
  <section v-if="popup || visible.length" class="ci-reply-feed" :class="{ 'ci-activity-page': popup }" aria-label="角色动态">
    <div class="ci-journal-page">
      <div class="ci-feed-tools">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M1 12h5l3-8 5 16 3-8h6" />
        </svg>
        <strong>角色动态</strong>
        <small v-if="visible.length">{{ visible.length }} 人</small>
      </div>
      <p v-if="popup && library.error" role="alert">{{ library.error }}</p>
      <p v-else-if="popup && !visible.length" role="status">
        {{ library.loading ? '正在读取角色动态…' : '本楼暂无新动态。' }}
      </p>
      <div
        v-for="{ character: c, items, priority, excerpt, compact, open } in visible"
        :key="c.name"
        class="ci-news"
        :class="{ urgent: priority >= 5, compact: compact && !open }"
      >
        <button
          type="button"
          class="ci-headline"
          :aria-expanded="open"
          @click="
            expanded.set(c.name, !open);
            if (!open) emit('read', c.name);
          "
        >
          <span class="ci-seal"
            >{{ c.name[0]
            }}<img
              v-if="c.avatarUrl"
              :key="c.avatarUrl"
              :src="c.avatarUrl"
              alt=""
              referrerpolicy="no-referrer"
              loading="lazy"
              @error="($event.target as HTMLImageElement).hidden = true"
          /></span>
          <span class="ci-story">
            <span class="ci-byline"
              ><strong>{{ c.name }}</strong
              ><small v-if="priority >= 5" class="ci-loss">重点</small><small v-if="c.inScene" class="ci-present">在场</small>
            </span>
            <span v-if="items.length" class="ci-events">
              <span
                v-for="(item, i) in items"
                :key="i"
                :class="{
                  'ci-delta': item.delta !== undefined,
                  'ci-loss': item.rank >= 5 || (item.delta ?? 0) < 0,
                  'ci-gain': (item.delta ?? 0) > 0,
                  'ci-minor': item.rank === 0,
                }"
                >{{ item.text }}</span
              >
            </span>
            <span v-if="excerpt" class="ci-excerpt">{{ excerpt }}</span>
          </span>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 7 6 6 6-6" /></svg>
        </button>
        <div v-if="open" class="ci-expanded">
          <CharacterStatusPanel :character="c" :message-id="library.messageId" />
          <button type="button" @click="emit('open', c.name)">查看角色卡 ↗</button>
        </div>
      </div>
    </div>
  </section>
</template>
