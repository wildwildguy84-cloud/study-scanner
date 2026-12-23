/**
 * 앱 로직 테스트 — 휴대폰 없이 컴퓨터에서 실행:
 *   node src/logic/logic.test.ts
 */
import assert from 'node:assert/strict';
import { checkText, checkChoice, norm, hasAnswer, answerLabel } from './grading.ts';
import { parseWordLines, buildWordQuiz } from './words.ts';
import { applyQuizResult, visibleStreak } from './rewards.ts';
import { fromParsed } from './convert.ts';
import { daysBetween, prevDayKey, dDay } from './dates.ts';
import { parseExam } from '../parser/parser.ts';
import { offlineGenerate, sampleSets, sampleWordSet, STICKERS, BASIC_STICKERS } from '../data/samples.ts';
import type { AppState, Q } from '../core/types.ts';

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

const state = (): AppState => ({
  v: 1, deviceId: 'd', t: 'blue', credits: 10, pro: false, streak: 0, streakDay: '', bonusDay: '', quizBonus: 0,
  sets: sampleSets(), wsets: [sampleWordSet()], wrong: [], diary: {}, own: BASIC_STICKERS, log: [],
});
const short = (answer: string, alts?: string[]): Q => ({ id: 'a', type: 'short', prompt: 'p', answer, alts });

test('주관식: 대소문자·띄어쓰기·문장부호 무시', () => {
  assert.ok(checkText(short('She is the girl who I met yesterday'), 'she is the girl who i met yesterday.'));
  assert.ok(checkText(short('be interested in'), 'Be  interested-in'));
  assert.ok(!checkText(short('went'), 'go'));
});

test('주관식: 다른 정답과 숫자(−2, -2, 2.0)', () => {
  assert.ok(checkText(short('x', ['that']), 'That'));
  assert.ok(checkText(short('-2'), '−2'));
  assert.ok(checkText(short('2'), '2.0'));
  assert.ok(!checkText(short('-2'), '2'));
  assert.equal(norm('  A,b!  '), 'a b');
});

test('객관식 채점과 정답 표시', () => {
  const q: Q = { id: 'm', type: 'mc', prompt: 'p', choices: ['go', 'went'], answer: 1 };
  assert.ok(checkChoice(q, 1));
  assert.ok(!checkChoice(q, 0));
  assert.equal(answerLabel(q), '② went');
  assert.ok(hasAnswer(q));
  assert.ok(!hasAnswer({ ...q, answer: null }));
  assert.ok(!hasAnswer({ ...q, answer: 5 }));
  assert.ok(!hasAnswer(short('  ')));
});

test('단어장 줄 나누기: 한 줄·두 줄·번호·중복', () => {
  const w = parseWordLines(['1. apple 사과', '2) library : 도서관', 'be interested in ~에 관심이 있다', 'travel', '여행하다', 'Apple 사과', '단원 3', '- run - 달리다']);
  assert.deepEqual(w.map((x) => x.term), ['apple', 'library', 'be interested in', 'travel', 'run']);
  assert.deepEqual(w.map((x) => x.mean), ['사과', '도서관', '~에 관심이 있다', '여행하다', '달리다']);
});

test('단어 퀴즈: 객관식 보기 4개에 정답 포함, 4개 미만이면 주관식', () => {
  const words = sampleWordSet().words;
  const qs = buildWordQuiz(words, 'mc');
  assert.equal(qs.length, words.length);
  for (const q of qs) {
    assert.equal(q.type, 'mc');
    assert.equal(q.choices!.length, 4);
    assert.equal(new Set(q.choices).size, 4);
    const w = words.find((x) => x.mean === q.stem)!;
    assert.equal(q.choices![q.answer as number], w.term);
  }
  const few = buildWordQuiz(words.slice(0, 3), 'mc');
  assert.ok(few.every((q) => q.type === 'short'));
});

