import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildManagedEjsBlock,
  buildStatusGalleryImages,
  countUnsupportedStatusGalleryItems,
  createEmptyProfile,
  extractManagedEjsBlock,
  inspectManagedBlock,
  MANAGED_BLOCK_END,
  MANAGED_BLOCK_START,
  normalizeProfile,
  upsertManagedEjsBlock,
  validateProfile,
} from '../../src/char_info_shared/characterProfile.ts';

const profile = {
  ...createEmptyProfile('傲雪'),
  avatarUrl: 'https://files.catbox.moe/avatar.webp',
  raceColor: '#A9DBC3',
  tierColor: '#B7D9E8',
  entranceQuote: '霜雪会记住每一道剑痕。',
  gallery: [
    {
      title: '霜原剑影',
      sources: ['https://files.catbox.moe/main.webp', 'https://i.ibb.co/main-mirror.webp'],
    },
    { title: '雪林巡行', sources: ['https://files.catbox.moe/alternate.avif'] },
  ],
};

test('构图跟随图片地址，世界书、聊天变量和角色卡预览可往返并重置，状态栏仍使用原图', async () => {
  const { buildProfileEditorViewerVisualOverride } = await import('../../src/char_info_profile_editor/viewerPreview.ts');
  const [first, second] = profile.gallery;
  const remote = 'https://img.example/remote.webp?v=23';
  const portraitFraming = {
    [first.sources[0]]: { base: { x: 0, y: 100, zoom: 1.25, fit: true }, mobile: { x: 55, y: 10, zoom: 3 } },
    [second.sources[0]]: { mobile: { x: 30, y: 45, zoom: 1 } },
    [remote]: { base: { x: 70, y: 20, zoom: 1.8 } },
  };
  const data = { ...profile, gallery: [second, first], remoteGalleryUrl: 'https://img.example/gallery.json', portraitFraming };
  const block = buildManagedEjsBlock(data);
  const read = extractManagedEjsBlock(block).profile;
  assert.deepEqual(read, data);
  assert.deepEqual(buildProfileEditorViewerVisualOverride(read).config.portrait_framing, portraitFraming);
  let chat = { thirdParty: 'keep' };
  const run = code => {
    const body = code.slice(code.indexOf('<%_') + 3, code.indexOf('_%>'));
    new Function('getLocalVar', 'setLocalVar', body)(() => chat, (path, value) => {
      if (path.startsWith('char_info.profiles')) chat = value;
      if (path.startsWith('status.externalGalleries')) assert.deepEqual(value, buildStatusGalleryImages(data.gallery));
    });
  };
  run(block);
  assert.deepEqual(chat.portrait_framing, portraitFraming);
  const reset = upsertManagedEjsBlock(block, { ...read, portraitFraming: {} });
  run(reset);
  assert.equal(Object.hasOwn(chat, 'portrait_framing'), false);
  assert.equal(chat.thirdParty, 'keep');
  assert.equal(Object.hasOwn(extractManagedEjsBlock(reset).profile, 'portraitFraming'), false);
  assert.throws(() => buildManagedEjsBlock({ ...profile, customVariables: { portrait_framing: 1 } }), /保留字段/);
  assert.deepEqual(normalizeProfile({ ...data, remoteGalleryUrl: '', gallery: [first] }).portraitFraming, {
    [first.sources[0]]: portraitFraming[first.sources[0]],
  });
});

test('构图只采用有效画幅和媒体地址，异常手机设置不影响通用构图', async () => {
  const { readPortraitFraming } = await import('../../src/char_info_shared/portraitFraming.ts');
  const url = profile.gallery[0].sources[0];
  const base = { x: 50, y: 20, zoom: 1 };
  assert.deepEqual(readPortraitFraming({
    [url]: { base, mobile: { ...base, zoom: 3.01 } },
    'https://img.example/a.png': { base: { ...base, y: -1 }, mobile: { ...base, zoom: 0.99 } },
    'https://img.example/b.png': { base: { ...base, x: NaN }, mobile: { ...base, x: '70' } },
    'https://img.example/a.webp?%>': { base },
    'javascript:invalid': { base },
  }), { [url]: { base } });
  assert.equal(readPortraitFraming({ [url]: null }), undefined);
});

