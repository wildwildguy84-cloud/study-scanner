/** node src/ocr/hand.test.ts — 연필 손글씨 나누기 */
import assert from 'node:assert/strict';
import { inkThreshold, splitHandwriting, type InkLine, type InkWord } from './hand.ts';
import { parseExam } from '../parser/parser.ts';
import { fromParsed } from '../logic/convert.ts';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✔ ${name}`);
}

const W = (text: string, left: number, top: number, ink: number, sat = 0.05): InkWord => ({ text, frame: { left, top, width: text.length * 14, height: 30 }, ink, sat });
const line = (ws: InkWord[]): InkLine => ({ text: ws.map((w) => w.text).join(' '), words: ws });
const P = 0.75; // 인쇄
const H = 0.38; // 연필

// 사용자가 보낸 영어 문장 완성 학습지(12/25)를 흉내: 인쇄된 앞부분 + 연필로 이어 쓴 답
const page: InkLine[] = [
  line([W('6.', 40, 100, P), W('I', 80, 100, P), W('have', 100, 100, P), W('been', 170, 100, P), W('through', 260, 96, H), W('a', 380, 96, H), W('lot', 400, 96, H)]),
  line([W('7.', 40, 180, P), W('My', 80, 180, P), W('dog', 130, 180, P), W('kept', 190, 180, P), W('barking', 270, 176, H), W('all', 390, 176, H), W('night', 430, 176, H)]),
  line([W('8.', 40, 260, P), W('I', 80, 260, P), W('hate', 100, 260, P), W('vegetables', 170, 260, P), W('such', 330, 260, P), W('as', 400, 260, P), W('bell', 440, 260, P), W('peppers,', 500, 260, P)]),
  line([W('broccolis,', 80, 300, P), W('and', 230, 300, P), W('carrots', 300, 298, H)]),
];

test('진하기 두 무리 나누기', () => {
  const all = page.flatMap((l) => l.words!);
  const thr = inkThreshold(all)!;
  assert.ok(thr > H && thr < P, `문턱값 ${thr}`);
});
test('한 무리면 손글씨 없음', () => {
  assert.equal(inkThreshold([W('a', 0, 0, 0.7), W('b', 0, 0, 0.72), W('c', 0, 0, 0.74), W('d', 0, 0, 0.69)]), null);
});
test('줄을 인쇄/손글씨로 쪼개고 문제·답 나누기', () => {
  const lines = splitHandwriting(page);
  assert.deepEqual(
    lines.map((l) => [l.text, !!l.hand]),
    [
      ['6. I have been', false],
      ['through a lot', true],
      ['7. My dog kept', false],
      ['barking all night', true],
      ['8. I hate vegetables such as bell peppers,', false],
      ['broccolis, and', false],
      ['carrots', true],
    ],
  );
  const r = parseExam(lines);
  assert.deepEqual(r.questions.map((q) => q.number), [6, 7, 8]);
  assert.equal(r.questions[0].question, 'I have been');
  assert.equal(r.questions[0].handAnswer, 'through a lot');
  assert.equal(r.questions[2].handAnswer, 'carrots');
  const qs = fromParsed(r.questions);
  assert.equal(qs[0].answer, 'through a lot');
  assert.equal(qs[0].stem, 'I have been ____');
  assert.ok(!String(qs[0].stem).includes('through'), '답이 문제에 섞이지 않음');
});
test('손글씨가 줄보다 조금 위에 있어도 같은 문항에 붙음', () => {
  const r = parseExam(splitHandwriting([line([W('9.', 40, 100, P), W('Alyssa', 80, 100, P), W('likes', 180, 100, P), W('to', 250, 100, P), W('plant', 290, 100, P), W('flowers', 370, 100, P), W('in', 480, 100, P), W('her', 520, 100, P), W('front', 570, 100, P), W('yard', 660, 88, H)]), line([W('10.', 40, 180, P), W('Every', 90, 180, P), W('summer', 170, 180, P), W('beach', 300, 176, H)])]));
  assert.equal(r.questions[0].handAnswer, 'yard');
  assert.equal(r.questions[1].handAnswer, 'beach');
});
test('단어 정보 없으면 예전 그대로', () => {
  assert.deepEqual(splitHandwriting([{ text: '1. 3+4는?' }]), [{ text: '1. 3+4는?', frame: undefined }]);
});
test('번호가 크게 건너뛰어도 다음 번호가 이어지면 문항', () => {
  const L = (t: string) => ({ text: t });
  const r = parseExam([L('3. She is happy.'), L('6. I have been'), L('7. My dog kept'), L('8. I hate')]);
  assert.deepEqual(r.questions.map((q) => q.number), [3, 6, 7, 8]);
});

console.log(`${passed}개 통과`);
