import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { parse, compileScript } = createRequire(require.resolve('vue'))('@vue/compiler-sfc');
const { createRenderer, h, nextTick, reactive } = require('vue');
const ts = require('typescript');
const filename = fileURLToPath(new URL('../../src/char_info_viewer_runtime/UpdateSettings.vue', import.meta.url));
const { descriptor } = parse(readFileSync(filename, 'utf8'), { filename });
const compiled = ts.transpileModule(compileScript(descriptor, { id: 'update-test', inlineTemplate: true }).content, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const componentModule = new Module(filename);
componentModule.filename = filename;
componentModule.paths = Module._nodeModulePaths(filename.slice(0, filename.lastIndexOf('/')));
componentModule._compile(compiled, filename);

const node = tag => ({ tag, children: [], parent: null, text: '' });
const renderer = createRenderer({
  createElement: node,
  createText: text => ({ text }),
  createComment: () => ({ text: '' }),
  setText: (item, text) => { item.text = text; },
  setElementText: (item, text) => { item.text = text; item.children = []; },
  insert(item, parent, anchor) {
    if (item.parent) item.parent.children.splice(item.parent.children.indexOf(item), 1);
    item.parent = parent;
    const index = anchor ? parent.children.indexOf(anchor) : -1;
    if (index < 0) parent.children.push(item);
    else parent.children.splice(index, 0, item);
  },
  remove(item) {
    if (item.parent) item.parent.children.splice(item.parent.children.indexOf(item), 1);
  },
  parentNode: item => item.parent,
  nextSibling: item => item.parent?.children[item.parent.children.indexOf(item) + 1] ?? null,
  patchProp: (item, key, _old, value) => { item[key] = value; },
  setScopeId() {},
  insertStaticContent() { throw Error('unexpected static content'); },
});
const find = (root, predicate) => predicate(root) ? root : root.children?.map(child => find(child, predicate)).find(Boolean);
const textOf = item => (item.text ?? '') + (item.children ?? []).map(textOf).join('');

function mount(t, overrides = {}) {
  const events = [];
  const props = reactive({
    autoUpdateEnabled: false,
    state: {
      currentVersion: 'v0.3.9', latestVersion: 'v0.3.10', lastCheckedAt: 1000,
      checking: false, installing: false, error: '', installError: '', ...overrides,
    },
  });
  const root = node('root');
  const app = renderer.createApp({
    render: () => h(componentModule.exports.default, {
      ...props,
      onInstall: () => events.push('install'),
      onCheck: () => events.push('check'),
      'onUpdate:autoUpdateEnabled': value => { props.autoUpdateEnabled = value; events.push(['auto', value]); },
    }),
  });
  app.mount(root);
  t.after(() => app.unmount());
  return { root, props, events };
}

test('发现新版先询问，点击更新和主动开启自动更新是两个独立操作', async t => {
  const view = mount(t);
  assert.match(textOf(view.root), /是否现在更新/u);
  assert.deepEqual(view.events, []);
  const button = find(view.root, item => item.tag === 'button' && textOf(item).includes('更新至'));
  assert.equal(textOf(button).trim(), '更新至 v0.3.10');
  button.onClick();
  assert.deepEqual(view.events, ['install']);
  const toggle = find(view.root, item => item.role === 'switch');
  assert.equal(toggle.checked, false);
  toggle.onChange({ target: { checked: true } });
  await nextTick();
  assert.deepEqual(view.events, ['install', ['auto', true]]);
  assert.match(textOf(view.root), /下次启动时自动更新/u);
});

test('安装时阻止重复操作，失败后显示可访问错误并保留更新按钮', async t => {
  const view = mount(t, { installing: true });
  const button = find(view.root, item => item.tag === 'button' && textOf(item).includes('正在更新'));
  assert.equal(button.disabled, true);
  assert.equal(button['aria-busy'], true);
  assert.equal(find(view.root, item => item.role === 'switch').disabled, true);
  view.props.state.installing = false;
  view.props.state.installError = '下载失败，请重试。';
  await nextTick();
  const status = find(view.root, item => item.role === 'status');
  assert.match(textOf(status), /下载失败/u);
  assert.equal(status['aria-live'], 'polite');
  assert.equal(find(view.root, item => item.tag === 'button' && textOf(item).includes('更新至')).disabled, false);
});

test('开发版、当前最新版及尚未检查时没有安装按钮，仍可检查更新', t => {
  for (const state of [{ currentVersion: null }, { latestVersion: 'v0.3.9' }, { latestVersion: null, lastCheckedAt: null }]) {
    const view = mount(t, state);
    assert.equal(find(view.root, item => item.tag === 'button' && textOf(item).includes('更新至')), undefined);
    find(view.root, item => item.tag === 'button' && textOf(item).includes('检查更新')).onClick();
    assert.deepEqual(view.events, ['check']);
  }
});
