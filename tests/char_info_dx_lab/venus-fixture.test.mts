import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

import { dxLabFixtures, dxLabThemes } from '../../src/char_info_dx_lab/fixtures.ts';

const require = createRequire(import.meta.url);
const { buildDivinitySections } =
  require('../../src/char_info_viewer/components/illustrated/default/divinitySections.ts') as typeof import('../../src/char_info_viewer/components/illustrated/default/divinitySections.ts');
const { buildCharacterViewModel } =
  require('../../src/char_info_viewer/services/characterViewModel.ts') as typeof import('../../src/char_info_viewer/services/characterViewModel.ts');
const { resolveCharacterVisualPreview } =
  require('../../src/char_info_viewer/services/themeService.ts') as typeof import('../../src/char_info_viewer/services/themeService.ts');

test('Venus 示例通过正式预览链路提供立绘与完整剧场法则', () => {
  assert.ok(dxLabThemes.some(theme => theme.id === 'venus'));
  const fixture = dxLabFixtures.find(candidate => candidate.id === 'venus-full');
  assert.ok(fixture?.visualConfig);

  const resolved = resolveCharacterVisualPreview(fixture.data, String(fixture.data.姓名), fixture.visualConfig);
  const vm = buildCharacterViewModel(resolved);

  assert.equal(vm.layoutKind, 'special_npc');
  assert.equal(vm.nameText, '维纳丝·珀菈·索伦蒂斯');
  assert.equal(vm.imageUrl, fixture.portraitSources[0]);
  assert.ok(vm.skills.length > 0);
  assert.ok(vm.equipments.length > 0);
  assert.equal(vm.divinityGodTitle, '至高的阿芙罗黛蒂');

  const law = buildDivinitySections(vm).find(section => section.kind === '法则');
  assert.ok(law);
  assert.equal(law.title, '煌海梦幻大剧场');
  assert.ok(law.details?.some(detail => detail.label.includes('被动') && detail.body.includes('存在抹除')));
  assert.ok(law.details?.some(detail => detail.label.includes('主动') && detail.body.includes('观众欢呼声')));
  assert.ok(law.details?.some(detail => detail.body.includes('彩色泡沫')));
});
