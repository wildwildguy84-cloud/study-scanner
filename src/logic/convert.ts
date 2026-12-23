/**
 * 시험지 파서 결과 → 앱 문항. 정답표가 없으면 정답은 비워 두고 검토 화면에서 고른다.
 */
import type { Q } from '../core/types';
import type { Question } from '../parser/parser';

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
    // 빈칸(____)이 있는 문장은 stem 으로 옮겨 밑줄로 보여 준다
    if (/_{2,}/.test(q.prompt) && !q.stem) {
      q.stem = q.prompt;
      q.prompt = '';
    }
    return q;
  });
}
