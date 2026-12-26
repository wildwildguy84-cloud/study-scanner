import assert from 'node:assert/strict';
import { bookFromPages, joinLines, looksLikeProse, paragraphs, sentences } from './book.ts';

assert.equal(joinLines(['He looked at the ex-', 'ample and', 'smiled .']), 'He looked at the example and smiled.');
assert.deepEqual(sentences('Mrs. Jewls smiled. "Hello!" said Louis. He left.'), ['Mrs. Jewls smiled.', '"Hello!" said Louis.', 'He left.']);
// 블록 순서를 따른다 (제목이 본문 줄 사이에 끼지 않게)
const lines = [
  { text: 'A Package for Mrs. Jewls', block: 0, frame: { left: 300, top: 50, width: 400, height: 30 } },
  { text: 'Louis, the yard teacher, frowned. There were', block: 1, frame: { left: 40, top: 120, width: 900, height: 30 } },
  { text: 'pencils and papers all over the yard.', block: 1, frame: { left: 40, top: 160, width: 900, height: 30 } },
  { text: '"How\'d all this junk get here?" he said.', block: 2, frame: { left: 40, top: 210, width: 900, height: 30 } },
  { text: '"I\'m not going to pick it up!"', block: 2, frame: { left: 40, top: 250, width: 700, height: 30 } },
  { text: '23', block: 3, frame: { left: 480, top: 900, width: 30, height: 20 } },
];
assert.deepEqual(paragraphs(lines), [
  'A Package for Mrs. Jewls',
  'Louis, the yard teacher, frowned. There were pencils and papers all over the yard.',
  '"How\'d all this junk get here?" he said. "I\'m not going to pick it up!"',
]);
const b = bookFromPages([lines]);
assert.equal(b.title, 'A Package for Mrs. Jewls');
assert.equal(b.s.length, 4);
assert.equal(b.s[0], 'Louis, the yard teacher, frowned.');
// 시험지는 책으로 보지 않는다
const exam = Array.from({ length: 6 }, (_, i) => ({ text: `${i + 1}. Which of the following is true about the story we just read in class today?` }));
assert.equal(looksLikeProse([exam]), false);
const prose = Array.from({ length: 8 }, (_, i) => ({ text: `Line ${i} of a long story. The children laughed and ran across the yard again.`, block: 0 }));
assert.equal(looksLikeProse([prose]), true);
console.log('책 페이지 테스트 통과');
