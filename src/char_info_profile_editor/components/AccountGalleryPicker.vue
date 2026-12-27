<template>
  <section class="account-picker" aria-label="从我的图库选择图片或视频" :aria-busy="busy">
    <label class="album-field">
      我的图库
      <select v-if="albums.length" v-model="albumId" :disabled="confirming" @change="loadAlbum">
        <option v-for="album in albums" :key="album.id" :value="album.id">{{ album.name }}</option>
      </select>
    </label>
    <p v-if="busy" role="status">{{ confirming ? '正在核对账号…' : '正在读取图库…' }}</p>
    <div v-else-if="error" class="picker-error" role="alert">
      {{ error }}
      <button type="button" @click="albums.length ? loadAlbum() : start()">重试</button>
    </div>
    <p v-else-if="!albums.length" role="status">还没有图库。可以先从手机或电脑上传图片或视频。</p>
    <p v-else-if="!media.length" role="status">这个图库里没有可用的图片或视频。请换一个图库试试。</p>
    <div v-else class="picker-grid" role="group" aria-label="选择图片或视频，可多选">
      <div v-for="item in media" :key="item.url" class="picker-entry">
        <button
          type="button"
          class="picker-tile"
          :aria-pressed="selected.has(item.url)"
          :aria-label="hidden(item) ? '显示敏感内容：' + item.title : item.title"
          :disabled="failed.has(item.url)"
          @click="toggle(item)"
        >
          <span v-if="hidden(item)" class="placeholder">敏感内容<br />点击查看</span>
          <span v-else-if="failed.has(item.url)" class="placeholder">无法加载</span>
          <video v-else-if="item.format" v-thumbnail="item.url" muted playsinline preload="metadata" aria-hidden="true"></video>
          <img
            v-else
            :src="item.thumbnail"
            alt=""
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
            @error="fallback($event, item)"
          />
          <span v-if="selected.has(item.url)" aria-hidden="true" class="tick">✓</span>
          <span class="caption">{{ item.title }}</span>
        </button>
        <button
          v-if="item.format && !hidden(item)"
          type="button"
          class="video-preview"
          :aria-label="'预览视频：' + item.title"
          @click="preview(item)"
        >▶ {{ item.format }}</button>
      </div>
    </div>
    <dialog ref="player" class="picker-player" aria-label="视频预览" @keydown.esc.stop @close="playing = null">
      <template v-if="playing">
        <strong>{{ playing.title }}</strong>
        <video v-if="!previewFailed" :src="playing.url" controls muted autoplay playsinline loop @error="previewFailed = true"></video>
        <p v-else role="alert">无法播放，请检查视频链接或浏览器格式支持。仍可选择此视频。</p>
        <footer>
          <button type="button" @click="player?.close()">关闭预览</button>
          <button class="confirm" type="button" @click="toggle(playing); player?.close()">
            {{ selected.has(playing.url) ? '取消选择' : '选择此视频' }}
          </button>
        </footer>
      </template>
    </dialog>
    <p v-if="selected.size" aria-live="polite">已选 {{ selected.size }} 项，可跨图库选择。仅添加链接，原图库保持不变。</p>
    <footer>
      <button type="button" @click="emit('close')">取消</button>
      <button v-if="selected.size" type="button" :disabled="confirming" @click="selected.clear()">清空</button>
      <button type="button" class="confirm" :disabled="busy || !selected.size" @click="add">
        {{ selected.size ? '添加 ' + selected.size + ' 项' : '添加所选媒体' }}
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { remoteMediaKindFromUrl } from '../../char_info_shared/remoteMediaUrl';
import { displayImgbedMediaTitle } from '../services/imgbedBridge';

type Picked = { title: string; url: string };
type Media = Picked & { thumbnail: string; nsfw: boolean; format: string };
type Album = { id: string; name: string };
const props = defineProps<{ accountId: string }>();
const emit = defineEmits<{ add: [items: Picked[]]; authExpired: []; close: [] }>();
const albums = ref<Album[]>([]);
const albumId = ref('');
const media = ref<Media[]>([]);
const player = ref<HTMLDialogElement>();
const playing = ref<Media | null>(null);
const previewFailed = ref(false);
// Don't request every full video when opening a large gallery.
const thumbnails = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const video = entry.target as HTMLVideoElement;
    thumbnails.unobserve(video);
    if (video.isConnected) video.src = video.dataset.source + '#t=0.1';
  }
});
const vThumbnail = {
  mounted(video: HTMLVideoElement, { value }: { value: string }) {
    video.dataset.source = value;
    thumbnails.observe(video);
  },
  beforeUnmount(video: HTMLVideoElement) { thumbnails.unobserve(video); },
};
function preview(item: Media) {
  playing.value = item;
  previewFailed.value = false;
  player.value?.showModal();
}
const selected = ref(new Map<string, Picked>());
const revealed = ref(new Set<string>());
const failed = ref(new Set<string>());
const error = ref('');
const busy = ref(false);
const confirming = ref(false);
let controller: AbortController | undefined;

async function get(path: string, signal: AbortSignal) {
  const response = await fetch('/api/user/' + path, { credentials: 'same-origin', cache: 'no-store', signal });
  if (response.status === 401) throw new Error('expired');
  if (!response.ok) throw new Error('unavailable');
  return response.json();
}

async function checkAccount(signal: AbortSignal) {
  const data = await get('me', signal);
  if (!props.accountId || !data.authenticated || data.user?.id !== props.accountId) throw new Error('expired');
}

