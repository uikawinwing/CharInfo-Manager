<template>
  <div class="hosted-editor">
    <iframe ref="frame" title="在线角色档案编辑器" referrerpolicy="no-referrer" allow="clipboard-write" @load="loaded"></iframe>
    <div v-if="status !== 'ready'" class="connection" role="status">
      <strong>{{ status === 'loading' ? '正在打开在线编辑器…' : '无法连接在线编辑器' }}</strong>
      <p v-if="status === 'failed'">请检查网络，或在「查看器设置 → 管理库」切换 ImgBed 站点。也可以返回使用快速建立。</p>
      <div>
        <button v-if="status === 'failed'" type="button" @click="connect">重试</button>
        <button type="button" @click="emit('leave', 'back')">返回</button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { IMG_BED_ORIGIN } from './services/imgbedBridge';
import { EDITOR_PROTOCOL, readProfile, type EditorSession } from './web/protocol';
import type { CharacterProfile } from '../char_info_shared/characterProfile';
const props = defineProps<{
  session: EditorSession;
  confirmSave: (characterName: string, uploading: boolean) => boolean;
  save: (profile: CharacterProfile) => Promise<{ ok: boolean; message: string }>;
}>();
const emit = defineEmits<{ leave: [action: 'close' | 'back' | 'change']; dirty: [dirty: boolean] }>();
const frame = ref<HTMLIFrameElement>();
const status = ref<'loading' | 'ready' | 'failed'>('loading');
let id = '';
let port: MessagePort | undefined;
let timer: number;
let saving = false;
let approval: { token: string; characterName: string; expires: number } | undefined;
let host: Window;
let firstLoad = true;
function disconnect() {
  approval = undefined;
  clearTimeout(timer);
  port?.close();
  port = undefined;
  id = '';
}
function loaded() {
  if (!firstLoad && port) {
    disconnect();
    status.value = 'failed';
  }
  firstLoad = false;
}
function connect() {
  disconnect();
  firstLoad = true;
  status.value = 'loading';
  id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
  const url = new URL('/editor/', IMG_BED_ORIGIN);
  url.hash = new URLSearchParams({ origin: window.parent.location.origin, id }).toString();
  frame.value!.src = url.href;
  timer = window.setTimeout(() => { disconnect(); status.value = 'failed'; }, 20000);
}
function receive(event: MessageEvent) {
  if (event.origin !== IMG_BED_ORIGIN || event.source !== frame.value?.contentWindow || !id || port ||
    event.data?.protocol !== EDITOR_PROTOCOL || event.data.id !== id || event.ports.length !== 1) return;
  const channel = event.ports[0];
  port = channel;
  channel.onmessage = async ({data}) => {
    if (channel !== port) return;
    if (data?.type === 'mounted') {
      clearTimeout(timer);
      status.value = 'ready';
      return;
    }
    if (status.value !== 'ready') return;
    if (data?.type === 'dirty') emit('dirty', data.dirty === true);
    if (saving) return;
    if (['close', 'back', 'change'].includes(data?.type)) {
      emit('dirty', data.dirty === true);
      emit('leave', data.type);
    } else if (data?.type === 'preflight' || data?.type === 'save') {
      saving = true;
      const reply = data.type === 'preflight' ? 'preflight-result' : 'result';
      const previous = approval;
      approval = undefined;
      try {
        if (data.type === 'preflight') {
          const characterName = typeof data.characterName === 'string' ? data.characterName.trim() : '';
          if (!props.confirmSave(characterName, true)) {
            channel.postMessage({ type: reply, ok: false, message: '已取消，图片尚未上传。' });
            return;
          }
          const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
          approval = { token, characterName, expires: Date.now() + 12 * 60_000 };
          channel.postMessage({ type: reply, ok: true, token, message: '' });
          return;
        }
        const profile = readProfile(data.profile);
        if (data.token !== undefined) {
          if (!previous || data.token !== previous.token || profile.characterName !== previous.characterName || Date.now() > previous.expires) {
            throw new Error('保存确认已失效或角色已改变，请核对档案后重新保存。');
          }
        } else if (!props.confirmSave(profile.characterName, false)) {
          channel.postMessage({ type: reply, ok: false, message: '已取消，修改仍保留在画布中。' });
          return;
        }
        const result = await props.save(profile);
        channel.postMessage({ type: 'result', ...result });
      } catch (error) {
        channel.postMessage({ type: reply, ok: false, message: error instanceof Error ? error.message : '保存失败。' });
      } finally { saving = false; }
    }
  };
  channel.postMessage({ type: 'init', id, session: JSON.parse(JSON.stringify(props.session)) });
}
watch(() => props.session.forceMobileLayout, mobile => port?.postMessage({ type: 'layout', mobile }));
onMounted(() => {
  host = frame.value!.ownerDocument.defaultView!;
  host.addEventListener('message', receive);
  connect();
});
onBeforeUnmount(() => {
  disconnect();
  host.removeEventListener('message', receive);
});
</script>
<style scoped>
.hosted-editor, iframe, .connection { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.hosted-editor { background: var(--bg); z-index: 10; }
.connection { display: grid; place-content: center; text-align: center; padding: 24px; background: var(--bg); }
button { background: var(--surface-raised); color: inherit; border: 1px solid var(--border); border-radius: 8px; padding: 10px 18px; margin: 12px 6px; cursor: pointer; }
</style>
