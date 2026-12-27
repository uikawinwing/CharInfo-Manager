import { createApp } from 'vue';
import FullEditor from '../FullEditor.vue';
import { createImgbedBridge } from '../services/imgbedBridge';
import { createImgbedUploadBridge } from '../services/imgbedUploadBridge';
import { ACCOUNT_CHANNEL, createAccountUpload } from './accountUpload';
import { EDITOR_PROTOCOL, type EditorSession } from './protocol';
import '../../char_info_shared/managerTheme.css';

const root = document.querySelector<HTMLElement>('#app')!;
function start(session?: EditorSession, port?: MessagePort) {
  const imgbedBridge = port ? createImgbedBridge(window) : undefined;
  const imgbedUploadBridge = port ? createImgbedUploadBridge(window, location.origin) : createAccountUpload();
  const app = createApp(FullEditor, {
    session, port, imgbedBridge, imgbedUploadBridge,
    themeMode: session?.themeMode ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'),
    debugEnabled: session?.debugEnabled ?? false,
    forceMobileLayout: session?.forceMobileLayout ?? false,
    fontSizeAdjustment: session?.fontSizeAdjustment ?? 0,
  });
  app.mount(root);
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    app.unmount();
    imgbedBridge?.destroy();
    imgbedUploadBridge.destroy();
    port?.close();
  });
}

if (window.parent === window && location.search === '?signed-in=1') {
  root.style.cssText = 'display:grid;place-content:center;gap:16px;text-align:center;padding:16px;box-sizing:border-box';
  root.textContent = '已返回 ImgBed，请关闭此窗口，回到原编辑器继续选图。';
  const close = document.createElement('button');
  close.textContent = '关闭窗口，返回编辑器';
  close.onclick = () => window.close();
  root.append(close);
  if (typeof BroadcastChannel === 'function') {
    const channel = new BroadcastChannel(ACCOUNT_CHANNEL);
    channel.postMessage('refresh');
    channel.close();
  }
  window.close();
} else if (window.parent === window) {
  start();
} else {
  const params = new URLSearchParams(location.hash.slice(1));
  const origin = params.get('origin');
  const id = params.get('id');
  root.textContent = '正在连接酒馆…';
  const timer = window.setTimeout(() => { root.textContent = '酒馆连接已失效，请从酒馆重新打开编辑器。'; }, 12000);
  if (origin && /^https?:\/\//.test(origin) && new URL(origin).origin === origin && id) {
    const channel = new MessageChannel();
    channel.port1.onmessage = ({ data }) => {
      if (data?.type !== 'init' || data.id !== id || !data.session?.profile) return;
      clearTimeout(timer);
      channel.port1.onmessage = null;
      start(data.session, channel.port1);
    };
    window.parent.postMessage({ protocol: EDITOR_PROTOCOL, id }, origin, [channel.port2]);
  }
}