async function run(action: (signal: AbortSignal) => Promise<void>) {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  busy.value = true;
  error.value = '';
  try {
    await action(signal);
  } catch (cause) {
    if (signal.aborted) return;
    if (cause instanceof Error && cause.message === 'expired') {
      selected.value.clear();
      media.value = [];
      albums.value = [];
      emit('authExpired');
    } else {
      error.value = '读取图库失败，请检查网络后重试。';
    }
  } finally {
    if (!signal.aborted) busy.value = confirming.value = false;
  }
}

function start() {
  selected.value.clear();
  revealed.value.clear();
  failed.value.clear();
  albums.value = [];
  player.value?.close();
  media.value = [];
  confirming.value = false;
  return run(async signal => {
    await checkAccount(signal);
    const data = await get('albums', signal);
    if (signal.aborted) return;
    albums.value = data.albums.filter((album: Album) =>
      typeof album?.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(album.id) && typeof album.name === 'string');
    albumId.value = albums.value[0]?.id ?? '';
    if (albumId.value) await readAlbum(signal);
  });
}

function loadAlbum() {
  media.value = [];
  return run(readAlbum);
}

async function readAlbum(signal: AbortSignal) {
  const id = albumId.value;
  const data = await get('albums/' + encodeURIComponent(id), signal);
  if (signal.aborted) return;
  if (data.album?.id !== id || data.album.owner_id !== props.accountId) throw new Error('expired');
  const next: Media[] = [];
  for (const file of data.items) {
    if (file?.moderation_status !== 'active' || typeof file.id !== 'string') continue;
    const parts = file.id.split('/');
    if (parts.some((part: string) => !part || part === '.' || part === '..' || part.includes('\\'))) continue;
    const path = parts.map(encodeURIComponent).join('/');
    const url = location.origin + '/file/' + path;
    const kind = remoteMediaKindFromUrl(url);
    if (!kind || !file.file_type?.startsWith(kind + '/')) continue;
    const format = kind === 'video' ? (url.toLowerCase().endsWith('.webm') ? 'WebM' : 'MP4') : '';
    const label = displayImgbedMediaTitle(file.file_name || parts.at(-1), next.length);
    const title = format && label === `图片 ${next.length + 1}` ? `视频 ${next.length + 1}` : label;
    next.push({ title, url, thumbnail: '/thumb/' + path, nsfw: file.nsfw === true, format });
  }
  media.value = next;
}

function hidden(item: Media) {
  return item.nsfw && !revealed.value.has(item.url);
}

function toggle(item: Media) {
  if (hidden(item)) revealed.value.add(item.url);
  else if (selected.value.has(item.url)) selected.value.delete(item.url);
  else selected.value.set(item.url, { title: item.title, url: item.url });
}

function fallback(event: Event, item: Media) {
  const image = event.target as HTMLImageElement;
  if (image.src !== item.url) image.src = item.url;
  else {
    failed.value.add(item.url);
    selected.value.delete(item.url);
  }
}

function add() {
  confirming.value = true;
  return run(async signal => {
    await checkAccount(signal);
    if (!signal.aborted) emit('add', [...selected.value.values()]);
  });
}

watch(() => props.accountId, start, { immediate: true });
onBeforeUnmount(() => {
  thumbnails.disconnect();
  controller?.abort();
});
</script>

<style scoped>
.account-picker, .album-field { display: grid; min-width: 0; gap: 10px; }
.account-picker { grid-template-columns: minmax(0, 1fr); text-align: left; }
.album-field { gap: 6px; font-weight: 600; }
.account-picker p, .picker-error { margin: 0; font-size: var(--editor-note); line-height: 1.5; color: var(--text-secondary); }
.picker-error { color: var(--ci-danger); }
.account-picker select, .account-picker button {
  min-width: 0; min-height: 44px; padding: 7px 10px; border: 1px solid var(--border-strong);
  background: var(--surface-raised); border-radius: 9px; color: var(--text); font: inherit; cursor: pointer;
}
.account-picker select { width: 100%; text-overflow: ellipsis; }
.account-picker button:disabled { opacity: .6; cursor: default; }
.account-picker button:focus-visible, .account-picker select:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
.picker-grid {
  display: grid; grid-template-columns: repeat(auto-fill,minmax(min(86px, 100%), 1fr)); gap: 8px;
  max-height: 320px; overflow-y: auto; padding: 3px; overscroll-behavior: contain;
}
.picker-entry { position: relative; min-width: 0; }
.account-picker .picker-tile { position: relative; width: 100%; padding: 0; overflow: hidden; font-size: var(--editor-note); }
.picker-tile img, .picker-tile video, .placeholder { display: grid; place-content: center; width: 100%; aspect-ratio: 1; object-fit: cover; pointer-events: none; }
.account-picker .video-preview {
  position: absolute; top: 4px; left: 4px; min-height: 34px; padding: 0 6px; border: 0;
  background: rgb(0 0 0 / 74%); color: white; font-size: 12px; font-weight: 650;
}
.picker-player {
  width: min(92%, 540px); max-height: 90%; margin: auto; padding: 14px; box-sizing: border-box;
  background: var(--surface-raised); color: var(--text); border: 1px solid var(--border-strong); border-radius: 14px;
  overflow: auto; overflow-wrap: anywhere;
}
.picker-player::backdrop { background: rgb(0 0 0 / 72%); }
.picker-player video { display: block; width: 100%; max-height: 60dvh; object-fit: contain; margin: 12px 0; background: black; }
.caption { display: block; padding: 5px; text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }
.picker-tile[aria-pressed="true"] { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary); color: var(--primary); }
.tick { position: absolute; top: 5px; right: 5px; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; }
.account-picker footer { display: flex; flex-wrap: wrap; gap: 6px; }
.account-picker .confirm { flex: 1 1 auto; font-weight: 650; border-color: transparent; }
.account-picker .confirm, .tick { background: var(--primary); color: var(--ci-on-primary); }
</style>
