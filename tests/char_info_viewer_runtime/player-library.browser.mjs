// Run with Node 24 and CHARINFO_PLAYWRIGHT_MODULE pointing to an existing Playwright installation.
// node --test tests/char_info_viewer_runtime/player-library.browser.mjs
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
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

async function serveEditor(page) {
  await page.route('https://example.com/*', route =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    }),
  );
  // Serve the production ImgBed editor at a distinct HTTPS origin, including its real CSS.
  await page.route('https://{imgbed,imgbed-staging}.uika.cc.cd/editor/**', route => {
    if (process.env.CHARINFO_LIVE_STAGING && new URL(route.request().url()).hostname === 'imgbed-staging.uika.cc.cd') {
      return route.continue();
    }
    const file = new URL(route.request().url()).pathname.slice('/editor/'.length) || 'index.html';
    return route.fulfill({ path: path.resolve(process.env.CHARINFO_EDITOR_DIST || path.join(root, '../CloudFlare-ImgBed/frontend-dist/editor'), file) });
  });
}

function startFixture() {
  const data = { stat_data: { 关系列表: { 伊莉丝: { 在场: true, 好感度: 15 }, 塞西: { 在场: false, 好感度: 9 } } } };
  const events = {};
  Object.assign(window, {
    data,
    events,
    getScriptId: () => 'qa',
    scriptSettings: {},
    replaceVariables: (value, options) => { if (options.type === 'script') window.scriptSettings = value; },
    getVariables: options => options?.type === 'script' ? window.scriptSettings : ({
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
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
  await page.route('**/*', route =>
    route.request().url() === 'http://192.168.1.41:8000/qa'
      ? route.fulfill({ contentType: 'text/html', body: '<div id="chat"></div><button>聊天</button>' })
      : route.abort(),
  );
  await serveEditor(page);
  await page.goto('http://192.168.1.41:8000/qa');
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
    const site = page.getByRole('combobox', { name: 'ImgBed 站点' });
    if (exit === '完成') {
      await site.selectOption('staging');
      assert.equal(await page.evaluate(() => window.scriptSettings.char_info_runtime.settings.imgbedSite), 'staging');
    }
    assert.equal(await site.inputValue(), 'staging');
    assert.equal(await page.getByRole('link', { name: '登录 ImgBed' }).getAttribute('href'), 'https://imgbed-staging.uika.cc.cd/account/');
    await page.getByRole('dialog', { name: '查看器设置' }).focus();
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
  const web = editor.frameLocator('.hosted-editor iframe');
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
    const active = choice === 'flash' ? editor : web;
    if (choice === 'pro') {
      assert.match(await editor.locator('.hosted-editor iframe').getAttribute('src'), /^https:\/\/imgbed-staging\.uika\.cc\.cd\/editor\//u);
      await active.locator('[data-panel=profile]').click({ timeout: 20000 });
      await active.locator('.story-add-button').click();
      const title = active.locator('.story-section-card input');
      const body = active.locator('.story-section-card textarea');
      const advance = active.locator('.save-bar .primary-button');
      await advance.click();
      await focused(title);
      await title.fill('模拟草稿');
      await advance.click();
      await focused(body);
      assert.equal(await title.inputValue(), '模拟草稿');
      for (const [kind, attempt] of [
        ['confirm', () => active.locator('.change-source').click()],
        ['confirm', () => active.locator('.header-actions .close-button').click()],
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
      await active.locator('.story-add-button').click();
      await active.getByRole('button', { name: '删除故事段落 2' }).click();
    }
    const next = choice === 'flash' ? active.getByText('下一步：确认', { exact: true }) : active.locator('.save-bar .primary-button');
    await next.click();
    const input = active.locator('input[aria-invalid=true]');
    await focused(input);
    const error = active.locator('#' + (await input.getAttribute('aria-describedby')));
    await page.waitForTimeout(3700);
    assert.ok(await error.isVisible());
    await input.fill('javascript:invalid');
    await next.click();
    await focused(input);
    if (choice === 'pro') {
      await active.locator('.source-choice').last().click();
      await next.click();
      await focused(active.locator('.imgbed-extra-settings input'));
      assert.ok(await active.locator('#remote-url-error').isVisible());
      await active.locator('.source-choice').first().click();
      await next.click();
    }
    await input.fill('https://example.com/portrait.webp');
    assert.equal(await error.count(), 0);
    if (choice === 'flash') {
      await next.click();
      await active.getByText('第 3 步，共 3 步', { exact: true }).first().waitFor();
    } else {
      await active.locator('.canvas [data-portrait-media]').first().waitFor();
      const preview = active.locator('.viewer-preview-trigger');
      await preview.click();
      await active.locator('.profile-editor-viewer-preview-stage').click({ position: { x: 5, y: 5 } });
      await press('Escape');
      await focused(preview);
    }
    page.once('dialog', prompt => prompt.accept());
    await press('Escape');
    await editor.locator('.mode-choice-card.flash').waitFor();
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

  // At 1440p the selected source alone should be visible, with one explicit advance action.
  await page.setViewportSize({ width: 2560, height: 1215 });
  await page.evaluate(() => window.CharInfo.openProfileEditor({}));
  await editor.locator('.mode-choice-card.pro').click();
  const sources = editor.locator('.pro-sources input');
  const proceed = editor.locator('#manager-step-1 .primary-button');
  assert.equal(await sources.count(), 3);
  assert.ok(await proceed.isDisabled());
  assert.equal(await editor.getByRole('combobox').count(), 0);
  await sources.first().focus();
  await press('ArrowRight');
  await editor.locator('.pro-current-chat-picker button').first().click();
  assert.ok(await proceed.isEnabled());
  await sources.last().check();
  assert.ok(await proceed.isDisabled());
  await editor.getByRole('combobox', { name: '搜索并选择角色条目' }).focus();
  await press('ArrowDown');
  await press('Enter');
  await proceed.click();
  const studio = web.locator('.studio');
  const requiredName = studio.locator('#profile-fields input[required]').first();
  await studio.waitFor();
  await focused(web.locator('[data-panel=gallery]'));
  await studio.locator('.canvas').waitFor();
  await web.locator('[data-panel=profile]').click();
  assert.equal(await requiredName.inputValue(), '弗洛洛');
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of ['profile', 'appearance', 'more', 'gallery']) {
    await web.locator(`[data-panel=${id}]`).click();
    assert.ok(await studio.locator('.canvas').isVisible());
    assert.ok(await studio.locator('.properties').evaluate(el => el.scrollWidth <= el.clientWidth));
  }
  await page.setViewportSize({ width: 2560, height: 1215 });
  const helpButton = studio.locator('.image-host-links .info-bubble-button');
  const helpText = studio.locator('#gallery-direct-link-help');
  await helpButton.hover();
  await helpText.waitFor();
  assert.ok(await helpText.evaluate(el => el.offsetWidth === el.closest('.image-host-links').clientWidth));
  assert.ok(await helpText.evaluate(el => el.offsetHeight < el.offsetWidth));
  const roles = web.locator('.local-roles');
  assert.equal(await roles.evaluate(el => el.open), false);
  await roles.locator('summary').click();
  assert.ok(await roles.locator('select').first().isVisible());
  await roles.locator('summary').click();
  const cards = web.locator('.gallery-card');
  const first = cards.first();
  assert.equal(await first.locator('.gallery-actions, .source-order-actions').count(), 0);
  await first.locator('input[type=url]').fill('https://example.com/one.webp');
  await page.setViewportSize({ width: 1440, height: 900 });
  await web.locator('[data-panel=framing]').click();
  const media = studio.locator('[data-portrait-media]').first();
  await media.waitFor();
  const leaf = studio.locator('.pf-leaf');
  await leaf.waitFor();
  assert.ok(await leaf.evaluate(el => el.querySelector('.pf-ornament').offsetHeight >= el.scrollHeight - 1));
  await studio.locator('.data-source button').click();
  const pasted = studio.locator('.canvas-input textarea');
  await focused(pasted);
  const block = `<char_info>
姓名: 弗洛洛
等级: 32
种族: 画布粘贴测试
</char_info>`;
  await pasted.fill(block);
  await studio.locator('.canvas').getByText(/画布粘贴测试/u).first().waitFor();
  await web.locator('.viewer-preview-trigger').click();
  assert.equal(await web.locator('.profile-editor-viewer-preview-source textarea').inputValue(), block);
  await press('Escape');
  await studio.locator('.canvas-input select').selectOption('sample');
  await studio.locator('.canvas-input button').click();
  await media.waitFor();
  const zoom = studio.getByRole('slider', { name: '缩放' });
  await studio.getByRole('button', { name: '完整显示' }).click();
  await studio.locator('[data-frame-base]').waitFor();
  assert.equal(await media.evaluate(el => getComputedStyle(el).objectFit), 'contain');
  await studio.getByRole('button', { name: '填满画面' }).click();
  await zoom.fill('1.5');
  const scaleOf = () => media.evaluate(el => getComputedStyle(el).scale);
  assert.equal(await scaleOf(), '1.5');
  const box = await media.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 40, box.y + box.height / 3 - 38, { steps: 6 });
  await page.mouse.up();
  assert.ok(Number(await studio.getByRole('slider', { name: '水平位置' }).inputValue()) > 50);
  await studio.getByRole('button', { name: '手机', exact: true }).click();
  assert.equal(await zoom.inputValue(), '1.5');
  await zoom.fill('1.8');
  await studio.locator('[data-frame-mobile]').waitFor();
  assert.equal(await scaleOf(), '1.8');
  await studio.getByRole('button', { name: '电脑', exact: true }).click();
  assert.equal(await zoom.inputValue(), '1.5');
  const title = studio.locator('.nameplate strong').first();
  const titleBox = await title.boundingBox();
  await page.mouse.click(titleBox.x + titleBox.width / 2, titleBox.y + titleBox.height / 2);
  await focused(requiredName);
  await studio.getByPlaceholder('例如：东方龙裔').fill('画布测试种族');
  await studio.locator('.canvas').getByText(/画布测试种族/u).first().waitFor();
  const quote = studio.locator('.presentation-editor-panel textarea').first();
  await quote.fill('构图测试台词');
  await studio.locator('.canvas').getByText('构图测试台词', { exact: true }).first().click();
  await focused(quote);
  await web.locator('[data-panel=framing]').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await studio.getByRole('button', { name: '手机', exact: true }).click();
  assert.ok(await studio.evaluate(el => el.scrollWidth <= el.clientWidth));
  await studio.getByRole('button', { name: '跟随电脑' }).click();
  assert.equal(await zoom.inputValue(), '1.5');
  await studio.locator('[data-panel=appearance]').click();
  await page.setViewportSize({ width: 2560, height: 1215 });
  await web.locator('[data-panel=framing]').click();
  assert.equal(await zoom.inputValue(), '1.5');
  await studio.getByRole('button', { name: '电脑', exact: true }).click();
  await studio.getByRole('button', { name: '重置' }).click();
  assert.equal(await zoom.inputValue(), '1');
  await web.locator('[data-panel=gallery]').click();
  await first.locator('.source-toggle').click();
  const backup = first.locator('input[type=url]').nth(1);
  await focused(backup);
  await first.locator('.add-source-button').click();
  await first.locator('input[type=url]').nth(2).fill('https://example.com/backup.webp');
  await first.locator('.source-toggle').click();
  assert.match(await first.locator('.source-toggle').innerText(), /备用地址 \(1\)/u);
  assert.equal(await first.locator('input[type=url]').count(), 1);
  for (const file of ['two', 'three']) {
    await web.locator('.add-image-button').click();
    await cards.last().locator('input[type=url]').fill(`https://example.com/${file}.webp`);
  }
  await cards.last().locator('.drag-grip').dragTo(first);
  assert.equal(await first.locator('input[type=url]').inputValue(), 'https://example.com/three.webp');
  await first.locator('.image-preview').dragTo(cards.last());
  await first.locator('.source-toggle').click();
  assert.equal(await backup.inputValue(), 'https://example.com/backup.webp');
  // A switched chat must not receive a draft opened for another conversation.
  await page.evaluate(() => { window.SillyTavern.getCurrentChatId = () => 'another'; });
  await web.locator('.save-bar .primary-button').click();
  await web.getByText(/聊天或保存位置已切换/u).waitFor();
  await page.evaluate(() => {
    window.SillyTavern.getCurrentChatId = () => 'qa';
    window.updateWorldbookWith = async (name, update) => {
      window.savedBook = name;
      window.savedItems = update(await window.getWorldbook(name));
      return window.savedItems;
    };
  });
  page.once('dialog', prompt => prompt.accept());
  await web.locator('.save-bar .primary-button').click();
  await web.locator('.save-feedback .success').waitFor();
  assert.equal(await page.evaluate(() => window.savedBook), '测试');
  assert.match(await page.evaluate(() => window.savedItems[0].content), /构图测试台词/u);
  await web.locator('.header-back-button').click();
  await page.setViewportSize({ width: 1560, height: 920 });

  // Model ST's local variable APIs and run the managed EJS generated by the host.
  await page.evaluate(() => {
    const chat = {};
    const book = [];
    const original = window.getVariables;
    window.getVariables = options => options.type === 'chat' ? chat : original(options);
    window.getChatWorldbookName = () => '聊天测试';
    window.getWorldbook = async name => name === '聊天测试' ? book : [];
    window.createWorldbookEntries = async (name, items) => {
      if (name !== '聊天测试') throw new Error('Wrong book');
      book.push({ ...items[0], uid: 8 });
    };
    window.EjsTemplate = {
      prepareContext: async () => ({}),
      evalTemplate: async code => {
        const body = code.slice(code.indexOf('<%_') + 3, code.indexOf('_%>'));
        new Function('getLocalVar', 'setLocalVar', body)(key => window._.get(chat, key), (key, value) => window._.set(chat, key, value));
      },
      saveVariables: async () => {},
    };
    window.CharInfo.openProfileEditor({ initialCharacterName: '伊莉丝', imgbedSite: 'staging' });
  });
  await editor.locator('.mode-choice-card.pro').click();
  await web.locator('[data-panel=profile]').click({ timeout: 20000 });
  await quote.fill('当前聊天回写测试');
  await web.locator('[data-panel=gallery]').click();
  const albumId = '12345678-1234-4234-8234-123456789abc';
  const galleryUrl = 'https://imgbed-staging.uika.cc.cd/api/public/album-gallery/' + albumId;
  const clip = process.env.CHARINFO_PICKER_VIDEO_DIR;
  const kept = clip ? 'kept.webm' : 'kept.png';
  const keptUrl = 'https://example.com/' + kept;
  const payload = clip ? await readFile(path.join(clip, 'sample.webm')) :
    Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  const mimeType = clip ? 'video/webm' : 'image/png';
  await page.route(keptUrl, route => route.fulfill({ body: payload, contentType: mimeType }));
  await page.route(galleryUrl + '**', route => route.fulfill({ json: {
    format: 'char-info-gallery-pack', version: 1, packId: albumId, profileId: albumId, characterName: '伊莉丝',
    avatarThumbnail: null, libraryThumbnail: null, gallery: [{ title: kept, sources: [keptUrl] }],
  } }));
  await page.route('https://imgbed-staging.uika.cc.cd/charinfo-upload/**', route => route.fulfill({
    contentType: 'text/html', body: `<script>
      window.saved = [];
      onmessage = ({data:d,source,origin}) => {
        const reply = (type, fields={}) => source.postMessage({protocol:d.protocol,version:1,connectionId:d.connectionId,type,...fields},origin);
        if(d.type==='bridge.hello') reply('bridge.ready');
        if(d.type==='auth.status') reply('auth.connected',{requestId:d.requestId,sessionId:'qa',accountName:'QA',accountId:'member'});
        if(d.type==='gallery.save') {
          window.saved.push(d.files.map(f=>f.file.name));
          reply('gallery.saved',{requestId:d.requestId,sessionId:'qa',characterName:d.characterName,albumId:'${albumId}',
            remoteGalleryUrl:'${galleryUrl}',items:[{id:'kept',title:'${kept}',kind:'${clip ? 'video' : 'image'}',url:'${keptUrl}'}]});
        }
      };
    </script>`,
  }));
  await web.locator('.source-choice').nth(1).click();
  await web.locator('.upload-connected-dot').waitFor();
  const bridge = page.frames().find(f => f.url().includes('/charinfo-upload/?'));
  await web.locator('.upload-file-picker input').setInputFiles([kept, 'unused.' + kept.split('.')[1]].map(name => ({ name, mimeType, buffer: payload })));
  await web.locator(clip ? '.canvas video[src^="blob:"]' : '.canvas img[src^="blob:"]').first().waitFor();
  await web.locator('[data-panel=framing]').click();
  await web.locator('.properties input[type=range]').first().fill('1.42');
  await web.locator('.properties input[type=range]').nth(1).fill('32');
  await web.locator('[data-panel=gallery]').click();
  await web.getByRole('button', { name: '取消待上传' }).last().click();
  page.once('dialog', prompt => prompt.dismiss());
  await web.locator('.save-bar .primary-button').click();
  await web.locator('.save-feedback .error').waitFor();
  assert.deepEqual(await bridge.evaluate(() => window.saved), []);
  page.once('dialog', prompt => prompt.accept());
  await web.locator('.save-bar .primary-button').click();
  await web.locator('.save-feedback .success').waitFor({timeout: 9000}).catch(async error => {
    throw new Error(JSON.stringify({feedback: await web.locator('.save-feedback').innerText(), panel: await web.locator('.upload-panel').innerText(), saved: await bridge.evaluate(() => window.saved)}) + error);
  });
  assert.deepEqual(await bridge.evaluate(() => window.saved), [[kept]]);
  const savedEntry = await page.evaluate(async () => (await window.getWorldbook('聊天测试'))[0].content);
  assert.ok(savedEntry.includes('1.42') && savedEntry.includes('32') && !savedEntry.includes('blob:'));
  assert.equal(await page.evaluate(() => window.getVariables({type: 'chat'}).char_info.profiles.伊莉丝.登场台词), '当前聊天回写测试');
  assert.match(await page.evaluate(async () => (await window.getWorldbook('聊天测试'))[0].content), /当前聊天回写测试/u);
  await page.evaluate(() => window.CharInfo.openProfileEditor({}));

  // A first-time user can type a name immediately, go back without losing edits, then switch to upload.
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
  await editor.getByRole('radio', { name: '上传本地图片' }).check();
  await editor.locator('.flash-picture-step .upload-panel').waitFor();
  assert.equal(await editor.locator('.flash-step-count').textContent(), '第 2 步，共 3 步');
  await editor.getByRole('radio', { name: '粘贴图片直链' }).check();
  assert.equal(await url.inputValue(), 'https://example.com/portrait.webp');
  assert.equal(await editor.getByPlaceholder('例如：本名').inputValue(), '昵称');
  assert.deepEqual(errors, []);
});


test('手机独立网页保存、重开、导出与导入档案', async t => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.abort());
  await serveEditor(page);
  await page.goto('https://imgbed.uika.cc.cd/editor/');
  const byName = name => page.getByRole('button', { name, exact: true });
  const name = page.locator('#profile-fields input[required]').first();
  await name.fill('雪夜');
  const handle = page.locator('.splitter');
  const box = await handle.boundingBox();
  await page.mouse.move(box.x + 80, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 80, box.y + 90, { steps: 4 });
  await page.mouse.up();
  assert.ok(Number(await handle.getAttribute('aria-valuenow')) > 43);
  await byName('图库').tap();
  await page.locator('.gallery-card input[type=url]').first().fill('https://example.com/winter.png');
  await byName('保存到本机').tap();
  await page.locator('.save-feedback .success').waitFor();
  await page.reload();
  await byName('文件').tap();
  await byName('雪夜').tap();
  assert.equal(await name.inputValue(), '雪夜');
  await byName('文件').tap();
  const download = page.waitForEvent('download');
  await byName('导出 JSON').tap();
  const buffer = await readFile(await (await download).path());
  assert.equal(JSON.parse(buffer.toString()).profile.gallery[0].sources[0], 'https://example.com/winter.png');
  await byName('文件').tap();
  await byName('＋ 新建角色').tap();
  await byName('文件').tap();
  const chooser = page.waitForEvent('filechooser');
  await byName('导入档案').tap();
  await (await chooser).setFiles({ name: 'winter.json', mimeType: 'application/json', buffer });
  await page.locator('.file-dialog').waitFor({ state: 'hidden' });
  assert.equal(await name.inputValue(), '雪夜');
  assert.deepEqual(errors, []);
});

test('new role preview settles at fractional fit scales', async t => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 2512, height: 1274 } });
  await page.route('**/*', route => route.abort());
  await serveEditor(page);
  await page.goto('https://imgbed.uika.cc.cd/editor/');
  await page.getByRole('button', { name: '新建角色', exact: true }).click();
  const boxes = await page.locator('.canvas').evaluate(async canvas => {
    await document.fonts.ready;
    const frames = [];
    for (let i = 0; i < 30; i++) {
      await new Promise(requestAnimationFrame);
      const { x, y, width, height } = canvas.getBoundingClientRect();
      if (i >= 6) frames.push([x, y, width, height]);
    }
    return frames;
  });
  assert.ok(boxes[0][3] > 0);
  for (const box of boxes) assert.deepEqual(box, boxes[0]);
});
