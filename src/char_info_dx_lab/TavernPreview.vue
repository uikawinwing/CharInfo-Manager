<template>
  <div
    class="lab-host"
    :class="{ 'in-tavern': enabled, phone: mobile, day: light }"
    :style="{ width: `${width}px`, '--screen-height': `${height}px` }"
  >
    <div v-if="enabled" class="st-top" aria-hidden="true">
      <svg v-for="path in toolbar" :key="path" viewBox="0 0 24 24"><path :d="path" /></svg>
    </div>
    <div ref="chat" class="st-chat" :tabindex="enabled ? 0 : undefined" @scroll="notice = ''">
      <div class="st-message">
        <div v-if="enabled" class="st-author" aria-hidden="true">
          <div class="st-avatar">
            <svg viewBox="0 0 50 50">
              <circle cx="25" cy="25" r="21" stroke-dasharray="1 3" />
              <path d="M25 3 28 21 44 25 28 29 25 47 22 29 6 25 22 21Z" fill="#ffda95" />
              <ellipse cx="25" cy="25" rx="10" ry="21" transform="rotate(44 25 25)" />
            </svg>
          </div>
          <span>#0</span>
        </div>
        <div class="st-block">
          <div v-if="enabled" class="st-byline">
            <strong>命定之诗与黄昏之歌v4.3</strong>
            <span>2026年11月11日 11:12</span>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h1m6 0h1m6 0h1" stroke-width="3.5" /></svg>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 16 17 3l4 4-13 13-5 1zM14 6l4 4" /></svg>
          </div>
          <div class="st-text">
            <div ref="container" class="dx-lab-user-design"><slot /></div>
            <article v-if="enabled && showStory" class="game-text" aria-label="遊戲正文">
              <p v-for="(paragraph, i) in story" :key="i">
                <span v-for="(part, j) in paragraph" :key="j" :class="{ dialogue: part.startsWith('“') }">{{
                  part
                }}</span>
              </p>
            </article>
          </div>
        </div>
      </div>
    </div>
    <div v-if="enabled" class="st-compose" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M3 5h18M3 12h18M3 19h18" /></svg>
      <svg viewBox="0 0 24 24"><path d="M3 18 17 4l3 3L6 21zM13 8l3 3M5 3v6M2 6h6m10 8v7m-3-4h6" /></svg>
      <span>输入想要发送的消息，或输入 /? 获取帮助</span>
      <svg viewBox="0 0 24 24"><path d="M14 2A10 10 0 1 0 22 16 9 9 0 0 1 14 2Z" fill="currentColor" /></svg>
      <svg viewBox="0 0 24 24"><path d="M2 11 22 3 17 21l-6-6-4 3v-5L19 5 7 13Z" fill="currentColor" /></svg>
    </div>
    <div v-if="enabled && notice" class="notice" role="status">{{ notice }}</div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { gameTextFor } from './gameText';