test('待上传文件只允许编辑阶段暂缓缺图检查，正式生成仍拒绝缺图档案', () => {
  const draft = createEmptyProfile('傲雪');
  assert.ok(validateProfile(draft).length > 0);
  assert.deepEqual(validateProfile(draft, { pendingRemoteUpload: true }), []);
  assert.throws(() => buildManagedEjsBlock(draft));
  assert.ok(validateProfile({ ...draft, avatarUrl: 'http://example.com/a.png' }, { pendingRemoteUpload: true }).length > 0);
  const uploaded = { ...draft, remoteGalleryUrl: 'https://imgbed.uika.cc.cd/api/public/album-gallery/12345678-1234-4234-8234-123456789abc' };
  assert.deepEqual(validateProfile(uploaded), []);
  assert.ok(buildManagedEjsBlock(uploaded).includes('gallery_pack_url'));
});

test('metadata v2 会规范化可选字段、移除空故事栏目并保持作者顺序', () => {
  const normalized = normalizeProfile({
    ...profile,
    metadata: {
      author: '  测试作者  ',
      version: ' v0.0.3 ',
      author_note: '  这是作者写给读者的角色介绍。  ',
      sex: ' 女 ',
      race: ' 人类 ',
      story_sections: [
        { title: ' 第一章 ', content: ' 第一段正文 ' },
        { title: ' ', content: '会被移除' },
        { title: '第二章', content: '第二段正文' },
      ],
    },
  });

  assert.deepEqual(normalized.metadata, {
    author: '测试作者',
    version: 'v0.0.3',
    author_note: '这是作者写给读者的角色介绍。',
    sex: '女',
    race: '人类',
    story_sections: [
      { title: '第一章', content: '第一段正文' },
      { title: '第二章', content: '第二段正文' },
    ],
  });
});

test('别名经过清理后能往返世界书，旧档案仍省略该字段', () => {
  const code = buildManagedEjsBlock({ ...profile, aliases: [' 小雪 ', '小雪', '', profile.characterName] });
  assert.deepEqual(extractManagedEjsBlock(code).profile.aliases, ['小雪']);
  assert.match(code, /aliases: profile.aliases/u);
  assert.ok(!Object.hasOwn(extractManagedEjsBlock(buildManagedEjsBlock(profile)).profile, 'aliases'));
  assert.throws(() => buildManagedEjsBlock({ ...profile, aliases: ['bad%>'] }));
  assert.match(inspectManagedBlock(code.replace('"小雪"', '42')).reason, /别名必须是文字列表/u);
});

test('空 metadata 不写入，metadata 文本中的 EJS 分隔符会被拒绝', () => {
  const normalized = normalizeProfile({
    ...profile,
    metadata: {
      author: ' ',
      sex: '',
      race: '   ',
      story_sections: [{ title: '', content: '' }],
    },
  });
  assert.equal(normalized.metadata, undefined);

  assert.match(
    validateProfile({
      ...profile,
      metadata: {
        author: '危险 <% 作者',
        story_sections: [{ title: '章节', content: '危险 %> 内容' }],
      },
    }).join('\n'),
    /EJS 模板分隔符/,
  );
});

test('metadata 会经过 managed EJS round-trip 并写入 runtime profile v3', () => {
  const metadataProfile = {
    ...profile,
    metadata: {
      author: '北境工坊',
      version: 'v0.0.3',
      author_note: '这是发布给读者看的角色说明。',
      sex: '女',
      race: '霜裔',
      story_sections: [
        { title: '雪夜', content: '她在雪夜第一次拔剑。' },
        { title: '归途', content: '黎明之后，她选择回到北境。' },
      ],
    },
  };
  const block = buildManagedEjsBlock(metadataProfile);
  const inspection = inspectManagedBlock(block);

  assert.equal(inspection.state, 'valid');
  assert.deepEqual(inspection.profile, metadataProfile);
  assert.match(block, /schema_version: 3/);
  assert.match(block, /metadata: profile\.metadata/);
  assert.equal(block.indexOf('雪夜') < block.indexOf('归途'), true);
});

test('远程图库 URL 允许不配置本地立绘，并经过 managed EJS round-trip', () => {
  const remoteUrl = 'https://img.example.test/api/public/gallery/uika/elfa1';
  const remoteOnlyProfile = {
    ...createEmptyProfile('远程角色'),
    remoteGalleryUrl: remoteUrl,
  };

  assert.deepEqual(validateProfile(remoteOnlyProfile), []);
  const block = buildManagedEjsBlock(remoteOnlyProfile);
  assert.match(block, /gallery_pack_url: profile\.remoteGalleryUrl/);
  assert.doesNotMatch(block, /visual_remote_url|gallery_extension/);
  assert.ok(block.includes(remoteUrl));

  const inspection = inspectManagedBlock(block);
  assert.equal(inspection.state, 'valid');
  assert.equal(inspection.profile.remoteGalleryUrl, remoteUrl);
  assert.deepEqual(inspection.profile.gallery, [{ title: '主立绘', sources: [] }]);

  assert.match(
    validateProfile({ ...remoteOnlyProfile, remoteGalleryUrl: 'http://img.example.test/api/public/gallery/uika/elfa1' }).join('\n'),
    /HTTPS/,
  );
});

