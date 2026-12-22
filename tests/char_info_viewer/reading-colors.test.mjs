import assert from 'node:assert/strict';
import test from 'node:test';
import { contrastRatio, readingColors } from '../../src/char_info_shared/readingColors.ts';

test('白纸保持白色，符合正文对比度时保留指定色', () => {
  assert.equal(contrastRatio('#000000', '#FFFFFF'), 21);
  assert.equal(contrastRatio('#777777', '#777777'), 1);
  assert.equal(readingColors('#FFFFFF', '#22448A').ink, '#22448A');
  assert.equal(readingColors('#FFFFFF', '#FFFFFF').style['--pf-background'], '#FFFFFF');
  assert.notEqual(readingColors('#FFFFFF', '#FFFFFF').ink, '#FFFFFF');
});

test('全部灰阶、饱和背景和同色文字的正文、装饰及资源值均达到 4.5:1', () => {
  const grays = Array.from({length:256}, (_, i) => '#' + i.toString(16).padStart(2,'0').repeat(3));
  for (const bg of [...grays, '#FF00FF', '#FFFF00', '#0000FF', '#00FF00', '#FF0000', '#008888']) {
    for (const tone of [undefined, bg, '#FA6588', '#222222', '#FFFFFF']) {
      const palette=readingColors(bg,tone,tone);
      for (const [key,value] of Object.entries(palette.style)) {
        if (key !== '--pf-background') assert.ok(contrastRatio(bg,value) >= 4.5, `${bg}, ${key}, ${value}`);
      }
    }
  }
});
