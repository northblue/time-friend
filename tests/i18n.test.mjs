import test from 'node:test';
import assert from 'node:assert/strict';
import { translator, messages } from '../src/lib/i18n/messages.ts';
test('English source and Chinese translations interpolate progress without translating user content', () => {
  assert.equal(translator('en')('{done} of {total} milestones complete', {done: 1, total: 3}), '1 of 3 milestones complete');
  assert.equal(translator('zh')('{done} of {total} milestones complete', {done: 1, total: 3}), '已完成 1 / 3 个子任务');
  assert.equal(translator('zh')('Vision Friend'), 'Vision Friend');
});
test('translation placeholders match the English source', () => {
  const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
  for (const [source, translated] of Object.entries(messages)) assert.deepEqual(placeholders(translated), placeholders(source), source);
});