test('旧 v2 managed block 的 galleryPackUrl 仍会读成 remoteGalleryUrl', () => {
  const remoteUrl = 'https://img.example.test/api/public/gallery/uika/legacy';
  const currentBlock = buildManagedEjsBlock({
    ...createEmptyProfile('旧远程图库角色'),
    remoteGalleryUrl: remoteUrl,
  });
  const oldNamedBlock = currentBlock.replaceAll('remoteGalleryUrl', 'galleryPackUrl');

  const inspection = inspectManagedBlock(oldNamedBlock);
  assert.equal(inspection.state, 'valid');
  assert.equal(inspection.profile.remoteGalleryUrl, remoteUrl);
});

test('只提取经过验证的 CharInfo managed EJS，不执行条目其余内容', () => {
  const block = buildManagedEjsBlock(profile);
  const content = `条目前置正文\n${block}\n<%_ throw new Error('outside managed block'); _%>\n条目后置正文`;
  const extracted = extractManagedEjsBlock(content);

  assert.equal(extracted.code, block);
  assert.deepEqual(extracted.profile, profile);
  assert.throws(() => extractManagedEjsBlock('普通世界书正文'), /没有 CharInfo 受管理 EJS/);
});

test('v3 生成区块只保留一份可读 profile 配置', () => {
  const block = buildManagedEjsBlock(profile);
  assert.ok(block.startsWith(MANAGED_BLOCK_START));
  assert.ok(block.endsWith(MANAGED_BLOCK_END));
  assert.match(block, /<%_\n\{\n/);
  assert.match(block, /const profile = \{\n/);
  assert.match(block, /"characterName": "傲雪"/);
  assert.match(block, /"title": "霜原剑影"/);
  assert.match(block, /const npcName = profile\.characterName;/);
  assert.ok(block.includes('setLocalVar(`char_info.profiles[${JSON.stringify(npcName)}]`, {'));
  assert.match(block, /schema_version: 3/);
  assert.match(block, /profile\.coverUrl \? \{ cover_url: profile\.coverUrl \} : \{\}/);
  assert.match(block, /gallery: profile\.gallery\.map\(image =>/);
  assert.match(block, /image\.thumbnail \? \{ thumbnail: image\.thumbnail \} : \{\}/);
  assert.match(block, /image\.viewerVisible === false \? \{ viewer_visible: false \} : \{\}/);
  assert.match(block, /status\.externalAvatars\.partners/);
  assert.match(block, /status\.externalGalleries\.partners/);
  assert.doesNotMatch(block, /char-info-ejs-builder:data:v1:/);
  assert.doesNotMatch(block, /dryRun|merge:/);
  assert.equal(block.split(profile.characterName).length - 1, 1);
  assert.equal(block.split(profile.avatarUrl).length - 1, 1);
  assert.equal(block.split(profile.entranceQuote).length - 1, 1);
  profile.gallery.forEach(image => {
    assert.equal(block.split(image.title).length - 1, 1);
    image.sources.forEach(source => {
      assert.equal(block.split(source).length - 1, 1);
    });
  });
  const scriptBody = block.slice(block.indexOf('<%_') + 3, block.indexOf('_%>'));
  assert.doesNotThrow(() => new Function(scriptBody));

  const inspection = inspectManagedBlock(block);
  assert.equal(inspection.state, 'valid');
  assert.deepEqual(inspection.profile, profile);
});

test('首次保存生成的 managed EJS 同步状态栏头像与相簿，后续保存会一起更新', () => {
  const initial = buildManagedEjsBlock(profile);
  const firstAssignments = [];
  const firstBody = initial.slice(initial.indexOf('<%_') + 3, initial.indexOf('_%>'));
  new Function('getLocalVar', 'setLocalVar', firstBody)(() => undefined, (path, value) => firstAssignments.push([path, value]));

  assert.deepEqual(
    firstAssignments.find(([path]) => path === 'status.externalGalleries.partners["傲雪"].images')?.[1],
    [
      { title: '霜原剑影', url: 'https://files.catbox.moe/main.webp' },
      { title: '雪林巡行', url: 'https://files.catbox.moe/alternate.avif' },
    ],
  );
  assert.equal(
    firstAssignments.find(([path]) => path === 'status.externalAvatars.partners["傲雪"].url')?.[1],
    'https://files.catbox.moe/avatar.webp',
  );

  const updated = upsertManagedEjsBlock(initial, {
    ...profile,
    avatarUrl: 'https://files.catbox.moe/avatar-v2.webp',
    gallery: [{ title: '新相簿', sources: ['https://files.catbox.moe/new.webp'] }],
  });
  const updatedAssignments = [];
  const updatedBody = updated.slice(updated.indexOf('<%_') + 3, updated.indexOf('_%>'));
  new Function('getLocalVar', 'setLocalVar', updatedBody)(() => undefined, (path, value) => updatedAssignments.push([path, value]));

  assert.equal(
    updatedAssignments.find(([path]) => path === 'status.externalAvatars.partners["傲雪"].url')?.[1],
    'https://files.catbox.moe/avatar-v2.webp',
  );
  assert.deepEqual(
    updatedAssignments.find(([path]) => path === 'status.externalGalleries.partners["傲雪"].images')?.[1],
    [{ title: '新相簿', url: 'https://files.catbox.moe/new.webp' }],
  );
});

test('状态栏相簿单向投影支持 WebP、AVIF、GIF 与 APNG，视频可使用图片 fallback', () => {
  const gallery = [
    { title: '视频主立绘', sources: ['https://files.catbox.moe/main.webm'] },
    {
      title: '视频与图片 fallback',
      sources: ['https://files.catbox.moe/alt.mp4', 'https://files.catbox.moe/alt.webp?cache=1'],
    },
    { title: 'AVIF 立绘', sources: ['https://files.catbox.moe/still.avif'] },
    { title: 'GIF 动图', sources: ['https://files.catbox.moe/animated.gif'] },
    { title: 'APNG 动图', sources: ['https://files.catbox.moe/animated.apng?v=2'] },
  ];

  assert.deepEqual(buildStatusGalleryImages(gallery), [
    { title: '视频与图片 fallback', url: 'https://files.catbox.moe/alt.webp?cache=1' },
    { title: 'AVIF 立绘', url: 'https://files.catbox.moe/still.avif' },
    { title: 'GIF 动图', url: 'https://files.catbox.moe/animated.gif' },
    { title: 'APNG 动图', url: 'https://files.catbox.moe/animated.apng?v=2' },
  ]);
  assert.equal(countUnsupportedStatusGalleryItems(gallery), 1);

  const imageOnly = gallery.slice(2);
  assert.equal(countUnsupportedStatusGalleryItems(imageOnly), 0, '受支持图片不应触发状态栏格式警告');
  const ejs = buildManagedEjsBlock({ ...profile, gallery: imageOnly });
  assert.ok(ejs.includes('".gif"'), '保存后受管理 EJS 应包含 GIF 类型');
  assert.ok(ejs.includes('".apng"'), '保存后受管理 EJS 应包含 APNG 类型');
});

test('旧 v1 区块仍可读取，并在保存时自动迁移为 v3', () => {
  const encodedProfile = Buffer.from(JSON.stringify(profile), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  const legacy = [
    '<%# char-info-ejs-builder:start:v1 %>',
    `<%# char-info-ejs-builder:data:v1:${encodedProfile} %>`,
    '<%_',
    '{',
    '  const oldGeneratedCode = true;',
    '}',
    '_%>',
    '<%# char-info-ejs-builder:end:v1 %>',
    '角色原始内容',
  ].join('\n');

  const inspection = inspectManagedBlock(legacy);
  assert.equal(inspection.state, 'valid');
  assert.deepEqual(inspection.profile, profile);

  const migrated = upsertManagedEjsBlock(legacy, profile);
  assert.ok(migrated.startsWith(MANAGED_BLOCK_START));
  assert.doesNotMatch(migrated, /char-info-ejs-builder:(?:start|data|end):v1/);
  assert.match(migrated, /"characterName": "傲雪"/);
  assert.match(migrated, /角色原始内容$/);
});

test('旧 v2 单 URL 图片会在读取时迁移为 sources 数组', () => {
  const legacyV2Profile = {
    ...profile,
    gallery: [{ title: '旧主立绘', url: 'https://files.catbox.moe/legacy.webp' }],
  };
  const legacyV2Block = [
    MANAGED_BLOCK_START,
    '<%_',
    '{',
    `  const profile = ${JSON.stringify(legacyV2Profile, null, 2).replace(/\n/g, '\n  ')};`,
    '}',
    '_%>',
    MANAGED_BLOCK_END,
  ].join('\n');

  const inspection = inspectManagedBlock(legacyV2Block);
  assert.equal(inspection.state, 'valid');
  assert.deepEqual(inspection.profile.gallery, [
    { title: '旧主立绘', sources: ['https://files.catbox.moe/legacy.webp'] },
  ]);
});

test('首次写入放在连续装饰器之后并保留原有 EJS', () => {
  const original = '@@generate_before\n@@private\n<%_{\nconst oldValue = 1;\n_%>\n角色原始内容';
  const updated = upsertManagedEjsBlock(original, profile);

  assert.ok(updated.startsWith(`@@generate_before\n@@private\n${MANAGED_BLOCK_START}`));
  assert.match(updated, /<%_\{\nconst oldValue = 1;\n_%>/);
  assert.match(updated, /角色原始内容$/);
});

test('再次保存只替换受管理区块', () => {
  const original = '<%_ const untouched = true; _%>\n角色原始内容';
  const first = upsertManagedEjsBlock(original, profile);
  const changed = {
    ...profile,
    entranceQuote: '剑锋所至，霜雪无声。',
    gallery: [{ title: '新的主立绘', sources: ['https://files.catbox.moe/new.webp'] }],
  };
  const second = upsertManagedEjsBlock(first, changed);

  assert.equal(second.split(MANAGED_BLOCK_START).length - 1, 1);
  assert.match(second, /剑锋所至，霜雪无声。/);
  assert.match(second, /<%_ const untouched = true; _%>\n角色原始内容$/);
});

test('未标记的旧版视觉 EJS 会阻止重复写入', () => {
  const legacy = `<%_
setLocalVar('char_info_visuals', {});
setLocalVar('status.externalGalleries.partners', {});
_%>`;

  assert.throws(() => upsertManagedEjsBlock(legacy, profile), /未标记的旧版角色视觉 EJS/);
});

test('未标记的自有 char_info.profiles 写入会阻止重复写入', () => {
  const ownProfilePathOnly = `<%_
setLocalVar('char_info.profiles["傲雪"]', { gallery: [] });
_%>`;

  assert.throws(() => upsertManagedEjsBlock(ownProfilePathOnly, profile), /未标记的旧版角色视觉 EJS/);
});

test('单独残留的旧 CharInfo 或 externalGalleries 写入也会阻止叠加新区块', () => {
  const legacyViewerOnly = `<%_
setLocalVar('char_info_visuals["傲雪"]', { gallery: [] });
_%>`;
  const legacyGalleryOnly = `<%_
setLocalVar('status.externalGalleries.partners["傲雪"].images', []);
_%>`;

  assert.throws(() => upsertManagedEjsBlock(legacyViewerOnly, profile), /未标记的旧版角色视觉 EJS/);
  assert.throws(() => upsertManagedEjsBlock(legacyGalleryOnly, profile), /未标记的旧版角色视觉 EJS/);
});

test('单独存在的状态栏头像桥接不会阻止新增 CharInfo 视觉配置', () => {
  const avatarBridgeOnly = `<%_
setLocalVar('status.externalAvatars.partners["傲雪"].url', 'https://files.catbox.moe/avatar.webp');
_%>`;

  assert.doesNotThrow(() => upsertManagedEjsBlock(avatarBridgeOnly, profile));
});

test('标记残缺时拒绝编辑', () => {
  const malformed = `${MANAGED_BLOCK_START}\n<%_ const value = 1; _%>`;
  const inspection = inspectManagedBlock(malformed);
  assert.equal(inspection.state, 'malformed');
  assert.throws(() => upsertManagedEjsBlock(malformed, profile));
});

test('不启用自定义颜色时不写入颜色变量', () => {
  const defaultThemeProfile = {
    ...createEmptyProfile('无色测试'),
    gallery: [{ title: '主立绘', sources: ['https://files.catbox.moe/default.webp'] }],
  };
  const block = buildManagedEjsBlock(defaultThemeProfile);

  assert.match(block, /"raceColor": ""/);
  assert.match(block, /"tierColor": ""/);
  assert.match(block, /profile\.raceColor \?/);
  assert.match(block, /profile\.tierColor \?/);
  assert.ok(block.includes('setLocalVar(`char_info.profiles[${JSON.stringify(npcName)}]`, {'));
  const inspection = inspectManagedBlock(block);
  assert.equal(inspection.state, 'valid');
  assert.equal(inspection.profile.raceColor, '');
  assert.equal(inspection.profile.tierColor, '');
});

test('头像为空时受管理 EJS 不会清空已有状态栏头像', () => {
  const block = buildManagedEjsBlock({
    ...profile,
    avatarUrl: '',
  });

  assert.match(block, /if \(profile\.avatarUrl\) \{\s*setLocalVar\(\s*`status\.externalAvatars\.partners/);
});

test('角色姓名允许正常标点并通过 JSON.stringify 安全写入路径', () => {
  const characterName = '维奥莱塔·马克西姆 "雪"[DX]';
  const block = buildManagedEjsBlock({ ...profile, characterName });

  assert.ok(block.includes(`"characterName": ${JSON.stringify(characterName)}`));
  assert.ok(block.includes('const npcName = profile.characterName;'));
  assert.ok(block.includes('setLocalVar(`char_info.profiles[${JSON.stringify(npcName)}]`, {'));
});

test('角色姓名拒绝控制字符、异常长度和危险保留键', () => {
  assert.match(validateProfile({ ...profile, characterName: '坏\n名字' }).join('\n'), /控制字符/);
  assert.match(validateProfile({ ...profile, characterName: '角'.repeat(81) }).join('\n'), /不能超过 80 个字符/);

  for (const characterName of ['__proto__', 'prototype', 'constructor']) {
    assert.match(validateProfile({ ...profile, characterName }).join('\n'), /系统保留名称/);
  }
});

test('会截断 EJS 的模板分隔符会被拒绝', () => {
  assert.match(validateProfile({ ...profile, entranceQuote: '危险 %> 台词' }).join('\n'), /EJS 模板分隔符/);
  assert.match(
    validateProfile({
      ...profile,
      gallery: [{ title: '危险 <% 标题', sources: ['https://files.catbox.moe/main.webp'] }],
    }).join('\n'),
    /EJS 模板分隔符/,
  );
  assert.match(
    validateProfile({
      ...profile,
      gallery: [{ title: '主立绘', sources: ['https://files.catbox.moe/danger-%>.webp'] }],
    }).join('\n'),
    /EJS 模板分隔符/,
  );
});

test('v2 自定义顶层字段迁入 v3，执行并重存保留类型、无关变量和正文，允许显式删除', () => {
  const extra = { role_color: '#ABCDEF', active: false, count: 0, 表情: { 开心: ['a', null] }, note: 'const profile = 1' };
  const old = `正文\n<%# char-info-ejs-builder:start:v2 %>\n<%_\n  const profile = ${JSON.stringify({ ...profile, ...extra })};\n_%>\n<%# char-info-ejs-builder:end:v2 %>\n后记`;
  const upgraded = upsertManagedEjsBlock(old, profile);
  assert.match(upgraded, /^正文\n<%# char-info-ejs-builder:start:v3/);
  assert.ok(upgraded.endsWith('后记'));
  assert.deepEqual(extractManagedEjsBlock(upgraded).profile.customVariables, extra);
  let chat = { foreign: { flag: false }, cover_url: 'old' };
  function run(content) {
    const code = extractManagedEjsBlock(content).code;
    const body = code.slice(code.indexOf('<%_') + 3, code.indexOf('_%>'));
    new Function('getLocalVar', 'setLocalVar', body)(() => chat, (path, value) => {
      if (path === 'char_info.profiles["傲雪"]') chat = value;
    });
  }
  run(upgraded);
  assert.equal(chat.schema_version, 3);
  for (const [key, value] of Object.entries(extra)) assert.deepEqual(chat[key], value);
  assert.equal(chat.cover_url, undefined);
  run(upsertManagedEjsBlock(upgraded, { ...profile, customVariables: {} }));
  for (const key of Object.keys(extra)) assert.equal(Object.hasOwn(chat, key), false);
  assert.deepEqual(chat.foreign, { flag: false });
  assert.throws(() => upsertManagedEjsBlock(upgraded.replaceAll(':v3', ':v4'), profile), /更高版本/);
});

test('自定义变量表单保留空值和类型，拒绝重复、保留键、嵌套危险键及模板分隔符', async () => {
  const { parseVariableRows, variableRows } = await import('../../src/char_info_shared/customVariables.ts');
  const values = { empty: '', enabled: false, zero: 0, nested: [null, { x: 'a' }], text: ' 001 ' };
  assert.deepEqual(parseVariableRows(variableRows(values)).values, values);
  const rows = [...variableRows(values), { name: 'zero', type: 'number', raw: '1' }, { name: 'x', type: 'json', raw: '{' }];
  assert.equal(parseVariableRows(rows).errors.filter(Boolean).length, 2);
  for (const key of ['gallery', 'schema_version', '__proto__', 'constructor', 'a.b', 'a[1]', '']) {
    assert.throws(() => buildManagedEjsBlock({ ...profile, customVariables: { [key]: true } }));
  }
  for (const value of [['%>'], { x: '<%' }, JSON.parse('{"__proto__":{}}'), Infinity]) {
    assert.throws(() => buildManagedEjsBlock({ ...profile, customVariables: { x: value } }));
  }
});

test('较新档案标明版本并阻止编辑，已生成的 v3 EJS 也不会覆盖新版聊天档案或状态栏', async () => {
  const { newerProfileVersion, NewerProfileError, PROFILE_FORMAT_RANGE } = await import('../../src/char_info_shared/characterProfile.ts');
  const block = buildManagedEjsBlock(profile);
  const body = block.slice(block.indexOf('<%_') + 3, block.indexOf('_%>'));
  const run = new Function('getLocalVar', 'setLocalVar', body);
  for (const version of [4, 12]) {
    const content = block.replaceAll(':v3', `:v${version}`);
    const inspection = inspectManagedBlock(content);
    assert.equal(inspection.newerVersion, version);
    assert.ok(inspection.reason.includes(`v${version}`));
    assert.ok(inspection.reason.includes(PROFILE_FORMAT_RANGE));
    assert.throws(() => upsertManagedEjsBlock(content, profile), NewerProfileError);
    const stored = { schema_version: String(version), role_color: '#abc' };
    assert.equal(newerProfileVersion(stored), version);
    run(() => stored, () => assert.fail('不应写入旧格式'));
  }
  for (const schema_version of [undefined, 1, 2, 3, '3']) {
    assert.equal(newerProfileVersion({ schema_version }), undefined);
    const writes = [];
    run(() => ({ schema_version }), path => writes.push(path));
    assert.equal(writes.length, 3);
  }
  const mismatched = inspectManagedBlock(block.replace('start:v3', 'start:v5'));
  assert.equal(mismatched.state, 'malformed');
  assert.equal(mismatched.newerVersion, undefined);
});

test('自动升级手写的输出字段，嵌套数据、引号和逗号不丢失，二次保存后仍能编辑', () => {
  const source = buildManagedEjsBlock(profile).replaceAll(':v3', ':v2').replace('schema_version: 3,',
    `schema_version: 2, role_color: '#ffeecc', /* 作者备注 */ '表情': { 开心: [false, 0, '},x', null] },`);
  const read = extractManagedEjsBlock(source).profile;
  assert.deepEqual(read.customVariables, { role_color: '#ffeecc', 表情: { 开心: [false, 0, '},x', null] } });
  const upgraded = upsertManagedEjsBlock(source, { ...read, entranceQuote: '新台词' });
  assert.deepEqual(extractManagedEjsBlock(upgraded).profile.customVariables, read.customVariables);
  const removed = upsertManagedEjsBlock(upgraded, { ...read, customVariables: {} });
  assert.deepEqual(extractManagedEjsBlock(removed).profile.customVariables, {});
});

test('手写动态字段、同名冲突或额外写入无法安全迁移时阻止覆盖', () => {
  const original = buildManagedEjsBlock({ ...profile, customVariables: { role_color: 'red' } });
  for (const field of ["role_color: 'blue'", 'other: getValue()', '...pluginData', 'constructor: 1']) {
    const source = original.replace('schema_version: 3,', `schema_version: 3, ${field},`);
    assert.throws(() => upsertManagedEjsBlock(source, profile));
  }
  assert.throws(() => upsertManagedEjsBlock(original.replace('_%>', "setLocalVar('plugin.extra', 42);\n_%>"), profile));
});

test('v3 别名与自定义字段独立往返，移除别名不清空第三方数据或恢复已删变量', () => {
  const variables = { role_color: '#abcdef', nested: [0, false, null] };
  const data = { ...profile, aliases: ['小雪'], customVariables: variables };
  const block = buildManagedEjsBlock(data);
  const read = extractManagedEjsBlock(block).profile;
  assert.deepEqual(read, data);
  let stored = { external: { keep: true } };
  const run = code => {
    const body = code.slice(code.indexOf('<%_') + 3, code.indexOf('_%>'));
    new Function('getLocalVar', 'setLocalVar', body)(() => stored, (path, value) => {
      if (path.startsWith('char_info.profiles')) stored = value;
    });
  };
  run(block);
  assert.equal(stored.schema_version, 3);
  assert.deepEqual(stored.aliases, ['小雪']);
  assert.deepEqual(stored.custom_variable_keys, Object.keys(variables));
  run(upsertManagedEjsBlock(block, { ...read, aliases: [], customVariables: { nested: variables.nested } }));
  assert.equal(Object.hasOwn(stored, 'aliases'), false);
  assert.equal(Object.hasOwn(stored, 'role_color'), false);
  assert.deepEqual(stored.nested, variables.nested);
  assert.deepEqual(stored.external, { keep: true });
  assert.throws(() => buildManagedEjsBlock({ ...data, customVariables: { aliases: ['冲突'] } }), /保留字段/);
});

test('已有 v3 自定义 aliases 文本数组转为内置别名，非数组和冲突不覆盖', () => {
  const original = buildManagedEjsBlock({ ...profile, customVariables: { legacy_alias: ['小雪'], x: 0 } });
  const old = original.replace('"legacy_alias"', '"aliases"');
  const handwritten = buildManagedEjsBlock(profile).replace('schema_version: 3,', "schema_version: 3, aliases: ['小雪'],");
  assert.deepEqual(extractManagedEjsBlock(handwritten).profile.aliases, ['小雪']);
  const read = extractManagedEjsBlock(old).profile;
  assert.deepEqual(read.aliases, ['小雪']);
  assert.deepEqual(read.customVariables, { x: 0 });
  assert.deepEqual(extractManagedEjsBlock(upsertManagedEjsBlock(old, read)).profile, read);
  assert.throws(() => upsertManagedEjsBlock(old.replace('"小雪"', '123'), profile), /无法安全/);
  assert.throws(() => upsertManagedEjsBlock(old.replace('"characterName":', '"aliases": ["别名"], "characterName":'), profile), /无法安全/);
});

test('pre040 文字色、纹章和挂旗与 v3 别名、自定义变量共同往返，清除样式不影响其他字段', () => {
  const customVariables = { role_color: '#123456', options: { visible: false, values: [0, null] } };
  const data = { ...profile, aliases: ['小雪'], emblem: 'lantern', flagStyle: 'lily', inkColor: '#102030', customVariables };
  const code = buildManagedEjsBlock(data);
  const { profile: read } = extractManagedEjsBlock(code);
  assert.deepEqual(read, data);
  let stored = { thirdParty: true };
  const run = block => {
    new Function('getLocalVar', 'setLocalVar', block.slice(block.indexOf('<%_') + 3, block.indexOf('_%>')))(
      () => stored, (path, value) => { if (path.startsWith('char_info.profiles')) stored = value; },
    );
  };
  run(code);
  assert.equal(stored.schema_version, 3);
  assert.deepEqual(stored.custom_variable_keys, Object.keys(customVariables));
  assert.deepEqual(stored.aliases, ['小雪']);
  assert.equal(stored.emblem, 'lantern');
  assert.equal(stored.flagStyle, 'lily');
  assert.equal(stored.custom_inkcolor, '#102030');
  run(upsertManagedEjsBlock(code, { ...profile, aliases: read.aliases, customVariables }));
  for (const key of ['emblem', 'flagStyle', 'custom_inkcolor']) assert.equal(Object.hasOwn(stored, key), false);
  assert.deepEqual(stored.aliases, ['小雪']);
  assert.equal(stored.thirdParty, true);
  assert.deepEqual(stored.options, customVariables.options);
});

test('旧 v3 样式变量移入内置字段，无法转换或与已有设置冲突则拒绝覆盖', () => {
  const old = buildManagedEjsBlock({ ...profile, customVariables: { oldFlag: 'blade', oldEmblem: 'off', oldInk: '#aabbcc', x: 0 } })
    .replace('"oldFlag"', '"flagStyle"').replace('"oldEmblem"', '"emblem"').replace('"oldInk"', '"custom_inkcolor"');
  const read = extractManagedEjsBlock(old).profile;
  assert.equal(read.flagStyle, 'blade');
  assert.equal(read.emblem, 'off');
  assert.equal(read.inkColor, '#AABBCC');
  assert.deepEqual(read.customVariables, { x: 0 });
  assert.deepEqual(extractManagedEjsBlock(upsertManagedEjsBlock(old, read)).profile, read);
  assert.throws(() => upsertManagedEjsBlock(old.replace('"blade"', '"unknown"'), profile), /无法安全/);
  assert.throws(() => upsertManagedEjsBlock(old.replace('"characterName":', '"emblem":"tree","characterName":'), profile), /无法安全/);
});
