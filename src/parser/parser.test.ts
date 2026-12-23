/**
 * 파서 테스트 — 휴대폰 없이 컴퓨터에서 실행:
 *   node src/parser/parser.test.ts
 * (Node 22.18 이상. 그보다 낮으면 node --experimental-strip-types ...)
 */
import assert from 'node:assert/strict';
import { parseExam, splitChoices, parseAnswerKey, orderLines, isNoiseLine, type OcrLine } from './parser.ts';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`✔ ${name}`);
  } catch (e) {
    console.error(`✘ ${name}`);
    throw e;
  }
}

const L = (text: string, left?: number, top?: number, width = 300, height = 20): OcrLine =>
  left === undefined ? { text } : { text, frame: { left, top: top!, width, height } };

test('보기 한 줄에 여러 개', () => {
  const r = splitChoices('3+4는?\n① 5 ② 6 ③ 7 ④ 8 ⑤ 9');
  assert.equal(r.stem, '3+4는?');
  assert.deepEqual(r.choices, ['5', '6', '7', '8', '9']);
});

test('(1)~(4) 보기', () => {
  const r = splitChoices('옳은 것은?\n(1) 사과\n(2) 배\n(3) 감\n(4) 귤');
  assert.deepEqual(r.choices, ['사과', '배', '감', '귤']);
});

test('정답표', () => {
  const m = parseAnswerKey('1 ③ 2 ① 3. ⑤ 4) 2');
  assert.deepEqual([...m.entries()], [[1, 3], [2, 1], [3, 5], [4, 2]]);
});

test('잡음 줄', () => {
  assert.ok(isNoiseLine('V'));
  assert.ok(isNoiseLine('- 3 -'));
  assert.ok(isNoiseLine('---'));
  assert.ok(!isNoiseLine('①'));
  assert.ok(!isNoiseLine('다'));
});

test('1단 시험지 전체', () => {
  const r = parseExam([
    L('2학기 중간고사 수학'),
    L('1. 다음 중 소수인 것은?'),
    L('① 4 ② 6 ③ 7 ④ 9 ⑤ 10'),
    L('2. 다음 글을 읽고'),
    L('철수는 사과 3개를 샀다.'),
    L('영희는 사과 2개를 샀다.'),
    L('두 사람이 산 사과는 모두 몇 개인가?'),
    L('① 4개'),
    L('② 5개'),
    L('③ 6개'),
    L('④ 7개'),
    L('⑤ 8개'),
    L('3. 아래 그래프에서 기울기를 구하시오.'),
    L('V'),
    L('[정답] 1 ③ 2 ②'),
  ]);
  assert.equal(r.questions.length, 3);
  const [q1, q2, q3] = r.questions;
  assert.equal(q1.question, '다음 중 소수인 것은?');
  assert.deepEqual(q1.choices, ['4', '6', '7', '9', '10']);
  assert.equal(q1.answer, 3);
  assert.equal(q2.question, '두 사람이 산 사과는 모두 몇 개인가?');
  assert.ok(q2.passage.includes('철수는 사과 3개를 샀다.'));
  assert.equal(q2.choices.length, 5);
  assert.equal(q2.answer, 2);
  assert.equal(q3.choices.length, 0);
  assert.equal(q3.needsFigure, true);
  assert.ok(r.confidence >= 0.6, `confidence ${r.confidence}`);
});

test('본문 속 숫자는 문항 번호로 보지 않음', () => {
  const r = parseExam([
    L('1. 다음을 계산하시오.'),
    L('2.5 + 3.5'),
    L('5. 이건 번호가 튀어서 문항이 아님'),
    L('2. 다음 중 짝수는?'),
    L('① 1 ② 2 ③ 3 ④ 5 ⑤ 7'),
  ]);
  assert.deepEqual(
    r.questions.map((q) => q.number),
    [1, 2],
  );
});

