/**
 * 채점: 주관식·말하기는 대소문자·띄어쓰기·문장부호를 따지지 않는다.
 */
import type { Q } from '../core/types';

export function norm(s: string): string {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[.,!?;:"()[\]\-–—_/~·]/g, ' ')
    .replace(/[−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 숫자 답은 −2 와 -2, 2.0 과 2 를 같게 본다. 부호는 따진다 */
const NUM = /^[-−–]?\d+(\.\d+)?$/;
function asNum(s: string): number | null {
  const x = s.replace(/\s/g, '').replace(/[−–]/g, '-');
  return NUM.test(x) ? Number(x) : null;
}

export function checkText(q: Q, input: string): boolean {
  const answers = [String(q.answer ?? ''), ...(q.alts ?? [])].filter((a) => a.trim().length > 0);
  const n = asNum(input);
  return answers.some((a) => {
    const m = asNum(a);
    if (m !== null && n !== null) return m === n;
    return norm(a) === norm(input);
  });
}

export function checkChoice(q: Q, index: number): boolean {
  return q.answer === index;
}

export const MK = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];

export function answerLabel(q: Q): string {
  if (q.type === 'mc' && typeof q.answer === 'number' && q.choices) return `${MK[q.answer] ?? q.answer + 1} ${q.choices[q.answer] ?? ''}`;
  return String(q.answer ?? '');
}

export function hasAnswer(q: Q): boolean {
  if (q.type === 'mc') return typeof q.answer === 'number' && !!q.choices && q.answer >= 0 && q.answer < q.choices.length;
  return typeof q.answer === 'string' && q.answer.trim().length > 0;
}
