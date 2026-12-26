/** node src/listen/listen.test.ts */
import assert from 'node:assert/strict';
import { BOOKS, findEpisode } from './content.ts';
import { gloss, tokenize } from './gloss.ts';
import { addDays, collect, dueItems, grade, type WeakItem } from './weak.ts';

for (const b of BOOKS) for (const e of b.eps) {
  assert.equal(e.s.length, e.ko.length, `${e.key} 문장과 번역 개수`);
  assert.ok(e.s.length > 0, e.key);
  assert.ok(e.quiz.a < e.quiz.o.length, e.key);
}
assert.equal(findEpisode('pp:1')!.ep.s[0], 'Mr. Bennet replied that he had not.');
assert.equal(gloss('nightmares'), null);
assert.equal(gloss('Daughters')!.m, '딸들');
assert.equal(gloss('peeped')!.w, 'peeped');
assert.equal(gloss('daisies')!.w, 'daisy');
assert.deepEqual(tokenize('"Oh dear!"').filter((x) => x.word).map((x) => x.t), ['Oh', 'dear']);
assert.equal(addDays('2026-12-31', 1), '2027-01-01');

const L: Record<string, WeakItem> = {};
const d0 = '2026-12-26';
collect(L, { k: 'w:inn', en: 'inn', ko: '여관', why: '누른 단어' }, d0, 1);
collect(L, { k: 's:x', en: 'x', ko: '엑스', why: '번역해 본 문장' }, d0, 2);
assert.equal(dueItems(L, d0).length, 2);
grade(L['w:inn'], true, d0);
assert.equal(L['w:inn'].due, '2026-12-27');
grade(L['w:inn'], true, '2026-12-27');
assert.equal(L['w:inn'].due, '2026-12-30');
grade(L['w:inn'], false, '2026-12-30');
assert.equal(L['w:inn'].box, 0);
collect(L, { k: 'w:inn', en: 'inn', ko: '여관', why: '누른 단어' }, d0);
assert.equal(Object.keys(L).length, 2, '같은 단어는 하나만');
console.log('듣기 학습 테스트 통과');
