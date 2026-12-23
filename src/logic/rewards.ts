/**
 * 퀴즈를 끝냈을 때: 오답노트 갱신, 점수 저장, 크레딧 보상, 연속 학습일.
 * 정책(설정 › 크레딧·결제 정책): 퀴즈 완료 +1(하루 10회), 연속 3·7·30일 +2·+3·+10.
 */
import type { AppState, Q } from '../core/types';

export type AnswerLog = { q: Q; ok: boolean; my: string };
export type Bonus = [string, number];

export const QUIZ_BONUS_PER_DAY = 10;
export const STREAK_BONUS: Record<number, number> = { 3: 2, 7: 3, 30: 10 };

export function credit(d: AppState, a: number, r: string) {
  d.credits = Math.max(0, d.credits + a);
  d.log.unshift({ a, r, at: Date.now() });
  d.log = d.log.slice(0, 50);
}

function sameQ(a: Q, b: Q) {
  if (a.id && b.id && a.id === b.id) return true;
  return (a.prompt ?? '') === (b.prompt ?? '') && (a.stem ?? '') === (b.stem ?? '') && (a.passage ?? '') === (b.passage ?? '');
}

export function applyQuizResult(
  d: AppState,
  opts: { log: AnswerLog[]; setId: string; retry: boolean; today: string; yesterday: string },
): { score: number; bonus: Bonus[] } {
  const { log, setId, retry, today, yesterday } = opts;
  const now = Date.now();

  for (const x of log) {
    const i = d.wrong.findIndex((w) => sameQ(w.q, x.q));
    if (!x.ok) {
      if (i >= 0) {
        d.wrong[i].n++;
        d.wrong[i].my = x.my;
        d.wrong[i].at = now;
      } else d.wrong.unshift({ q: x.q, my: x.my, n: 1, at: now });
    } else if (retry && i >= 0) {
      d.wrong.splice(i, 1); // 다시 풀어서 맞히면 오답노트에서 빠진다
    }
  }

  const correct = log.filter((x) => x.ok).length;
  const score = log.length ? Math.round((correct / log.length) * 100) : 0;
  if (!retry) {
    const set = d.sets.find((s) => s.id === setId);
    if (set) set.score = score;
    const ws = d.wsets.find((s) => s.id === setId);
    if (ws) ws.score = score;
  }

  const bonus: Bonus[] = [];
  if (d.bonusDay !== today) {
    d.bonusDay = today;
    d.quizBonus = 0;
  }
  if (d.quizBonus < QUIZ_BONUS_PER_DAY) {
    d.quizBonus++;
    credit(d, 1, '퀴즈 완료');
    bonus.push(['학습 완료', 1]);
  }
  if (d.streakDay !== today) {
    d.streak = d.streakDay === yesterday ? d.streak + 1 : 1;
    d.streakDay = today;
    const m = STREAK_BONUS[d.streak];
    if (m) {
      credit(d, m, `연속 ${d.streak}일`);
      bonus.push([`연속 ${d.streak}일`, m]);
    }
  }
  return { score, bonus };
}

/** 오늘 이전에 끊긴 연속 기록은 0으로 보여 준다 */
export function visibleStreak(d: AppState, today: string, yesterday: string): number {
  return d.streakDay === today || d.streakDay === yesterday ? d.streak : 0;
}