test('퀴즈 결과: 오답노트 추가, 점수, 크레딧 +1, 연속 1일', () => {
  const d = state();
  const qs = d.sets[0].qs;
  const r = applyQuizResult(d, {
    log: [{ q: qs[0], ok: true, my: 'went' }, { q: qs[1], ok: false, my: '1910년' }],
    setId: d.sets[0].id, retry: false, today: '2026-12-23', yesterday: '2026-12-22',
  });
  assert.equal(r.score, 50);
  assert.equal(d.sets[0].score, 50);
  assert.equal(d.wrong.length, 1);
  assert.equal(d.credits, 11);
  assert.equal(d.streak, 1);
  assert.deepEqual(r.bonus, [['학습 완료', 1]]);
});

test('오답 다시 풀기: 맞히면 빠지고 세트 점수는 그대로, 또 틀리면 횟수 증가', () => {
  const d = state();
  const [a, b] = d.sets[0].qs;
  applyQuizResult(d, { log: [{ q: a, ok: false, my: 'x' }, { q: b, ok: false, my: 'y' }], setId: d.sets[0].id, retry: false, today: '2026-12-23', yesterday: '2026-12-22' });
  assert.equal(d.wrong.length, 2);
  applyQuizResult(d, { log: [{ q: a, ok: true, my: 'went' }, { q: b, ok: false, my: 'z' }], setId: 'wrong', retry: true, today: '2026-12-23', yesterday: '2026-12-22' });
  assert.equal(d.wrong.length, 1);
  assert.equal(d.wrong[0].n, 2);
  assert.equal(d.sets[0].score, 0);
});

test('퀴즈 보상은 하루 10번까지, 다음 날 다시', () => {
  const d = state();
  for (let i = 0; i < 12; i++) applyQuizResult(d, { log: [{ q: short('a'), ok: true, my: 'a' }], setId: 'x', retry: false, today: '2026-12-23', yesterday: '2026-12-22' });
  assert.equal(d.credits, 20);
  applyQuizResult(d, { log: [{ q: short('a'), ok: true, my: 'a' }], setId: 'x', retry: false, today: '2026-12-24', yesterday: '2026-12-23' });
  assert.equal(d.credits, 21);
});

test('연속 학습: 3일째 +2, 끊기면 1부터, 지난 기록은 0으로 표시', () => {
  const d = state();
  const day = (today: string) => applyQuizResult(d, { log: [{ q: short('a'), ok: true, my: 'a' }], setId: 'x', retry: false, today, yesterday: prevDayKey(today) });
  day('2026-12-30');
  day('2026-12-31');
  const r = day('2027-01-01');
  assert.equal(d.streak, 3);
  assert.deepEqual(r.bonus, [['학습 완료', 1], ['연속 3일', 2]]);
  assert.equal(visibleStreak(d, '2027-01-03', '2027-01-02'), 0);
  day('2027-01-03');
  assert.equal(d.streak, 1);
});

test('시험지 파서 결과 → 앱 문항 (정답표 있으면 정답, 없으면 비움)', () => {
  const parsed = parseExam([
    { text: '1. 3+4는?' }, { text: '① 5 ② 6 ③ 7 ④ 8 ⑤ 9' },
    { text: '2. 다음 빈칸에 알맞은 말을 쓰시오.' }, { text: 'I ____ to school.' },
    { text: '정답' }, { text: '1. ③' },
  ]);
  const qs = fromParsed(parsed.questions);
  assert.equal(qs[0].type, 'mc');
  assert.equal(qs[0].answer, 2);
  assert.equal(qs[1].type, 'short');
  assert.equal(qs[1].answer, '');
  assert.ok(!hasAnswer(qs[1]));
});

test('날짜 계산과 D-day', () => {
  assert.equal(daysBetween('2026-12-23', '2027-01-02'), 10);
  assert.equal(prevDayKey('2027-01-01'), '2026-12-31');
  assert.equal(dDay(0), 'D-DAY');
  assert.equal(dDay(3), 'D-3');
});

test('예시 데이터: 스티커 36종, 기본 12종, 예시 문항 모두 정답 있음', () => {
  assert.equal(STICKERS.length, 36);
  assert.equal(BASIC_STICKERS.length, 12);
  assert.ok(sampleSets()[0].qs.every(hasAnswer));
  const g = offlineGenerate('수학 행렬', 10);
  assert.equal(g.length, 10);
  assert.ok(g.every(hasAnswer));
  assert.equal(new Set(g.map((q) => q.id)).size, 10);
});

console.log(`\n${passed}개 통과`);
