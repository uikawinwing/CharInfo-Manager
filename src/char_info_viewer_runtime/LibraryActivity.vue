<script setup lang="ts">
import { computed, ref } from 'vue';
import { collectStatusEffects } from './currentCharacterLibrary';
import type { RuntimeLibraryView } from './types';

const props = defineProps<{ library: RuntimeLibraryView }>();
const emit = defineEmits<{ open: [name: string]; read: []; refresh: [] }>();
const section = ref('心里话');
const thoughts = computed(() => {
  const inbox = new Map(props.library.innerThoughtInbox.map((item, index) => [item.name, { ...item, index }]));
  return props.library.characters
    .filter(c => c.innerThought)
    .map(c => ({ ...c, update: inbox.get(c.name) }))
    .sort((a, b) => (a.update?.index ?? Infinity) - (b.update?.index ?? Infinity));
});
const changes = computed(() =>
  props.library.characters
    .flatMap(c => {
      if (!c.affinityChange || c.affinity == null) return [];
      const { from, messageId } = c.affinityChange;
      return [{ name: c.name, from, to: c.affinity, delta: Number((c.affinity - from).toFixed(6)), messageId }];
    })
    .sort((a, b) => b.messageId - a.messageId),
);
const effects = computed(() =>
  props.library.characters.flatMap(c => collectStatusEffects(c.data).map(effect => ({ ...effect, owner: c.name }))),
);
</script>

<template>
  <main class="ci-journal" aria-label="角色动态">
    <div class="ci-journal-page">
      <header class="ci-sky">
        <svg aria-hidden="true" viewBox="0 0 700 160" fill="none">
          <circle cx="480" cy="103" r="95" stroke="currentColor" opacity=".22" />
          <circle cx="480" cy="103" r="77" stroke="currentColor" stroke-dasharray="1 5" />
          <path fill="currentColor" d="M483 48a38 38 0 1 0 35 52 40 40 0 0 1-35-52Z" />
          <path stroke="currentColor" opacity=".48" d="M10 126 166 80 218 92 297 32 374 59 423 31M551 82l53-33 73 22" />
          <path
            v-for="[x, y] in [
              [166, 80],
              [218, 92],
              [297, 32],
              [374, 59],
              [423, 31],
              [551, 82],
              [604, 49],
              [677, 71],
              [350, 110],
              [509, 68],
              [215, 42],
              [630, 124],
            ]"
            :key="x"
            :transform="`translate(${x} ${y})`"
            fill="currentColor"
            d="M0-7 1.6-1.6 6 0 1.6 1.6 0 7-1.6 1.6-6 0-1.6-1.6Z"
          />
          <path
            stroke="currentColor"
            opacity=".42"
            d="M0 159Q180 146 340 125T700 146M150 160Q365 138 700 96M240 160Q412 105 700 155"
          />
        </svg>
        <div>
          <h2>此刻的牵绊</h2>
          <p>
            {{ library.characters.length }} 位角色 · {{ library.characters.filter(c => c.inScene).length }} 位在场
          </p>
        </div>
        <button type="button" :disabled="library.loading" @click="emit('refresh')">
          {{ library.loading ? '刷新中…' : '↻ 刷新' }}
        </button>
      </header>
      <p v-if="library.error" role="alert">{{ library.error }}</p>
      <div v-else class="ci-columns" :data-section="section">
        <nav aria-label="动态分类">
          <button
            v-for="label in ['心里话', '好感变化', '状态效果']"
            :key="label"
            type="button"
            :aria-pressed="label === section"
            @click="section = label"
          >
            {{ label }}
          </button>
        </nav>
        <section class="ci-letters">
          <h3>
            <svg viewBox="0 0 24 24"><path d="M2 5h20v14H2zM2 5l10 8 10-8" /></svg>心里话
            <small>{{ thoughts.length }}</small>
            <button v-if="library.innerThoughtInbox.some(t => t.unread)" type="button" @click="emit('read')">
              标为已读
            </button>
          </h3>
          <p v-if="!thoughts.length">还没有角色说出心里话。</p>
          <button v-for="c in thoughts" :key="c.name" type="button" class="ci-letter" @click="emit('open', c.name)">
            <span class="ci-seal"
              >{{ c.name[0]
              }}<img
                v-if="c.avatarUrl"
                :key="c.avatarUrl"
                :src="c.avatarUrl"
                loading="lazy"
                alt=""
                referrerpolicy="no-referrer"
                @error="($event.target as HTMLImageElement).hidden = true"
            /></span>
            <span
              ><strong>{{ c.name }}</strong
              ><small v-if="c.update?.unread">新心声</small><small v-if="c.inScene">在场</small>
              <span class="ci-quote">{{ c.innerThought }}</span> </span
            ><span class="ci-arrow" aria-hidden="true">›</span>
          </button>
        </section>
        <div class="ci-side">
          <section class="ci-changes">
            <h3>
              <svg viewBox="0 0 24 24"><path d="M12 21C-8 8 7-2 12 7c5-9 20 1 0 14Z" /></svg>好感变化
            </h3>
            <p v-if="!changes.length">暂未记录到好感变化。</p>
            <button v-for="c in changes" :key="c.name" type="button" @click="emit('open', c.name)">
              <strong>{{ c.name }}</strong
              ><small>#{{ c.messageId }}</small
              ><span>{{ c.from }} → {{ c.to }}</span>
              <b :class="c.delta > 0 ? 'up' : 'down'">{{ c.delta > 0 ? '+' : '' }}{{ c.delta }}</b>
            </button>
          </section>
          <section class="ci-effects">
            <h3>
              <svg viewBox="0 0 24 24"><path d="M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM12 7v10M7 12h10" /></svg>状态效果
              <small>{{ effects.length }}</small>
            </h3>
            <p v-if="!effects.length">当前没有生效中的状态。</p>
            <button
              v-for="e in effects"
              :key="JSON.stringify([e.owner, e.name])"
              type="button"
              @click="emit('open', e.owner)"
            >
              <span class="ci-effect-name"
                ><b :class="{ up: e.type === '增益', down: e.type === '减益' }">{{ e.type || '状态' }}</b
                ><strong>{{ e.name }}</strong
                ><small v-if="e.stacks > 1">×{{ e.stacks }}</small></span
              >
              <span>{{ e.description }}</span
              ><small>{{ [e.owner, e.duration, e.source].filter(Boolean).join(' · ') }}</small>
            </button>
          </section>
        </div>
      </div>
    </div>
  </main>
</template>
