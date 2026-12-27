import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const hostedEditor = readFileSync(new URL('../../src/char_info_profile_editor/HostedEditor.vue', import.meta.url), 'utf8');
const editorStyles = readFileSync(new URL('../../src/char_info_profile_editor/editor.scss', import.meta.url), 'utf8');
const fullEditor = readFileSync(new URL('../../src/char_info_profile_editor/FullEditor.vue', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../../src/char_info_profile_editor/App.vue', import.meta.url), 'utf8');

test('角色档案编辑器 常驻保存栏 用一个主 Save 完成持久化、即时同步与刷新', () => {
  assert.match(fullEditor, /<PortraitStudio[\s\S]*<template #footer>[\s\S]*class="save-bar"[\s\S]*@click="saveToEntry"/u);
  assert.equal(fullEditor.match(/@click="saveToEntry"/gu)?.length, 1);
  assert.match(fullEditor, /保存并立即生效/u);
  assert.match(fullEditor, /:title="port \? '保存角色档案并应用到当前聊天' : saveTargetLabel"/u);
  assert.match(fullEditor, /档案保存在此浏览器/u);
  assert.match(fullEditor, /doc[.]handle [?] '原文件 · ' : '副本 · '/u);
  assert.doesNotMatch(fullEditor, />即时写入变量及状态栏</u);
  assert.match(fullEditor, /async function saveToEntry\(\)[\s\S]*?if \(port\)[\s\S]*?port\.postMessage\(\{ type: 'save',[\s\S]*?localStorage\.setItem\(key, text\)/u);
  assert.match(hostedEditor, /const profile = readProfile\(data\.profile\)[\s\S]*await props\.save\(profile\)/u);
  assert.match(appSource, /:save="saveHosted"[\s\S]*?await saveProfile\(false, value\)[\s\S]*?saveAutomaticEntry\(normalizedProfile\)/u);
  assert.match(appSource, /const applied = await applyCurrentProfileToCurrentChat\(normalizedProfile, checkChat\)/u);
  assert.match(appSource, /await props\.onForceRefresh\?\.\(\)/u);
  assert.match(appSource, /世界书中的保存内容不会丢失/u);
  assert.match(fullEditor, /if \(saving\.value \|\| session\?\.blocked\) return/u);
  assert.match(fullEditor, /if \(validationErrors\.value\.length\)[\s\S]*await confirmUpload\(name\)[\s\S]*await step\.saveUploads\(\)/u);
});

test('Save bar remains renderable on desktop and responsive layouts', () => {
  const saveBarRules = [...editorStyles.matchAll(/\.save-bar\s*\{([\s\S]*?)\}/gu)].map(match => match[1]);
  assert.ok(saveBarRules.length >= 2, '应存在基础和响应式 save-bar 规则');
  for (const rule of saveBarRules) assert.doesNotMatch(rule, /display\s*:\s*none/u);
  assert.match(editorStyles, /\.section-title-row,\s*\.output-heading,\s*\.save-bar\s*\{[\s\S]*display:\s*flex/u);
});
