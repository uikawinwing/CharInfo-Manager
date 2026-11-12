import assert from 'node:assert/strict';
import test from 'node:test';

import { extractEmbeddedAssets } from '../../scripts/dx-lab-assets.mts';

test('extracts CSS after an inline script containing HTML tag strings', () => {
  const script = 'console.warn("Tags with side effect (<script> and <style>) are ignored");';
  const styles = '.dx-lab { display: grid; }';
  const html = `<html><head><script>${script}</script><style>${styles}</style></head></html>`;

  assert.deepEqual(extractEmbeddedAssets(html), { embeddedScript: script, embeddedStyles: styles });
});

test('ignores tag-like text in comments and attributes and preserves multiple style blocks', () => {
  const html = `<!doctype html><html><head>
    <!-- <script>fake()</script><style>.fake {}</style> -->
    <meta name="example" content="<style>.fake {}</style>">
    <style>.first { color: red; }</style>
    <script>const value = '<style>fake';</script>
    <style>.second::after { content: '<script>'; }</style>
  </head></html>`;

  assert.deepEqual(extractEmbeddedAssets(html), {
    embeddedScript: "const value = '<style>fake';",
    embeddedStyles: ".first { color: red; }\n.second::after { content: '<script>'; }",
  });
});

test('leaves an external-script output available for the existing separate bundle path', () => {
  assert.deepEqual(extractEmbeddedAssets('<script src="dx-lab.js"></script>'), {
    embeddedScript: '',
    embeddedStyles: '',
  });
});
