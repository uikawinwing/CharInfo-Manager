import { canonicalImgbedGalleryUrl } from '../services/imgbedBridge';
import {
  createImgbedUploadId, ImgbedUploadError, IMG_BED_UPLOAD_OPERATION_TIMEOUT_MS, validItems,
  type ImgbedUploadBridge, type ImgbedUploadState, type ImgbedUploadInput, type ImgbedUploadProgress,
} from '../services/imgbedUploadBridge';

export const ACCOUNT_CHANNEL = 'charinfo-website-login';

// Only the top-level website uses the account cookie. Never proxy these calls over a MessagePort.
export function createAccountUpload(): ImgbedUploadBridge {
  if (window !== window.top) throw new Error('请在独立网页中使用网站账号。');
  let state: ImgbedUploadState = { status: 'idle' };
  const listeners = new Set<(value: ImgbedUploadState) => void>();
  let active: AbortController | undefined;
  let checking: Promise<void> | undefined;
  let disposed = false;
  let retry: { id: string; account: string } | undefined;
  function publish(value: ImgbedUploadState) {
    if (disposed) return;
    state = value;
    listeners.forEach(fn => fn({ ...state }));
  }
  async function check() {
    if (state.status === 'idle') publish({ status: 'loading' });
    try {
      const response = await fetch('/api/user/me', { cache: 'no-store', credentials: 'same-origin' });
      if (response.status === 401) return publish({ status: 'required' });
      if (!response.ok) throw new Error();
      const { authenticated, user } = await response.json();
      if (!authenticated || typeof user?.id !== 'string' || !user.id) throw new Error();
      publish({ status: 'connected', accountId: user.id, accountName: user.username });
    } catch {
      publish({ status: 'error', message: '无法读取网站账号，请检查网络后重试。' });
    }
  }
  function status() {
    return checking ??= check().finally(() => { checking = undefined; });
  }
  function resume() {
    if (!active && listeners.size && !document.hidden) void status();
  }
  window.addEventListener('focus', resume);
  document.addEventListener('visibilitychange', resume);
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(ACCOUNT_CHANNEL) : undefined;
  if (channel) channel.onmessage = () => {
    if (!active && listeners.size) void status();
  };
  async function operation<T>(callback: (account: string, signal: AbortSignal) => Promise<T>) {
    if (disposed || active) throw new ImgbedUploadError(disposed ? 'disposed' : 'busy');
    const account = state.accountId;
    if (!account) throw new Error('请登录 ImgBed 后再试。');
    const controller = new AbortController();
    active = controller;
    const timer = setTimeout(() => controller.abort(new ImgbedUploadError('timeout')), IMG_BED_UPLOAD_OPERATION_TIMEOUT_MS);
    try {
      return await callback(account, controller.signal);
    } finally {
      clearTimeout(timer);
      active = undefined;
    }
  }
  async function post(account: string, signal: AbortSignal, endpoint: string, data: File | object) {
    const response = await fetch('/api/user/charinfo/' + endpoint, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', signal,
      headers: { 'X-CharInfo-Account': account, 'Content-Type': data instanceof File ? data.type : 'application/json' },
      body: data instanceof File ? data : JSON.stringify(data),
    });
    const result = await response.json();
    if (response.status === 401 || result.code === 'ACCOUNT_CHANGED') {
      await status();
      throw new Error('登录已过期或账号已切换，请使用原账号重试。');
    }
    if (!response.ok) {
      if (result.code === 'GALLERY_UNAVAILABLE') throw new Error('无法修改此图库，请核对图库归属和角色姓名。');
      throw new ImgbedUploadError(result.code === 'INPUT_REJECTED' ? 'rejected' : 'failed');
    }
    return result;
  }
  function gallery(data: Record<string, unknown>, id: string | null, name: string) {
    if (typeof data.albumId !== 'string' || !canonicalImgbedGalleryUrl(data.albumId) ||
      (id && data.albumId !== id) || data.characterName !== name || !validItems(data.items)) {
      throw new ImgbedUploadError('invalid');
    }
    return { albumId: data.albumId, characterName: name, items: data.items };
  }
  function cancel() { active?.abort(new ImgbedUploadError('cancelled')); }
  return {
    website: true,
    getState: () => ({ ...state }),
    subscribe(fn) {
      listeners.add(fn);
      fn({ ...state });
      return () => { listeners.delete(fn); };
    },
    status,
    readGallery: (albumId: string, characterName: string) => operation(async (account, signal) => {
      const result = await post(account, signal, 'gallery', { action: 'read', requestId: createImgbedUploadId(), albumId, characterName });
      return gallery(result, albumId, characterName);
    }),
    save: (input: ImgbedUploadInput, progress?: (value: ImgbedUploadProgress) => void) => operation(async (account, signal) => {
      const { requestId, albumId, characterName, files, order } = input;
      if (retry?.id === requestId && retry.account !== account) throw new ImgbedUploadError('invalid');
      retry = { id: requestId, account };
      signal.addEventListener('abort', () => {
        // Stop the pending server commit too. A retry keeps the same request ID
        // and checks the stored result in case the response was already in flight.
        void fetch('/api/user/charinfo/gallery', {
          method: 'POST', credentials: 'same-origin', keepalive: true,
          headers: { 'X-CharInfo-Account': account, 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'cancel', requestId }),
        }).catch(() => { /* The draft stays locked to this request until verified. */ });
      }, { once: true });
      const submit = (action: string, fields = {}) => post(account, signal, 'gallery', { action, requestId, ...fields });
      let result = await submit('prepare', {
        albumId, characterName, order,
        files: files.map(({ file, ...rest }) => ({ ...rest, type: file.type, name: file.name, size: file.size })),
      });
      if (!result.remoteGalleryUrl) {
        for (const item of files) {
          const query = new URLSearchParams({ request_id: requestId, upload_id: item.id });
          await post(account, signal, 'file?' + query, item.file);
        }
        for (;;) {
          result = await submit('commit');
          if (!result.pending) break;
          if (result.total !== files.length || !Number.isInteger(result.completed) || result.completed < 0 ||
            result.completed > files.length || !['uploading', 'saving'].includes(result.phase)) throw new ImgbedUploadError('invalid');
          progress?.(result);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      const output = gallery(result, albumId, characterName);
      const remoteGalleryUrl = canonicalImgbedGalleryUrl(output.albumId);
      if (!remoteGalleryUrl || remoteGalleryUrl !== result.remoteGalleryUrl || output.items.length !== order.length)
        throw new ImgbedUploadError('invalid');
      retry = undefined;
      return { ...output, remoteGalleryUrl };
    }),
    cancel,
    destroy() {
      disposed = true;
      cancel();
      listeners.clear();
      channel?.close();
      window.removeEventListener('focus', resume);
      document.removeEventListener('visibilitychange', resume);
    },
  };
}
