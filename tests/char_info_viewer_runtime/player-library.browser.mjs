// Run with Node 24 and CHARINFO_PLAYWRIGHT_MODULE pointing to an existing Playwright installation.
// node --test tests/char_info_viewer_runtime/player-library.browser.mjs
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '../..');
const require = createRequire(path.resolve(root, '../../Toolchain/package.json'));
// eslint-disable-next-line import-x/no-dynamic-require -- use an existing installation outside this project
const { chromium } = require(process.env.CHARINFO_PLAYWRIGHT_MODULE || 'playwright');

async function bundle(directory) {
  process.env.TAVERN_PROJECT_ROOT = root;
  const { default: factories } = await import('../../../../Toolchain/webpack.config.ts');
  const config = factories
    .map(make => make({}, { mode: 'development' }))
    .find(c => c.entry.includes('char_info_viewer_runtime'));
  const webpack = require('webpack');
  // Skip the updater, HMR, generated declaration files and remote module imports.
  config.entry = path.join(import.meta.dirname, 'player-library.fixture.ts');
  config.mode = 'development';
  config.devtool = false;
  config.plugins = config.plugins.filter(
    p =>
      p instanceof require('vue-loader').VueLoaderPlugin ||
      p instanceof webpack.DefinePlugin ||
      p instanceof webpack.optimize.LimitChunkCountPlugin,
  );
  config.plugins.push(new webpack.ProvidePlugin({ z: ['zod', 'z'] }));
  config.externals = { jquery: 'var $', lodash: 'var _' };
  config.optimization = { splitChunks: false, minimize: false };
  config.output = { path: directory, filename: 'runtime.js', library: { name: 'CharInfo', type: 'window' } };
  await new Promise((resolve, reject) =>
    webpack(config, (error, stats) => {
      if (error) reject(error);
      else if (stats.hasErrors()) reject(new Error(stats.toString({ all: false, errors: true })));
      else resolve();
    }),
  );
}

function startFixture() {
  const data = { stat_data: { 关系列表: { 伊莉丝: { 在场: true, 好感度: 15 }, 塞西: { 在场: false, 好感度: 9 } } } };
  const events = {};
  Object.assign(window, {
    data,
    events,
    getScriptId: () => 'qa',
    getVariables: () => ({
      char_info: {
        profiles: {
          塞西: { gallery: [{ sources: ['https://example.com/1.png'] }, { sources: ['https://example.com/2.png'] }] },
        },
      },
    }),
    getChatMessages: () => [],
    getCurrentCharacterName: () => 'qa',
    getCharWorldbookNames: () => ({ primary: '测试', additional: ['备用'] }),
    getGlobalWorldbookNames: () => [],
    getChatWorldbookName: () => null,
    getWorldbook: async name =>
      name === '测试' ? [{ uid: 1, name: '[DLC][角色]弗洛洛', content: '测试', enabled: false }] : [],
    getLastMessageId: () => 0,
    waitGlobalInitialized: async () => {},
    Mvu: { getMvuData: () => data, events: { VARIABLE_INITIALIZED: 'init', VARIABLE_UPDATE_ENDED: 'update' } },
    updateScriptButtonsWith: () => {},
    eventOn: (key, handler) => {
      events[key] = handler;
      return { stop() {} };
    },
    tavern_events: new Proxy({}, { get: (_, key) => key }),
    SillyTavern: { getCurrentChatId: () => 'qa' },
    toastr: console,
  });
  window.CharInfo.createCharInfoRuntime().start();
}

