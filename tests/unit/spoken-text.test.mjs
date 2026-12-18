// 人声句段字数统计：标点、空白和连接符号不计入朗读长度。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countChars } from '../../plugin/engine/core/spoken-text.mjs';

test('中文标点与空白不计字数', () => {
  assert.equal(countChars('悟空，向前。'), 4);
  assert.equal(countChars(' 悟空\n向前\t'), 4);
  assert.equal(countChars('“悟空”——《向前》！'), 4);
});

test('字母数字计入字数，连接与间隔符号不计', () => {
  assert.equal(countChars('GPT-6.3'), 5);
  assert.equal(countChars('1,000 次'), 5);
  assert.equal(countChars('abc def'), 6);
});

test('空输入为 0', () => {
  assert.equal(countChars(''), 0);
  assert.equal(countChars(null), 0);
  assert.equal(countChars('，。！？ \n'), 0);
});
