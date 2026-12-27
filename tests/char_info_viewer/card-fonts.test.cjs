const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { assetSources } = require('../../src/char_info_viewer/components/assetSources.ts');
const source = readFileSync(require.resolve('../../src/char_info_viewer/components/cardFonts.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } });
const api = {};
new Function('exports', 'require', outputText)(api, name => name === './assetSources'
  ? { assetSources } : { __esModule: true, default: `https://testingcf.jsdelivr.net/gh/fixture/${name}` });

function host() {
  const fonts = new Set();
  const links = new Set();
  class Face {
    constructor(name, src) { this.name = name; this.src = src; }
  }
  return { fonts, links, defaultView: { FontFace: Face }, head: { append: link => links.add(link) },
    createElement: () => ({ remove() { links.delete(this); } }) };
}

test('同一文档按主题共享字体，换卡和卸载不泄漏或提前移除其他卡的字体', () => {
  const chat = host();
  const editor = host();
  const keep = api.useCardFonts(chat, 'normal');
  const preview = api.useCardFonts(editor, 'normal');
  for (let i = 0; i < 50; i++) {
    const releases = Array.from({ length: 12 }, () => api.useCardFonts(chat, 'venus'));
    const other = api.useCardFonts(chat, 'seren');
    assert.equal(chat.fonts.size, 5);
    assert.equal(editor.fonts.size, 2);
    for (const release of releases.slice(1)) release();
    assert.equal(chat.fonts.size, 5);
    releases[0]();
    other();
    assert.equal(chat.fonts.size, 2);
  }
  for (const face of chat.fonts) assert.match(face.src, /testingcf\.jsdelivr.*cdn\.jsdelivr.*fastly\.jsdelivr/);
  keep();
  assert.equal(chat.fonts.size, 0);
  assert.equal(editor.fonts.size, 2);
  preview();
  assert.equal(editor.fonts.size, 0);
});

test('台词样式按文档去重并清理，离线资源不生成 CDN 请求', () => {
  const chat = host();
  const a = api.useCardFonts(chat, 'quote');
  const b = api.useCardFonts(chat, 'quote');
  assert.equal(chat.links.size, 1);
  a();
  assert.equal(chat.links.size, 1);
  b();
  assert.equal(chat.links.size, 0);
  assert.deepEqual(assetSources('data:font/woff2;base64,AA'), ['data:font/woff2;base64,AA']);
});