test('2단 편집 정렬', () => {
  // 폭 1000 페이지: 제목(넓음) → 왼쪽 단 1·2번, 오른쪽 단 3·4번
  const lines: OcrLine[] = [
    L('3. 오른쪽 첫 문항 것은?', 520, 100, 400),
    L('1. 왼쪽 첫 문항 것은?', 20, 100, 400),
    L('① 가 ② 나 ③ 다 ④ 라', 520, 130, 400),
    L('① 가 ② 나 ③ 다 ④ 라', 20, 130, 400),
    L('4. 오른쪽 둘째 문항 것은?', 520, 300, 400),
    L('2. 왼쪽 둘째 문항 것은?', 20, 300, 400),
    L('① 가 ② 나 ③ 다 ④ 라', 520, 330, 400),
    L('① 가 ② 나 ③ 다 ④ 라', 20, 330, 400),
    L('2026학년도 기말고사 과학', 20, 20, 960),
  ];
  const { columns } = orderLines(lines);
  assert.equal(columns, 2);
  const r = parseExam(lines);
  assert.deepEqual(
    r.questions.map((q) => q.number),
    [1, 2, 3, 4],
  );
  assert.ok(r.questions.every((q) => q.choices.length === 4));
});

test('뻔한 지시문 생략', () => {
  const r = parseExam([L('1. 다음 물음에 답하시오.'), L('물의 끓는점은 몇 도인가?'), L('① 0 ② 50 ③ 100 ④ 150 ⑤ 200')]);
  assert.equal(r.questions[0].question, '물의 끓는점은 몇 도인가?');
  assert.equal(r.questions[0].passage, '');
});

test('문항 없음 → 신뢰도 0', () => {
  const r = parseExam([L('그냥 메모'), L('아무 번호도 없음')]);
  assert.equal(r.questions.length, 0);
  assert.equal(r.confidence, 0);
});

test('숫자로 시작하는 문항 ("1. 3+4는?")', () => {
  const r = parseExam([L('1. 3+4는?'), L('① 5 ② 6 ③ 7 ④ 8 ⑤ 9'), L('2. 2.5와 1.5의 합은?'), L('① 3 ② 4 ③ 5 ④ 6')]);
  assert.deepEqual(r.questions.map((q) => q.number), [1, 2]);
  assert.equal(r.questions[0].question, '3+4는?');
  assert.equal(r.questions[0].choices.length, 5);
});

test('영어 시험지 a) b) c) d) 보기, 손글씨 동그라미로 망가진 보기 기호, 빠진 문항 번호', () => {
  const r = parseExam([
    L('Fiction Comprehension Quiz'),
    L("1. What is Junie B.'s baby brother's name?"), L('a) Olive'), L('b) Ollie'), L('c) Beatrice'), L('d) Jones'),
    L('2. Why did Junie B. think that Grace was sick over the phone call?'), L('a) She could hear coughing.'), L('(b The voice sounded different.'), L('c) She said she was sick.'), L('d) It was very cold that day.'),
    L('4. Junie B. wore a cape because Grandma Miller gave it to her.'), L('a) True'), L('b) False'),
  ]);
  assert.equal(r.questions[0].choices.length, 4);
  assert.equal(r.questions[0].choices[1], 'Ollie');
  assert.equal(r.questions[0].question, "What is Junie B.'s baby brother's name?");
  assert.deepEqual(r.questions[1].choices, ['She could hear coughing.', 'The voice sounded different.', 'She said she was sick.', 'It was very cold that day.']);
  assert.deepEqual(r.questions.map((q) => q.number), [1, 2, 4]);
  assert.deepEqual(r.questions[2].choices, ['True', 'False']);
  assert.ok(r.warnings.includes('3번 문항을 찾지 못했어요'));
});

test('보기 기호를 아예 못 읽으면 빈 자리로 두기', () => {
  const r = splitChoices('Q?\na) one\nc) three\nd) four');
  assert.deepEqual(r.choices, ['one', '', 'three', 'four']);
});

test('ⓐ~ⓓ 동그라미 영문 보기', () => {
  const r = splitChoices('Pick one.\nⓐ cat\nⓑ dog\nⓒ fish');
  assert.deepEqual(r.choices, ['cat', 'dog', 'fish']);
});

console.log(`\n${passed}개 통과`);