const props = defineProps<{
  enabled: boolean;
  light: boolean;
  mobile: boolean;
  width: number;
  height: number;
  fixture: string;
  showStory: boolean;
}>();
const story = computed(() => gameTextFor(props.fixture));
const emit = defineEmits<{ measure: [width: number] }>();
const chat = ref<HTMLElement>();
const container = ref<HTMLElement>();
const notice = ref('');
const toolbar = [
  'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4',
  'M8 3v6m8-6v6M5 9h14v2a7 7 0 0 1-14 0zM12 18v4',
  'M3 5h18M12 5v16M8 21h8',
  'M3 4q5-2 9 2 4-4 9-2v15q-5-2-9 2-4-4-9-2zM12 6v15',
  'M9 3h6l1 3 4 2v8l-4 2-1 3H9l-1-3-4-2V8l4-2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  'M3 4h18v16H3zM3 16l6-7 6 7 3-3 3 3M16 8h1',
  'M4 4h6a3 3 0 1 1 5 0h5v6a3 3 0 1 0 0 5v5H4v-5a3 3 0 1 0 0-5z',
  'M12 3a9 9 0 1 0 0 18c4 0-1-6 4-6 8 0 6-12-4-12ZM7 10h1m2-4h1m4 1h1m1 4h1',
  'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 10h1m6 0h1M8 14q4 6 8 0',
  'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21a8 8 0 0 1 16 0zM18 4a4 4 0 0 1 0 7m0 3 3 2 1 5',
];
let observer: ResizeObserver | undefined;
let timeout: number | undefined;
function previewSave() {
  notice.value = '僅供預覽，未寫入酒館';
  clearTimeout(timeout);
  timeout = window.setTimeout(() => (notice.value = ''), 2300);
}
defineExpose({ previewSave });
onMounted(() => {
  observer = new ResizeObserver(([entry]) => emit('measure', Math.round(entry.contentRect.width)));
  if (container.value) observer.observe(container.value);
});
watch(
  () => [props.fixture, props.mobile, props.enabled],
  () => {
    notice.value = '';
    chat.value?.scrollTo(0, 0);
  },
);
onBeforeUnmount(() => {
  observer?.disconnect();
  clearTimeout(timeout);
});
</script>
<style scoped lang="scss">
.lab-host {
  position: relative;
  margin: auto;
  flex: none;
}
.in-tavern {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 35px minmax(0, 1fr) 39px;
  height: var(--screen-height);
  color: #f0f0f0;
  background: #1c1c21;
  box-shadow: 0 6px 22px #0003;
  overflow: hidden;
  font:
    15px/22px 'Segoe UI',
    'Microsoft YaHei',
    sans-serif;
  .st-chat {
    overflow: auto;
    scrollbar-gutter: stable;
    &::-webkit-scrollbar {
      width: 10px;
    }
    &::-webkit-scrollbar-thumb {
      background: #595963;
      border: 2px solid #1c1c21;
      border-radius: 8px;
    }
  }
  .st-message {
    padding: 10px 10px 0;
  }
  .st-block {
    padding: 20px;
    background: #232328;
    border-radius: 10px;
    margin-top: 20px;
    overflow: hidden;
  }
  .st-text {
    padding: 5px 0;
    overflow-wrap: anywhere;
    font-weight: 500;
  }
  .dx-lab-user-design {
    padding: 12px 0 24px;
  }
  &.phone {
    grid-template-rows: 35px minmax(0, 1fr) 49px;
    .st-byline {
      flex-wrap: nowrap;
      span {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      strong {
        flex-shrink: 0;
        font-size: 14px;
      }
    }
    .st-chat {
      scrollbar-width: none;
      scrollbar-gutter: auto;
      border-inline: 1px solid #5a5a64;
    }
    .st-block {
      padding: 15px;
    }
    .st-text {
      font-size: 1.15em;
    }
  }
}
.st-top,
.st-compose,
.st-author,
.st-byline {
  display: flex;
  align-items: center;
  gap: 12px;
}
.st-top,
.st-compose {
  justify-content: space-evenly;
  padding: 0 10px;
  background: #1e1e23;
  color: #c6c6cd;
}
.st-top {
  color: #616168;
  box-shadow: 0 6px 12px #0006;
  z-index: 1;
  padding: 0;
  justify-content: space-around;
  gap: 4px;
}
.st-top svg {
  width: 26px;
  stroke-width: 2.6;
}
.st-compose {
  color: #d0d0d6;
}
.st-compose span {
  flex: 1;
  min-width: 0;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #92929d;
  font-size: 13px;
}
.st-avatar {
  height: 50px;
  width: 50px;
  border-radius: 50%;
  background: radial-gradient(circle at 70% 30%, #d79d65, #384873 45%, #111524 76%);
  color: #ffedc0;
  box-shadow:
    inset 0 0 0 2px #ede4d9,
    0 0 6px #ffffff66;
  display: grid;
  place-items: center;
}
.st-avatar svg {
  width: 48px;
  stroke-width: 0.8;
}
.game-text {
  color: #d6d6d9;
  font-size: 1.02em;
  font-weight: 600;
  line-height: 1.8;
}
.game-text p {
  margin: 0 0 12px;
}
.game-text .dialogue {
  color: #e6aa64;
}
.st-author,
.st-byline {
  color: #a4a4ae;
  font-size: 12px;
}
.st-byline {
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11px;
  font-weight: 600;
  margin-bottom: 10px;
}
.st-byline strong {
  font-size: 15px;
  min-width: 0;
  overflow-wrap: anywhere;
  color: #f0f0f0;
}
.st-byline span {
  margin-right: auto;
}
svg {
  width: 22px;
  flex-shrink: 0;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.9;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.st-byline svg {
  width: 15px;
  opacity: 0.55;
}
.notice {
  position: absolute;
  bottom: 58px;
  left: 50%;
  transform: translateX(-50%);
  background: #272735;
  border: 1px solid #828290;
  padding: 8px 16px;
  border-radius: 6px;
  white-space: nowrap;
  z-index: 30;
  font-size: 14px;
  pointer-events: none;
}
.in-tavern.day {
  color-scheme: light;
  color: #263142;
  background: #e9edf2;
  .st-chat {
    border-color: #c8d0dc;
    &::-webkit-scrollbar-thumb {
      background: #9ba6b5;
      border-color: #e9edf2;
    }
  }
  .st-block {
    background: #fff;
  }
  .st-top,
  .st-compose,
  .notice {
    background: #f9fbfe;
    color: #536276;
  }
  .st-top {
    box-shadow: 0 4px 12px #2333441c;
  }
  .st-compose {
    border-top: 1px solid #d5dce6;
  }
  .st-compose span,
  .st-author,
  .st-byline {
    color: #5d6a7a;
  }
  .st-byline strong,
  .game-text {
    color: #202b39;
  }
  .game-text .dialogue {
    color: #944f0c;
  }
}
</style>