test('角色资料库与档案编辑器的玩家操作', async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'charinfo-player-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await bundle(directory);
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1560, height: 920 } });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route =>
    route.request().url() === 'http://localhost/qa'
      ? route.fulfill({ contentType: 'text/html', body: '<div id="chat"></div><button>聊天</button>' })
      : route.abort(),
  );
  await page.route('https://example.com/*', route =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    }),
  );
  await page.goto('http://localhost/qa');
  for (const file of [require.resolve('jquery'), require.resolve('lodash'), path.join(directory, 'runtime.js')]) {
    await page.addScriptTag({ path: file });
  }
  await page.evaluate(startFixture);
  const button = name => page.getByRole('button', { name, exact: true }).first();
  const press = key => page.keyboard.press(key);
  const focused = async locator => assert.ok(await locator.evaluate(el => el.matches(':focus')), locator.toString());
  const entry = button('打开角色资料库');
  assert.equal(await entry.getAttribute('title'), '打开角色资料库');
  await entry.focus();
  await press('Enter');
  await focused(page.getByRole('dialog', { name: '角色资料库' }));
  await press('Escape');
  await focused(entry);
  await entry.click();
  const row = page.locator('.char-info-library-list button');
  await row.filter({ hasText: '伊莉丝' }).click();
  const detail = page.locator('.char-info-library-current-viewer');
  const activity = detail.getByText('动态', { exact: true }).last();
  await activity.click();
  const status = detail.locator('.ci-status');
  assert.match(await status.innerText(), /当前状态[\s\S]*与本楼首次读取时相比[\s\S]*本楼暂无变化[\s\S]*好感度\s*15/u);
  assert.equal(await status.locator('.ci-change-group').count(), 0);
  await page.evaluate(() => {
    window.data.stat_data.关系列表.伊莉丝.好感度 = 17;
    window.events.init();
  });
  await row.filter({ hasText: '+2' }).waitFor();
  if (!(await status.isVisible())) await activity.click();
  assert.match(await status.innerText(), /本楼变化[\s\S]*与本楼首次读取时相比[\s\S]*15\s*→\s*17\s*\+2/u);
  const search = page.getByPlaceholder('搜索姓名、种族或身份');
  const active = page.locator('.char-info-library-list [aria-current=true]');
  await search.fill('塞西');
  assert.match(await active.innerText(), /塞西/u);
  await detail.getByText('塞西', { exact: true }).first().waitFor();
  await search.fill('无匹配');
  assert.equal(await row.count(), 0);
  assert.match(await detail.innerText(), /没有符合条件/u);
  await search.fill('');
  assert.match(await active.innerText(), /伊莉丝/u);
  await button('不在场').click();
  assert.match(await active.innerText(), /塞西/u);
  await button('全部').click();
  assert.match(await active.innerText(), /伊莉丝/u);
  await search.fill('塞西');
  await row.click();
  await search.fill('');
  assert.match(await active.innerText(), /塞西/u);
  const photo = button('查看塞西的完整立绘');
  await photo.locator('img').evaluate(img => img.decode());
  await detail.locator('.pf-nav .tab-button').last().focus();
  await press('Tab');
  await focused(photo);
  assert.equal(await photo.evaluate(el => getComputedStyle(el, '::after').borderTopWidth), '3px');
  await press('Enter');
  await detail.locator('dialog[open]').waitFor();
  await press('Escape');
  await focused(photo);
  await press('Tab');
  await focused(button('上一张立绘'));
  await press('Enter');
  await button('世界书').click();
  const book = page.locator('.library-header-worldbook select');
  await book.selectOption('测试');
  const query = page.locator('.library-search-field input');
  await query.fill('弗洛');
  const settings = button('查看器设置');
  for (const exit of ['完成', 'Escape']) {
    await settings.click();
    await focused(page.getByRole('dialog', { name: '查看器设置' }));
    await press('Shift+Tab');
    await focused(button('完成'));
    await press('Tab');
    await focused(button('关闭查看器设置'));
    if (exit === '完成') await button(exit).click();
    else await press(exit);
    await focused(settings);
    assert.equal(await book.inputValue(), '测试');
    assert.equal(await query.inputValue(), '弗洛');
  }
  const card = page.locator('.character-library-card-copy');
  await card.click();
  await press('Escape');
  await focused(card);
  const editor = page.frameLocator('[data-char-info-profile-editor] iframe');
  const mode = editor.getByRole('dialog', { name: /角色档案编辑器.*编辑「/u });
  for (const choice of ['flash', 'pro']) {
    await card.click();
    await button('编辑档案').click();
    await focused(mode);
    await press('Shift+Tab');
    await focused(editor.locator('.mode-choice-card.pro'));
    await press('Tab');
    await focused(editor.locator('.return-library-button'));
    await editor.locator('.mode-choice-card.' + choice).click();
    if (choice === 'pro') {
      await editor.locator('.story-add-button').click();
      const title = editor.locator('.story-section-card input');
      const body = editor.locator('.story-section-card textarea');
      const advance = editor.getByText('下一步：主题颜色', { exact: true });
      await advance.click();
      await focused(title);
      await title.fill('模拟草稿');
      await advance.click();
      await focused(body);
      assert.equal(await title.inputValue(), '模拟草稿');
      for (const [kind, attempt] of [
        ['confirm', () => editor.locator('.header-actions .close-button').click()],
        ['confirm', () => page.evaluate(() => window.CharInfo.openProfileEditor({ initialCharacterName: '另一位' }))],
        ['beforeunload', () => page.reload().catch(() => {})],
      ]) {
        const dialog = page.waitForEvent('dialog').then(async warning => {
          const kind = warning.type();
          await warning.dismiss();
          return kind;
        });
        await attempt();
        assert.equal(await dialog, kind);
        assert.equal(await title.inputValue(), '模拟草稿');
      }
      await body.fill('故事正文');
      await editor.locator('.story-add-button').click();
      await editor.getByRole('button', { name: '删除故事段落 2' }).click();
      for (const step of ['主题颜色', '相册与头像']) await editor.getByText('下一步：' + step, { exact: true }).click();
    }
    const next = editor.getByText(choice === 'flash' ? '下一步：确认' : '下一步：确认写入', { exact: true });
    await next.click();
    const input = editor.locator('input[aria-invalid=true]');
    await focused(input);
    const error = editor.locator('#' + (await input.getAttribute('aria-describedby')));
    await page.waitForTimeout(3700);
    assert.ok(await error.isVisible());
    await input.fill('javascript:invalid');
    await next.click();
    await focused(input);
    if (choice === 'pro') {
      await editor.locator('.source-choice').last().click();
      await next.click();
      await focused(editor.locator('.imgbed-extra-settings input'));
      assert.ok(await editor.locator('#remote-url-error').isVisible());
      await editor.locator('.source-choice').first().click();
      await next.click();
    }
    await input.fill('https://example.com/portrait.webp');
    assert.equal(await error.count(), 0);
    await next.click();
    await editor
      .getByText(choice === 'flash' ? '快速建立 · 3 / 3' : '完整编辑 · 5/5', { exact: true })
      .first()
      .waitFor();
    if (choice === 'pro') {
      const preview = editor.getByText('预览角色卡', { exact: true });
      await preview.click();
      await editor.locator('.profile-editor-viewer-preview-stage').click({ position: { x: 5, y: 5 } });
      await press('Escape');
      await focused(preview);
    }
    page.once('dialog', prompt => prompt.accept());
    await press('Escape');
    await focused(mode);
    await press('Escape');
    await focused(entry);
    if (choice === 'flash') {
      await entry.click();
      await button('世界书').click();
    }
  }
  assert.ok(await page.evaluate(() => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))));
  assert.deepEqual(errors, []);
  await entry.click();
  await button('世界书').click();
  await card.click();
  await button('编辑档案').click();
  await focused(mode);
  await press('Escape');
  await focused(entry);

  // A first-time user can type a name immediately, go back without losing edits, then switch to upload.
  await page.evaluate(() => window.CharInfo.openProfileEditor({}));
  await editor.locator('.mode-choice-card.flash').click();
  const name = editor.getByPlaceholder('输入角色在聊天里的名字');
  await focused(name);
  assert.ok(await editor.getByText('下一步：添加图片', { exact: true }).isDisabled());
  await name.fill('新角色');
  await name.press('Enter');
  const url = editor.locator('.flash-mode-url-field input[type=url]');
  const alias = editor.getByPlaceholder('例如：本名');
  await url.fill('https://example.com/portrait.webp');
  await alias.fill('昵称');
  await editor.getByRole('button', { name: '上一步' }).click();
  await editor.getByText('下一步：添加图片', { exact: true }).click();
  assert.equal(await alias.inputValue(), '昵称');
  assert.equal(await url.inputValue(), 'https://example.com/portrait.webp');
  await editor.locator('.upload-shortcut').click();
  await editor.locator('#manager-step-4 .source-choice.active').getByText('直接上传 ImgBed').waitFor();
  assert.equal(await editor.getByPlaceholder('例如：本名').inputValue(), '昵称');
  assert.deepEqual(errors, []);
});
