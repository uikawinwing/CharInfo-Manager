import type { ManagedRuntime, RuntimeRelease } from './releaseBootstrap.ts';
import { readRuntimeSettings } from './runtimeSettings.ts';
import { createUpdateController, type UpdateController } from './selfUpdate.ts';

export type ManualInstallSink = {
  register(release: RuntimeRelease): void;
};
export type RejectedReleaseCleanup = (version: string | null) => void;

type ConsentScope = Window & typeof globalThis & {
  __CHARINFO_MANUAL_INSTALL_V1__?: ManualInstallSink;
  __CHARINFO_REJECTED_RELEASE_CLEANUPS_V1__?: Set<RejectedReleaseCleanup>;
  __CHARINFO_ACTIVE_RELEASE_STYLES_V1__?: HTMLStyleElement[];
  __CHARINFO_LOADER_CONTEXT__?: { roots: string[]; defaultVersion: string; fallbackVersion: string | null };
};

export function createConsentRuntime(
  initial: RuntimeRelease,
  updates: UpdateController,
  importModule: (url: string) => Promise<unknown>,
): ManagedRuntime {
  const scope = window as ConsentScope;
  const host = window.parent ?? window;
  const releases = new Map<string | null, RuntimeRelease>([[initial.version, initial]]);
  let current = initial;
  let inner: ManagedRuntime;
  let running = false;

  function activateStyles(release: RuntimeRelease) {
    for (const item of releases.values()) for (const style of item.styles ?? []) style.remove();
    for (const style of release.styles ?? []) document.head.append(style);
    scope.__CHARINFO_ACTIVE_RELEASE_STYLES_V1__ = release.styles ?? [];
  }

  async function loadRelease(version: string): Promise<RuntimeRelease> {
    const cached = releases.get(version);
    if (cached) return cached;
    const defaults = ['testingcf', 'cdn', 'fastly', 'gcore'].map(
      origin => `https://${origin}.jsdelivr.net/gh/uikawinwing/CharInfo-Manager@v{version}`,
    );
    const supplied = scope.__CHARINFO_LOADER_CONTEXT__?.roots;
    const roots = Array.isArray(supplied) ? supplied.filter(root => defaults.includes(root)) : defaults;
    const errors: unknown[] = [];
    for (const root of new Set([...roots, ...defaults])) {
      if (!running) throw new Error('角色管理库已卸载，取消更新。');
      const beforeStyles = new Set(document.head.querySelectorAll('style'));
      const cleanupRejected: RejectedReleaseCleanup = rejectedVersion => {
        if (rejectedVersion !== version) return;
        const ownedStyles = new Set([
          ...beforeStyles,
          ...[...releases.values()].flatMap(release => release.styles ?? []),
          ...(scope.__CHARINFO_ACTIVE_RELEASE_STYLES_V1__ ?? []),
        ]);
        for (const style of document.head.querySelectorAll('style')) if (!ownedStyles.has(style)) style.remove();
      };
      const sink: ManualInstallSink = {
        register(release) {
          if (!running || release.version !== version) {
            cleanupRejected(version);
            throw new Error(`更新产物版本不匹配，需要 ${version}。`);
          }
          release.styles = Array.from(document.head.querySelectorAll('style')).filter(style => !beforeStyles.has(style));
          for (const style of release.styles) style.remove();
          releases.set(version, release);
        },
      };
      scope.__CHARINFO_MANUAL_INSTALL_V1__ = sink;
      const cleanups = scope.__CHARINFO_REJECTED_RELEASE_CLEANUPS_V1__ ??= new Set();
      cleanups.add(cleanupRejected);
      const importSettled = () => {
        cleanups.delete(cleanupRejected);
        if (!cleanups.size && scope.__CHARINFO_REJECTED_RELEASE_CLEANUPS_V1__ === cleanups) {
          delete scope.__CHARINFO_REJECTED_RELEASE_CLEANUPS_V1__;
        }
      };
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const request = importModule(`${root.replace('{version}', version.slice(1))}/dist/char_info_viewer_runtime/index.js`);
        void request.then(importSettled, importSettled);
        await Promise.race([
          request,
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => reject(new Error(`${version} 下载超时。`)), 12000);
          }),
        ]);
        if (!running) throw new Error('角色管理库已卸载，取消更新。');
        const release = releases.get(version);
        if (release) return release;
        throw new Error(`${version} 没有完成运行时注册。`);
      } catch (error) {
        errors.push(error);
        for (const style of document.head.querySelectorAll('style')) if (!beforeStyles.has(style)) style.remove();
      } finally {
        clearTimeout(timeout);
        if (scope.__CHARINFO_MANUAL_INSTALL_V1__ === sink) delete scope.__CHARINFO_MANUAL_INSTALL_V1__;
      }
    }
    throw new AggregateError(errors, `${version} 在全部 CDN 上加载失败。`);
  }

  async function install(version: string) {
    const release = await loadRelease(version);
    if (!running) throw new Error('角色管理库已卸载，取消更新。');
    const previous = inner;
    const previousRelease = current;
    let candidate: ManagedRuntime | undefined;
    previous.stop({ restoreNativeMessages: false });
    try {
      activateStyles(release);
      candidate = release.createRuntime(updates);
      candidate.start();
    } catch (error) {
      candidate?.stop({ restoreNativeMessages: false });
      activateStyles(previousRelease);
      previous.start();
      toastr.error('更新失败，已恢复原版本。请在设置的「更新」中重试。');
      throw error;
    }
    inner = candidate;
    current = release;
    updates.markWorking(version, previousRelease.version);
    try {
      scope.sessionStorage.setItem('destiny:loaded:角色管理库', JSON.stringify({
        version: version.slice(1),
        defaultVersion: scope.__CHARINFO_LOADER_CONTEXT__?.defaultVersion ?? initial.version?.slice(1),
        ready: true,
      }));
    } catch (error) {
      console.warn('[CharInfo Update] 无法保存本次运行版本：', error);
    }
    toastr.success(`角色管理库已更新至 ${version}。`);
  }

  updates.stop();
  const replacement = createUpdateController({
    storage: {
      getItem: key => host.localStorage.getItem(key),
      setItem: (key, value) => host.localStorage.setItem(key, value),
    },
    install,
  });
  Object.assign(updates, replacement);
  updates.setCurrentVersion(initial.version);
  updates.setAutoUpdate(readRuntimeSettings(getVariables({ type: 'script' })).autoUpdateEnabled);
  inner = initial.createRuntime(updates);
  return {
    start() {
      activateStyles(current);
      inner.start();
      running = true;
      updates.start();
    },
    stop(options) {
      running = false;
      updates.stop();
      inner.stop(options);
    },
  };
}
