import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import ts from 'typescript';

const { chromium } = require(process.env.CHARINFO_PLAYWRIGHT_MODULE || 'playwright');
const repo = path.resolve(__dirname, '../..');

function compile(relativePath: string): string {
  return ts.transpileModule(readFileSync(path.join(repo, relativePath), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
}

const source = {
  projection: compile('src/char_info_viewer/runtime/charInfoMessage.ts'),
  mount: compile('src/char_info_viewer_runtime/nativeMessageMount.ts'),
};
let browser: any;

before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(async () => {
  await browser?.close();
});

async function mountInPage(raw: string, html: string) {
  const page = await browser.newPage();
  try {
    await page.setContent('<div id="chat"><div class="mes" mesid="0"><div class="mes_text"></div></div></div>');
    return await page.evaluate(
      ({ raw, html, source }) => {
        const w = window as any;
        w.getVariables = () => ({});
        const root = document.querySelector<HTMLElement>('#chat .mes_text')!;
        root.innerHTML = html;
        const before = root.innerHTML;
        const firstTag = root.querySelector('char_info');
        const firstPre = root.querySelector('pre');
        const projectionExports: Record<string, any> = {};
        new Function('require', 'exports', source.projection)(() => {
          throw new Error('unexpected import');
        }, projectionExports);
        const mountExports: Record<string, any> = {};
        new Function('require', 'exports', source.mount)((name: string) => {
          if (name === './runtimeSettings.ts') return { readRuntimeSettings: () => ({ debugEnabled: false }) };
          throw new Error('unexpected import ' + name);
        }, mountExports);
        const projection = projectionExports.projectCharInfoMessage({ messageId: 0, swipeId: 0, text: raw });
        const diagnostics: string[] = [];
        const mounts = mountExports.mountCharInfoCardHosts(root, projection.cards, {
          onDiagnostic: (value: any) => diagnostics.push(value.code),
        });
        const during = root.textContent;
        const duringHtml = root.innerHTML;
        const hosts = root.querySelectorAll('[data-char-info-runtime-owned="1"]').length;
        const modes = mounts?.map((mount: any) => mount.mode) ?? [];
        mounts
          ?.slice()
          .reverse()
          .forEach((mount: any) => mount.restore());
        return {
          cards: projection.cards.length,
          hosts,
          modes,
          diagnostics,
          during,
          duringHtml,
          after: root.innerHTML,
          before,
          tagRestored: firstTag ? root.querySelector('char_info') === firstTag : null,
          prePreserved: firstPre ? root.querySelector('pre') === firstPre : null,
        };
      },
      { raw, html, source },
    );
  } finally {
    await page.close();
  }
}

test('replaces native char_info tag even when markdown rewrites all inner content', async () => {
  const raw = '<char_info>\n姓名: Iris\n生命层级: 3\n装备: [broken\n</char_info>';
  const html = '<p>Before</p><char_info><b>姓名: Iris</b><ul><li>生命层级: 3</li></ul></char_info><p>After</p>';
  const result = await mountInPage(raw, html);
  assert.equal(result.cards, 1);
  assert.equal(result.hosts, 1);
  assert.deepEqual(result.modes, ['dom-element']);
  assert.equal(result.tagRestored, true);
  assert.equal(result.after, result.before);
  assert.match(result.during, /Before/);
  assert.match(result.during, /After/);
});

test('mounts a repairable Viewer anchor when markdown destroys tags and text equality', async () => {
  const raw = '<char_info>\n姓名: Iris\n生命层级: 3\n装备: [broken\n</char_info>';
  const html =
    '<p>Other renderer completely changed the display</p><pre><code>protected block</code></pre><p>After</p>';
  const result = await mountInPage(raw, html);
  assert.equal(result.cards, 1);
  assert.equal(result.hosts, 1);
  assert.deepEqual(result.modes, ['fallback-anchor']);
  assert.ok(result.diagnostics.includes('CARD_MOUNT_FALLBACK'));
  assert.equal(result.after, result.before);
  assert.equal(result.prePreserved, true);
  assert.match(result.during, /Other renderer/);
});

test('ignores char_info elements inside thinking scopes when matching the actual card', async () => {
  const raw =
    '<think><char_info>姓名: Fake\n生命层级: 4</char_info></think><gametxt><char_info>姓名: Iris\n生命层级: 3</char_info></gametxt>';
  const html =
    '<think><char_info>姓名: Fake\n生命层级: 4</char_info></think><char_info>姓名: Iris\n生命层级: 3</char_info>';
  const result = await mountInPage(raw, html);
  assert.equal(result.cards, 1);
  assert.deepEqual(result.modes, ['dom-element']);
  assert.equal(result.after, result.before);
});

test('mounts the named card, not a different card mentioning the same person outside game text', async () => {
  const other = '<char_info>姓名: Alice\n种族: 人类\n备注: Iris 的朋友</char_info>';
  const actual = '<char_info>姓名: Iris\n种族: 精灵</char_info>';
  const raw = other + '<gametxt>' + actual + '</gametxt>';
  for (const html of [raw, other + actual]) {
    const result = await mountInPage(raw, html);
    assert.deepEqual(result.modes, ['dom-element']);
    assert.match(result.during, /姓名: Alice/);
    assert.doesNotMatch(result.during, /姓名: Iris/);
    assert.equal(result.before, result.after);
  }
});

test('retains the original text-range mount for flattened but still matching content', async () => {
  const raw = '<char_info>\n姓名: Iris\n生命层级: 3\n</char_info>';
  const html = '<p>Opening</p><p>姓名: Iris 生命层级: 3</p><p>Closing</p>';
  const result = await mountInPage(raw, html);
  assert.equal(result.cards, 1);
  assert.deepEqual(result.modes, ['text-range']);
  assert.match(result.during, /Opening/);
  assert.match(result.during, /Closing/);
  assert.match(result.after, /姓名: Iris/);
});

test('maps two native tags to two cards with the same name without double replacement', async () => {
  const raw = '<char_info>姓名: Iris\n生命层级: 3</char_info>\n<char_info>姓名: Iris\n等级: 12</char_info>';
  const html =
    '<char_info>姓名: Iris\n生命层级: 3</char_info><p>between</p><char_info>姓名: Iris\n等级: 12</char_info>';
  const result = await mountInPage(raw, html);
  assert.equal(result.cards, 2);
  assert.equal(result.hosts, 2);
  assert.deepEqual(result.modes, ['dom-element', 'dom-element']);
  assert.equal(result.after, result.before);
});

test('never replaces an unrelated native tag when its identifying fields are missing', async () => {
  const raw = '<char_info>姓名: Iris\n生命层级: 3</char_info>';
  const html = '<char_info>unrelated snippet without any character key</char_info><p>safe prose</p>';
  const result = await mountInPage(raw, html);
  assert.equal(result.cards, 1);
  assert.deepEqual(result.modes, ['fallback-anchor']);
  assert.equal(result.tagRestored, true);
  assert.equal(result.after, result.before);
});

test('replaces two Markdown-expanded cards at their original narrative positions', async () => {
  const raw = [
    '<gametxt>',
    '布尔柳克村旁的部队正在渡河。',
    '<char_info>',
    '姓名: 第5步兵团1营D连线列集群',
    '生命层级: 第一层级',
    '等级: 2',
    '属性:',
    '  力量: 3 + 0 + 0 = 3',
    '装备:',
    '  - 名称: 斯奈德步枪',
    '    描述: 装备后膛线膛步枪的帝国线列步兵集群。',
    '</char_info>',
    '南岸上空的浓烟越来越重。',
    '<char_info>',
    '姓名: 诺斯加德野战炮兵阵地集群',
    '生命层级: 第一层级',
    '等级: 2',
    '装备:',
    '  - 名称: 炮兵服',
    '    描述: 诺斯加德野战炮兵穿着的灰色厚呢大衣。',
    '    位置: 身体',
    '</char_info>',
    '卡文迪什上尉向前挥动佩刀。',
    '</gametxt>',
  ].join('\n');
  const html = [
    '<p>布尔柳克村旁的部队正在渡河。</p>',
    '<p>姓名: 第5步兵团1营D连线列集群</p>',
    '<p>生命层级: 第一层级</p>',
    '<p>等级: 2</p>',
    '<p>属性:</p>',
    '<p>力量: 3 + 0 + 0 = 3</p>',
    '<p>装备:</p>',
    '<p>名称: 斯奈德步枪</p>',
    '<p>描述: 装备后膛线膛步枪的帝国线列步兵集群。</p>',
    '<p>南岸上空的浓烟越来越重。</p>',
    '<p>姓名: 诺斯加德野战炮兵阵地集群</p>',
    '<p>生命层级: 第一层级</p>',
    '<p>等级: 2</p>',
    '<p>装备:</p>',
    '<p>名称: 炮兵服</p>',
    '<p>描述: 诺斯加德野战炮兵穿着的灰色厚呢大衣。</p>',
    '<p>位置: 身体</p>',
    '<p>卡文迪什上尉向前挥动佩刀。</p>',
  ].join('');

  const result = await mountInPage(raw, html);
  assert.equal(result.cards, 2);
  assert.equal(result.hosts, 2);
  assert.deepEqual(result.modes, ['text-range', 'text-range']);
  const first = result.duringHtml.indexOf('data-char-info-card-id="0:0:0"');
  const second = result.duringHtml.indexOf('data-char-info-card-id="0:0:1"');
  assert.ok(result.duringHtml.indexOf('布尔柳克村旁') < first);
  assert.ok(first < result.duringHtml.indexOf('南岸上空'));
  assert.ok(result.duringHtml.indexOf('南岸上空') < second);
  assert.ok(second < result.duringHtml.indexOf('卡文迪什上尉'));
  assert.doesNotMatch(result.during, /姓名: 第5步兵团|姓名: 诺斯加德/);
  assert.equal(result.after, result.before);
});

test('inserts Viewer at the name when the end of a card cannot be located', async () => {
  const raw = '<char_info>\n姓名: Iris\n生命层级: 第一层级\n装备: [not rendered YAML\n</char_info>';
  const html = '<p>前文</p><p>姓名: Iris</p><p>生命层级: 第一层级</p><p>后文</p>';
  const result = await mountInPage(raw, html);
  assert.deepEqual(result.modes, ['field-anchor']);
  assert.ok(result.duringHtml.indexOf('前文') < result.duringHtml.indexOf('data-char-info-card-id'));
  assert.ok(result.duringHtml.indexOf('data-char-info-card-id') < result.duringHtml.indexOf('姓名: Iris'));
  assert.ok(result.duringHtml.indexOf('data-char-info-card-id') < result.duringHtml.indexOf('后文'));
  assert.equal(result.after, result.before);
});

test('two same-name fallback cards remain next to their respective source fields', async () => {
  const raw = [
    '<char_info>姓名: Iris\n生命层级: 第一层级\n装备: [first omitted</char_info>',
    'Between',
    '<char_info>姓名: Iris\n生命层级: 第二层级\n装备: [second omitted</char_info>',
  ].join('\n');
  const html = [
    '<p>Before</p>',
    '<p>姓名: Iris</p><p>生命层级: 第一层级</p>',
    '<p>Between</p>',
    '<p>姓名: Iris</p><p>生命层级: 第二层级</p>',
    '<p>After</p>',
  ].join('');
  const result = await mountInPage(raw, html);
  assert.deepEqual(result.modes, ['field-anchor', 'field-anchor']);
  const first = result.duringHtml.indexOf('data-char-info-card-id="0:0:0"');
  const second = result.duringHtml.indexOf('data-char-info-card-id="0:0:1"');
  assert.ok(result.duringHtml.indexOf('Before') < first);
  assert.ok(first < result.duringHtml.indexOf('Between'));
  assert.ok(result.duringHtml.indexOf('Between') < second);
  assert.ok(second < result.duringHtml.indexOf('After'));
  assert.equal(result.after, result.before);
});

test('never creates a Viewer from a tag mention without qualifying field lines', async () => {
  const raw = '<gametxt><char_info>姓名、生命层级 are mentioned here</char_info></gametxt>';
  const result = await mountInPage(raw, '<char_info>姓名、生命层级 are mentioned here</char_info>');
  assert.equal(result.cards, 0);
  assert.equal(result.hosts, 0);
  assert.equal(result.after, result.before);
});

test('speech and standalone thoughts preserve siblings, update image-only mode and restore original nodes', async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 720 } });
  try {
    await page.route('https://assets.test/**', (route: any) =>
      route.fulfill({
        contentType: 'image/webp',
        body: readFileSync(path.join(repo, 'src/char_info_dx_lab/iris-still.webp')),
      }),
    );
    const modules = Object.fromEntries(
      [
        'char_info_viewer_runtime/speechRuntime',
        'char_info_viewer_runtime/speechAssets',
        'char_info_viewer/runtime/speechMessage',
        'char_info_shared/characterName',
        'char_info_shared/remoteMediaUrl',
        'char_info_viewer/services/imageSourcePriority',
      ].map(file => [path.basename(file), compile(`src/${file}.ts`)]),
    );
    await page.setContent('<main></main>');
    await page.evaluate(
      (scripts: Record<string, string>) => {
        const w = window as any;
        const cache: Record<string, any> = {
          runtimeSettings: { readRuntimeSettings: () => ({ debugEnabled: false }) },
          remoteGalleryService: {
            resolveRemoteGalleryPresentation: async () => ({
              gallery: [{ title: '表情：开心.webp', sources: ['https://assets.test/happy.webp'] }],
            }),
          },
        };
        function load(request: string): any {
          const key = request.split('/').pop()!.replace(/\.ts$/, '');
          if (!cache[key]) new Function('require', 'exports', scripts[key])(load, (cache[key] = {}));
          return cache[key];
        }
        w.getVariables = () => ({
          char_info: { profiles: { 莉雅: { gallery_pack_url: 'https://assets.test/gallery', thought_theme: 'sea' } } },
        });
        const root = document.querySelector('main')!;
        const raw =
          '<gametxt><thought name="摆渡人">我不能说。</thought><say name="莉雅" mood="开心">你好。</say><thought name="莉雅" mood="恐惧">糟了。</thought><say name="路人">等等。</say></gametxt>';
        root.innerHTML = raw + '<button id="foreign">其他脚本</button>';
        const original = root.innerHTML;
        const foreign = root.lastElementChild;
        const first = root.querySelector('thought');
        foreign!.addEventListener('click', () => (w.clicked = true));
        const runtime = load('speechRuntime').createSpeechRuntime();
        w.render = (mode: string, enabled = true) =>
          runtime.render(
            3,
            root,
            raw,
            0,
            { dialogueMode: mode, thoughtEnabled: enabled, thoughtTheme: 'paper', imageSourcePriority: [] },
            1,
          );
        w.flat = () => {
          root.innerHTML = '<p>旁白。<br><br><q>“你好。”</q><br><br>糟了。</p>';
          const html = root.innerHTML;
          const raw = `<gametxt>旁白。<say name="莉雅">“你好。”</say>
<thought name="莉雅">糟了。</thought></gametxt>`;
          runtime.render(
            4,
            root,
            raw,
            0,
            { dialogueMode: 'all', thoughtEnabled: true, thoughtTheme: 'paper', imageSourcePriority: [] },
            1,
          );
          const count = root.querySelectorAll('[data-speech]').length;
          runtime.clear();
          return [count, root.innerHTML === html];
        };
        w.setupRuby = () => {
          const body = '“<ruby><b>我没事</b><rt><b>别走</b></rt></ruby>，你<ruby>先回去吧<rt>再陪我</rt></ruby>。”';
          root.innerHTML = '<p><ruby>海<rt>うみ</rt></ruby></p><p><q>' + body + '</q></p>';
          const html = root.innerHTML;
          const ruby = root.querySelector('q ruby');
          w.rubyMode = (subtextMode: string) =>
            runtime.render(
              5,
              root,
              `<say name="莉雅">${body}</say>`,
              0,
              { dialogueMode: 'all', subtextMode, thoughtEnabled: false, imageSourcePriority: [] },
              1,
            );
          w.restoreRuby = () => {
            runtime.clear();
            return root.innerHTML === html && ruby === root.querySelector('q ruby');
          };
          w.rubyMode('click');
        };
        w.restored = () =>
          root.innerHTML === original && root.lastElementChild === foreign && first === root.querySelector('thought');
        w.render('all');
      },
      { ...modules, nativeMessageMount: source.mount, charInfoMessage: source.projection },
    );
    const solo = page.getByRole('button', { name: '摆渡人的心声' });
    assert.equal(await page.locator('.panel:visible').count(), 0);
    await solo.click({ timeout: 2000 });
    await page.evaluate(() => (window as any).render('all'));
    assert.equal(await page.locator('.panel:visible').count(), 1);
    await solo.press('Enter');
    await page.getByRole('button', { name: '莉雅的心声' }).click({ timeout: 2000 });
    assert.equal(await page.locator('.panel.sea:visible small').innerText(), '莉雅 · 恐惧');
    await page.evaluate(() => (window as any).render('images'));
    await page.locator('header button:visible').waitFor({ timeout: 3000 });
    assert.equal(await page.locator('.row:visible').count(), 1);
    await page.evaluate(() => (window as any).render('off'));
    assert.equal(await page.locator('[data-speech=say]').count(), 0);
    assert.equal(await solo.count(), 1);
    await page.evaluate(() => (window as any).render('off', false));
    await page.locator('#foreign').click();
    assert.ok(await page.evaluate(() => (window as any).restored() && (window as any).clicked));
    assert.deepEqual(await page.evaluate(() => (window as any).flat()), [2, true]);
    await page.evaluate(() => (window as any).setupRuby());
    const notes = page.locator('q rt:visible');
    const first = page.locator('q button').first();
    assert.equal(await notes.count(), 0);
    await first.click({ timeout: 2000 });
    assert.equal(await notes.count(), 1);
    assert.equal(await notes.locator('b').innerText(), '别走');
    await first.press('Space');
    assert.equal(await notes.count(), 0);
    await page.evaluate(() => (window as any).rubyMode('always'));
    assert.equal(await notes.count(), 2);
    await page.evaluate(() => (window as any).rubyMode('hidden'));
    assert.equal(await notes.count(), 0);
    assert.equal(await page.locator('rt:visible').innerText(), 'うみ');
    assert.ok(await page.evaluate(() => (window as any).restoreRuby()));
  } finally {
    await page.close();
  }
});
