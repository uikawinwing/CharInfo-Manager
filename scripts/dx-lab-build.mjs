/**
 * Portable Offline DX Lab 构建。
 *
 * 产物：dist/char_info_dx_lab/charinfo-dx-lab.html
 * 一个真正单文件 artifact —— HTML / CSS / JS / Vue runtime / fixture 全部内联，
 * 双击 file:// 即可启动，不依赖 localhost、node_modules、CDN 或 SillyTavern。
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { pullRules } from './folio-rules.mjs';
import { extractEmbeddedAssets } from './dx-lab-assets.mts';
import {
  EDITABLE_ZONE_NAMES,
  LAB_FORMAT,
  LAB_VERSION,
  RECOMMENDED_HOOKS,
  computeCoreHash,
  escapeScriptContent,
} from './dx-lab-format.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const toolchainRoot = path.resolve(projectRoot, '../../Toolchain');
const webpackCli = path.join(toolchainRoot, 'node_modules', 'webpack-cli', 'bin', 'cli.js');
const configFile = path.join(projectRoot, 'scripts', 'dx-lab.webpack.config.mjs');
const workDir = path.join(projectRoot, 'dist', 'char_info_dx_lab');
const outputHtml = path.join(workDir, 'charinfo-dx-lab.html');

if (!fs.existsSync(webpackCli)) {
  console.error(`[dx-lab] shared Toolchain dependencies are missing: ${webpackCli}`);
  process.exit(1);
}

await pullRules();
fs.mkdirSync(workDir, { recursive: true });
// 清理本构建的临时 JS，不删除其他构建器在同一目录下的产物。
const bundleFile = path.join(workDir, 'dx-lab.js');
fs.rmSync(bundleFile, { force: true });

// 1. 打包
const args = [webpackCli, '--config', configFile, '--mode', 'production', '--stats', 'errors-warnings'];
console.info('[dx-lab] bundling...');
execFileSync(process.execPath, args, {
  cwd: toolchainRoot,
  stdio: 'inherit',
  env: {
    ...process.env,
    TAVERN_PROJECT_ROOT: projectRoot,
    NODE_PATH: [path.join(toolchainRoot, 'node_modules'), process.env.NODE_PATH]
      .filter(Boolean)
      .join(path.delimiter),
  },
});

// 新版 Toolchain 可能把 JS/CSS 直接内联在 index.html；旧版保留 dx-lab.js。
const webpackHtmlFile = path.join(workDir, 'index.html');
const webpackHtml = fs.existsSync(webpackHtmlFile) ? fs.readFileSync(webpackHtmlFile, 'utf8') : '';
const { embeddedScript, embeddedStyles } = extractEmbeddedAssets(webpackHtml);
if (!embeddedScript && !fs.existsSync(bundleFile)) {
  console.error('[dx-lab] webpack emitted neither an inline script nor dx-lab.js');
  process.exit(1);
}
const bundle = embeddedScript || fs.readFileSync(bundleFile, 'utf8');

// 2. 提取 platform token catalog（从当前源码自动生成，不维护第二份清单）
const tokenCatalog = readTokenCatalog();
const tokenCount = Object.keys(tokenCatalog).length;

// 3. manifest
function gitOutput(command) {
  try {
    return execFileSync('git', command, { cwd: projectRoot, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}
const sourceRevision = gitOutput(['rev-parse', 'HEAD']);
const dirty = gitOutput(['status', '--porcelain']).length > 0;

const manifest = {
  format: LAB_FORMAT,
  version: LAB_VERSION,
  sourceRevision,
  dirty,
  renderer: 'IllustratedV2Sheet',
  platform: 'Illustrated Platform',
  baseThemes: ['default', 'astra-01', 'astra-01-auto', 'folio-01', 'iris', 'anastasia', 'venus', 'seren', 'lumi'],
  editableZones: EDITABLE_ZONE_NAMES,
  recommendedHooks: RECOMMENDED_HOOKS,
  coreHash: '',
};

// 4. 组装 HTML
const instructions = getLlmInstructions();
const html = buildHtml({ bundle, embeddedStyles, manifest, tokenCatalog, instructions });

// coreHash 需要在 manifest 写入后、对最终 HTML 计算：先写占位再回填。
const withPlaceholder = html;
const finalHtml = withPlaceholder.replace(
  /("coreHash"\s*:\s*)"[^"]*"/,
  (_m, p1) => `${p1}"${computeCoreHash(withPlaceholder)}"`,
);
fs.writeFileSync(outputHtml, finalHtml, 'utf8');
fs.rmSync(bundleFile, { force: true });

const sizeKb = (fs.statSync(outputHtml).size / 1024).toFixed(1);
console.info(`[dx-lab] exported: ${outputHtml}`);
console.info(`[dx-lab] html size: ${sizeKb} KiB (js bundle was ${(bundle.length / 1024).toFixed(1)} KiB)`);
console.info(`[dx-lab] token catalog: ${tokenCount} tokens`);
console.info(`[dx-lab] sourceRevision: ${sourceRevision.slice(0, 8)} dirty=${dirty}`);

function readTokenCatalog() {
  const sheetPath = path.join(
    projectRoot,
    'src/char_info_viewer/components/illustrated/default/IllustratedDefaultSheet.vue',
  );
  const source = fs.readFileSync(sheetPath, 'utf8');
  const catalog = {};
  // 只取 token 定义块（`.illustrated-wrapper` 内的 `--name: value;`）。
  const block = source.match(/\.illustrated-wrapper\s*\{([\s\S]*?)\n\}/);
  const scope = block ? block[1] : source;
  for (const m of scope.matchAll(/(--illustrated-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    catalog[m[1]] = m[2].replace(/\s+/g, ' ').trim();
  }
  return catalog;
}

function getLlmInstructions() {
  return `CharInfo DX Lab — offline design preview

This file runs the Vue character card used in SillyTavern with Tavern Helper and sample data.
Open it in a browser. The toolbar switches themes, characters and preview sizes.
SillyTavern simulates a chat message, including a preview-only save menu. 單卡 isolates the card.
The available message width determines the layout. Astra-01 is a general illustrated template.
Use DevTools to inspect the live card inside .dx-lab-user-design.

The layout, artwork, motion and interactions are open to redesign. You can use HTML,
CSS, SVG and inline JavaScript. Embed new assets so the file still works offline.

Search for DX-LAB:EDITABLE to find CSS, an HTML/SVG overlay and optional JSON notes.
The overlay is recreated when switching previews and ignores pointer events by default.
The project can extract these marked sections automatically. Changes elsewhere, such
as a script for a new interaction, are reviewed separately.`;
}

function buildHtml({ bundle, embeddedStyles, manifest, tokenCatalog, instructions }) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>CharInfo DX Lab</title>

<!-- DX-LAB:MANIFEST:BEGIN -->
<script type="application/json" id="dx-lab-manifest">
${escapeScriptContent(JSON.stringify(manifest, null, 2))}
</script>
<!-- DX-LAB:MANIFEST:END -->

<!-- DX-LAB:INSTRUCTIONS:BEGIN -->
<script type="text/plain" id="dx-lab-llm-instructions">
${escapeScriptContent(instructions)}
</script>
<!-- DX-LAB:INSTRUCTIONS:END -->

<!-- DX-LAB:TOKEN-CATALOG:BEGIN -->
<script type="application/json" id="dx-lab-token-catalog">
${escapeScriptContent(JSON.stringify(tokenCatalog, null, 2))}
</script>
<!-- DX-LAB:TOKEN-CATALOG:END -->

<style id="dx-lab-core-style">
${escapeScriptContent(embeddedStyles)}
</style>

<!-- DX-LAB:EDITABLE:THEME:BEGIN -->
<style id="dx-lab-editable-theme">
/* Theme CSS. See dx-lab-token-catalog for available defaults. */
</style>
<!-- DX-LAB:EDITABLE:THEME:END -->

<!-- DX-LAB:EDITABLE:DECORATION-CSS:BEGIN -->
<style id="dx-lab-editable-decoration-css">
/* Additional CSS and animations. */
</style>
<!-- DX-LAB:EDITABLE:DECORATION-CSS:END -->

<!-- DX-LAB:EDITABLE:NOTES:BEGIN -->
<script type="application/json" id="dx-lab-design-notes">
{
  "title": "",
  "intent": "",
  "notes": []
}
</script>
<!-- DX-LAB:EDITABLE:NOTES:END -->
</head>
<body>
<div id="dx-lab-root"></div>

<!-- DX-LAB:EDITABLE:DECORATION-DOM:BEGIN -->
<template id="dx-lab-editable-decoration-dom">
  <!-- HTML/SVG overlay inside .illustrated-v2-surface. -->
</template>
<!-- DX-LAB:EDITABLE:DECORATION-DOM:END -->

<!-- DX LAB CORE — GENERATED -->
<script type="module">${escapeScriptContent(bundle)}</script>
<!-- DX LAB CORE END -->
</body>
</html>
`;
}
