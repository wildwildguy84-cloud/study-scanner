/**
 * 시험지 파서 결과 → 앱 문항. 정답표가 없으면 정답은 비워 두고 검토 화면에서 고른다.
 */
import type { Q } from '../core/types';
import type { Question } from '../parser/parser';

/** 손으로 쓴 객관식 답 "③", "3", "(3)" → 보기 번호(0부터) */
function handChoice(hand: string, n: number): number | null {
  const c = '①②③④⑤'.indexOf(hand.trim().charAt(0));
  if (c >= 0 && c < n) return c;
  const m = hand.match(/^\(?([1-5])\)?$/);
  if (m && Number(m[1]) <= n) return Number(m[1]) - 1;
  return null;
}

export function fromParsed(questions: Question[], idPrefix = 'q'): Q[] {
  return questions.map((p, i) => {
    const isMc = p.choices.length >= 2;
    const q: Q = {
      id: `${idPrefix}${i}`,
      type: isMc ? 'mc' : 'short',
      no: p.number,
      passage: p.passage || undefined,
      prompt: p.question,
      choices: isMc ? p.choices : undefined,
      answer: isMc ? (p.answer != null ? p.answer - 1 : null) : '',
      needsFigure: p.needsFigure || undefined,
    };
    // 연필로 쓴 답이 있으면 정답으로 넣는다 (인쇄된 문장 = 문제, 손글씨 = 답)
    const hand = p.handAnswer?.trim();
    if (hand) {
      if (isMc) {
        const k = handChoice(hand, p.choices.length);
        if (k != null && q.answer == null) q.answer = k;
      } else {
        q.answer = hand;
        // "6. I have been ____" 처럼 문장 뒤를 채우는 문제는 빈칸을 붙여 보여 준다
        if (q.prompt && !/_{2,}/.test(q.prompt) && !/[?？]$/.test(q.prompt.trim())) q.prompt = `${q.prompt.trim()} ____`;
      }
    }
    // 빈칸(____)이 있는 문장은 stem 으로 옮겨 밑줄로 보여 준다
    if (/_{2,}/.test(q.prompt) && !q.stem) {
      q.stem = q.prompt;
      q.prompt = '';
    }
    return q;
  });
}
