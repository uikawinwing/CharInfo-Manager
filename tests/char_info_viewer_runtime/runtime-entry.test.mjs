import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import { registerRuntimeEntry } from '../../src/char_info_viewer_runtime/runtimeEntry.ts';
import { UPDATE_STORAGE_KEY } from '../../src/char_info_viewer_runtime/selfUpdate.ts';

function fixture(t, settings = { autoUpdateEnabled: true, autoUpdateConsentVersion: 1 }) {
  const previous = Object.fromEntries(
    ['window', 'document', '$', 'getVariables', 'toastr'].map(key => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  const values = new Map([
    [
      UPDATE_STORAGE_KEY,
      JSON.stringify({
        latestVersion: 'v0.3.9',
        lastWorkingVersion: 'v0.3.8',
        checkedAt: Date.now(),
        retryAt: 0,
        autoUpdateEnabled: true,
      }),
    ],
  ]);
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const active = new Set();
  const calls = [];
  const notices = [];
  const controllers = new Map();
  const styles = new Set();
  const host = { localStorage: storage };
  globalThis.document = { head: { querySelectorAll: () => [...styles], append: style => styles.add(style) } };
  globalThis.$ = value => (typeof value === 'function' ? queueMicrotask(value) : { on() {} });
  globalThis.getVariables = options => options.type === 'script' ? { char_info_runtime: { settings } } : {};
  globalThis.toastr = { success: value => notices.push(value), error: value => notices.push(value) };
  const scopes = [];
  function scope() {
    const value = { parent: host, sessionStorage: storage };
    scopes.push(value);
    globalThis.window = value;
    return value;
  }
  function release(name, version, fails = false) {
    return {
      version,
      createRuntime: updates => {
        controllers.set(name, updates);
        return {
          start() {
            calls.push(`start:${name}`);
            if (typeof fails === 'function' ? fails() : fails) throw Error('mount failed');
            active.add(name);
          },
          stop() {
            calls.push(`stop:${name}`);
            active.delete(name);
          },
        };
      },
    };
  }
  t.after(() => {
    for (const value of scopes) value.__CHARINFO_BOOTSTRAP_V1__?.stop();
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const style = name => {
    const value = { name, remove: () => styles.delete(value) };
    styles.add(value);
    return value;
  };
  return { scope, release, host, active, calls, notices, values, controllers, styles, style };
}

test('较晚启动的入口取消等待中的旧入口，只保留一个 Runtime 和一次成功提示', async t => {
  const f = fixture(t);
  const first = f.scope();
  let imported;
  registerRuntimeEntry(
    f.release('old anchor', 'v0.3.8'),
    () =>
      new Promise(resolve => {
        imported = resolve;
      }),
  );
  const cancelled = assert.rejects(first.__CHARINFO_BOOTSTRAP_V1__.ready, /取消|未能启动/);
  await setImmediate();
  assert.equal(typeof imported, 'function');
  const second = f.scope();
  registerRuntimeEntry(f.release('second', 'v0.3.9'));
  await second.__CHARINFO_BOOTSTRAP_V1__.ready;
  first.__CHARINFO_BOOTSTRAP_V1__.register(f.release('late first', 'v0.3.9'));
  imported();
  await cancelled;
  assert.deepEqual([...f.active], ['second']);
  assert.deepEqual(
    f.calls.filter(call => call.startsWith('start:')),
    ['start:second'],
  );
  assert.equal(f.notices.length, 1);
  assert.match(f.notices[0], /已更新至 v0.3.9/);
});

test('导入成功但启动抛错不会写入新版运行记录，会清理并恢复保底版本', async t => {
  const f = fixture(t);
  const scope = f.scope();
  registerRuntimeEntry(f.release('anchor', 'v0.3.8'), async () => {
    assert.equal(JSON.parse(f.values.get(UPDATE_STORAGE_KEY)).lastWorkingVersion, 'v0.3.8');
    scope.__CHARINFO_BOOTSTRAP_V1__.register(f.release('bad candidate', 'v0.3.9', true));
  });
  await scope.__CHARINFO_BOOTSTRAP_V1__.ready;
  assert.deepEqual([...f.active], ['anchor']);
  assert.deepEqual(f.calls, ['start:bad candidate', 'stop:bad candidate', 'start:anchor']);
  assert.equal(JSON.parse(f.values.get(UPDATE_STORAGE_KEY)).lastWorkingVersion, 'v0.3.8');
  assert.deepEqual(JSON.parse(f.values.get('destiny:loaded:角色管理库')), {
    version: '0.3.8',
    defaultVersion: '0.3.8',
    ready: true,
  });
  assert.equal(f.notices.length, 0);
});

test('超时模块迟到时不能再次启动或覆盖已经成功运行的备用版本', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture(t);
  const scope = f.scope();
  registerRuntimeEntry(f.release('anchor', 'v0.3.8'), () => new Promise(() => {}));
  await setImmediate();
  for (let index = 0; index < 4; index++) {
    t.mock.timers.tick(12000);
    await setImmediate();
  }
  await scope.__CHARINFO_BOOTSTRAP_V1__.ready;
  assert.deepEqual([...f.active], ['anchor']);
  assert.throws(() => scope.__CHARINFO_BOOTSTRAP_V1__.register(f.release('late', 'v0.3.9')), /版本不匹配/);
  assert.deepEqual([...f.active], ['anchor']);
});

test('旧版默认开启设置不再自动导入已发现的新版本', async t => {
  const f = fixture(t, { autoUpdateEnabled: true });
  const scope = f.scope();
  let imports = 0;
  registerRuntimeEntry(f.release('current', 'v0.3.8'), async () => { imports++; });
  await scope.__CHARINFO_BOOTSTRAP_V1__.ready;
  assert.equal(imports, 0);
  assert.deepEqual([...f.active], ['current']);
  assert.equal(f.controllers.get('current').getCache().autoUpdateEnabled, false);
  assert.equal(typeof f.controllers.get('current').install, 'function');
});

test('手动更新等待下载完成后才切换，旧 V1 宿主仍控制同一个代理和更新器', async t => {
  const f = fixture(t, {});
  const scope = f.scope();
  const oldStyle = f.style('current');
  let wrapped;
  let proxy;
  let registerCalls = 0;
  let stoppedChecks = 0;
  const legacy = { stop: () => { stoppedChecks++; } };
  scope.__CHARINFO_BOOTSTRAP_V1__ = {
    register(release) {
      registerCalls++;
      wrapped = release;
      proxy = release.createRuntime(legacy);
      f.host.CHAR_INFO_VIEWER_RUNTIME = proxy;
      proxy.start();
      legacy.markWorking(release.version);
    },
    stop() { legacy.stop(); proxy.stop(); },
  };
  let finishImport;
  let imports = 0;
  registerRuntimeEntry({ ...f.release('current', 'v0.3.8'), styles: [oldStyle] }, () => {
    imports++;
    return new Promise(resolve => { finishImport = resolve; });
  });
  assert.equal(stoppedChecks, 1);
  assert.equal(f.controllers.get('current'), legacy);
  const installMethod = legacy.install;
  const pending = legacy.install();
  await setImmediate();
  assert.deepEqual([...f.active], ['current']);
  const newStyle = f.style('new');
  registerRuntimeEntry(f.release('new', 'v0.3.9'));
  assert.equal(registerCalls, 1);
  assert.deepEqual([...f.styles], [oldStyle]);
  finishImport();
  await pending;
  assert.equal(imports, 1);
  assert.equal(legacy.install, installMethod);
  assert.equal(f.controllers.get('new'), legacy);
  assert.deepEqual([...f.active], ['new']);
  assert.deepEqual([...f.styles], [newStyle]);
  assert.equal(f.host.CHAR_INFO_VIEWER_RUNTIME, proxy);
  assert.equal(legacy.state.currentVersion, 'v0.3.9');
  assert.equal(legacy.state.installError, '');
  assert.equal(legacy.getCache().lastWorkingVersion, 'v0.3.9');
  assert.equal(JSON.parse(f.values.get('destiny:loaded:角色管理库')).version, '0.3.9');
  assert.equal(scope.__CHARINFO_MANUAL_INSTALL_V1__, undefined);
  f.styles.add(oldStyle);
  proxy.start();
  assert.deepEqual([...f.styles], [newStyle]);
  scope.__CHARINFO_BOOTSTRAP_V1__.stop();
  assert.deepEqual([...f.active], []);
  assert.equal(wrapped.version, 'v0.3.8');
});

test('手动更新启动失败恢复旧界面，重试复用已缓存工厂且成功后才记录版本', async t => {
  const f = fixture(t, {});
  const scope = f.scope();
  const oldStyle = f.style('current');
  let failStart = true;
  let imports = 0;
  let candidateStyle;
  registerRuntimeEntry(f.release('current', 'v0.3.8'), async () => {
    imports++;
    candidateStyle = f.style('candidate');
    registerRuntimeEntry(f.release('candidate', 'v0.3.9', () => failStart));
  });
  await scope.__CHARINFO_BOOTSTRAP_V1__.ready;
  const updates = f.controllers.get('current');
  await updates.install();
  assert.equal(imports, 1);
  assert.deepEqual([...f.active], ['current']);
  assert.deepEqual([...f.styles], [oldStyle]);
  assert.equal(updates.state.currentVersion, 'v0.3.8');
  assert.equal(updates.getCache().lastWorkingVersion, 'v0.3.8');
  assert.match(updates.state.installError, /mount failed/);
  assert.match(f.notices.at(-1), /更新失败，已恢复原版本/);
  assert.equal(JSON.parse(f.values.get('destiny:loaded:角色管理库')).version, '0.3.8');
  failStart = false;
  await updates.install();
  assert.equal(imports, 1);
  assert.deepEqual([...f.active], ['candidate']);
  assert.deepEqual([...f.styles], [candidateStyle]);
  assert.equal(updates.state.currentVersion, 'v0.3.9');
  assert.equal(updates.getCache().lastWorkingVersion, 'v0.3.9');
  assert.equal(updates.state.installError, '');
});

test('全部 CDN 手动下载失败时当前界面继续运行', async t => {
  const f = fixture(t, {});
  const scope = f.scope();
  let imports = 0;
  registerRuntimeEntry(f.release('current', 'v0.3.8'), async () => {
    imports++;
    throw Error('offline');
  });
  await scope.__CHARINFO_BOOTSTRAP_V1__.ready;
  const updates = f.controllers.get('current');
  await updates.install();
  assert.equal(imports, 4);
  assert.deepEqual([...f.active], ['current']);
  assert.deepEqual(f.calls, ['start:current']);
  assert.match(updates.state.installError, /全部 CDN/);
  assert.equal(updates.getCache().lastWorkingVersion, 'v0.3.8');
  assert.equal(scope.__CHARINFO_MANUAL_INSTALL_V1__, undefined);
});

test('手动下载过程中卸载后迟到模块无法注册或再次启动', async t => {
  const f = fixture(t, {});
  const scope = f.scope();
  let rejectImport;
  registerRuntimeEntry(f.release('current', 'v0.3.8'), () => new Promise((_resolve, reject) => {
    rejectImport = reject;
  }));
  await scope.__CHARINFO_BOOTSTRAP_V1__.ready;
  const updates = f.controllers.get('current');
  const pending = updates.install();
  await setImmediate();
  scope.__CHARINFO_BOOTSTRAP_V1__.stop();
  f.style('late');
  assert.throws(() => registerRuntimeEntry(f.release('late', 'v0.3.9')), /版本不匹配/);
  assert.deepEqual([...f.styles], []);
  rejectImport(Error('offline'));
  await pending;
  assert.deepEqual([...f.active], []);
  assert.equal(scope.__CHARINFO_MANUAL_INSTALL_V1__, undefined);
  assert.throws(() => registerRuntimeEntry(f.release('later', 'v0.3.9')), /版本不匹配/);
  assert.deepEqual([...f.active], []);
  assert.equal(updates.getCache().lastWorkingVersion, 'v0.3.8');
});

test('手动下载超时后清理迟到模块样式，保留当前样式并在导入结束后释放清理器', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture(t, {});
  const scope = f.scope();
  const currentStyle = f.style('current');
  const rejects = [];
  registerRuntimeEntry(f.release('current', 'v0.3.8'), () => new Promise((_resolve, reject) => {
    rejects.push(reject);
  }));
  await scope.__CHARINFO_BOOTSTRAP_V1__.ready;
  const updates = f.controllers.get('current');
  const pending = updates.install();
  await setImmediate();
  for (let index = 0; index < 4; index++) {
    t.mock.timers.tick(12000);
    await setImmediate();
  }
  await pending;
  assert.equal(scope.__CHARINFO_MANUAL_INSTALL_V1__, undefined);
  assert.equal(scope.__CHARINFO_REJECTED_RELEASE_CLEANUPS_V1__.size, 4);
  f.style('late');
  assert.throws(() => registerRuntimeEntry(f.release('late', 'v0.3.9')), /版本不匹配/);
  assert.deepEqual([...f.styles], [currentStyle]);
  assert.deepEqual([...f.active], ['current']);
  assert.equal(updates.getCache().lastWorkingVersion, 'v0.3.8');
  for (const reject of rejects) reject(Error('late module rejected'));
  await setImmediate();
  assert.equal(scope.__CHARINFO_REJECTED_RELEASE_CLEANUPS_V1__, undefined);
});
