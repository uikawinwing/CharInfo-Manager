import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSpeech } from '../../src/char_info_viewer/runtime/speechMessage.ts';
import { speechAssets } from '../../src/char_info_viewer_runtime/speechAssets.ts';
import { defaultRuntimeSettings } from '../../src/char_info_viewer_runtime/runtimeSettings.ts';

const say = '<say name="莉雅" mood="开心">「你好」</say>';
const thought = `<thought mood='恐惧' name='莉雅'>为什么\n偏偏是他……</thought>`;

test('对白和独立心声只按标签识别，忽略思维、代码、角色资料和未闭合片段', () => {
  const source = `<think>${thought}</think>${say}<gametxt><char_info>${say}</char_info>\n\`\`\`xml\n${say}\n\`\`\`\n${say}\n${thought}旁白${thought}<say name="乙">未完成</gametxt>${say}`;
  assert.deepEqual(
    parseSpeech(source).map(b => [b.kind, b.name, b.mood, b.adjacent]),
    [
      ['say', '莉雅', '开心', false],
      ['thought', '莉雅', '恐惧', true],
      ['thought', '莉雅', '恐惧', false],
    ],
  );
  for (const invalid of [
    '{莉雅}(开心)“你好”',
    '<say>hi</say>',
    '<say name="甲" name="乙">hi</say>',
    `<say name="甲">${thought}</say>`,
    '<thought name="甲">未完</say>后文</thought>',
    `<thinking>${say}</thinking>`,
  ])
    assert.deepEqual(parseSpeech(invalid), []);
});

test('别名匹配人物，分别按对白与心声情绪取图，忽略视频，保留状态栏头像作为后备', async () => {
  const profile = {
    aliases: ['莉雅'],
    thought_theme: 'sea',
    gallery: [
      { title: '表情：开心.webp', sources: ['https://a/1.webp'] },
      { title: '恐惧', sources: ['https://a/2.mp4', 'https://a/2.png'] },
    ],
  };
  const chat = {
    char_info: { profiles: { 全名: profile } },
    status: { externalAvatars: { partners: { 全名: { url: 'https://a/avatar.jpg' } } } },
  };
  for (const [i, b] of parseSpeech(say + thought).entries()) {
    const assets = speechAssets(b, chat, defaultRuntimeSettings());
    assert.equal(assets.theme, 'sea');
    assert.deepEqual(await assets.sources(), [i ? 'https://a/2.png' : 'https://a/1.webp', 'https://a/avatar.jpg']);
  }
});

test('对白潜台词允许原生 ruby 和粗体，不接受残缺标签或任意 HTML', () => {
  const line =
    '<say name="莉雅">“<ruby><b>没事</b><rt><b>别走</b></rt></ruby>，<ruby>再见<rt>等我</rt></ruby>。”</say>';
  assert.deepEqual(parseSpeech(line)[0].annotations, ['别走', '等我']);
  const bilingual = line.replace('“', '“<!-- ja: <ruby>平気<rt>行かないで</rt></ruby> -->');
  assert.deepEqual(parseSpeech(bilingual)[0].annotations, ['别走', '等我']);
  for (const malformed of [
    line.replace('</rt>', ''),
    line.replace('别走', '<img src="x">'),
    line.replace('<ruby>', '<ruby onclick="oops">'),
  ])
    assert.deepEqual(parseSpeech(malformed), []);
});
