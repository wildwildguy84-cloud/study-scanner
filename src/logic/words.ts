/**
 * 단어장: 글자 인식 결과에서 "영어 단어 + 뜻" 쌍을 뽑고, 단어 퀴즈를 만든다.
 */
import type { Q, Word } from '../core/types';

const HANGUL = /[가-힣]/;

/**
 * 한 줄에 "apple 사과", "apple - 사과", "1. apple : 사과" 처럼 영어와 한글이 같이 있으면 한 쌍.
 * 영어만 있는 줄 다음 줄이 한글만이면 그 둘을 한 쌍으로 묶는다.
 */
export function parseWordLines(lines: string[]): Word[] {
  const out: Word[] = [];
  const clean = lines
    .map((l) => l.replace(/^\s*(\d{1,3}[.)]|[-•·▪■□☐✓✔]|\(\d{1,3}\))\s*/, '').trim())
    .filter((l) => l.length > 0);
  for (let i = 0; i < clean.length; i++) {
    const line = clean[i];
    const k = line.search(HANGUL);
    if (k > 0) {
      // 영어 부분 끝의 기호 중 ~ ( [ 는 뜻 쪽에 붙인다 ("be interested in ~에 관심이 있다")
      const m = line.slice(0, k).match(/^(.*[a-zA-Z.'’)])([^a-zA-Z]*)$/);
      if (!m) continue;
      const term = m[1].trim();
      const carry = m[2].replace(/[\s:=\-–—|/]/g, '');
      const mean = (carry + line.slice(k)).trim();
      if (/[a-zA-Z]/.test(term) && mean) out.push({ term, mean });
      continue;
    }
    if (k < 0 && /^[a-zA-Z][a-zA-Z\s'’.~-]*$/.test(line)) {
      const next = clean[i + 1];
      if (next && next.search(HANGUL) === 0) {
        out.push({ term: line.trim(), mean: next.trim() });
        i++;
      }
    }
  }
  // 같은 단어가 두 번 나오면 하나만
  const seen = new Set<string>();
  return out.filter((w) => {
    const key = w.term.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** 예문에서 단어(복수형·과거형 포함)를 빈칸으로 */
export function blankOut(sentence: string, term: string): string {
  const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return sentence.replace(new RegExp(`\\b${esc}[a-z]*`, 'gi'), '_____');
}

function shuffle<T>(a: T[], rnd = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** 뜻을 보고 단어 맞히기. 객관식은 단어가 4개 이상일 때만 (보기 4개) */
export function buildWordQuiz(words: Word[], mode: 'mc' | 'short', rnd = Math.random): Q[] {
  const mc = mode === 'mc' && words.length >= 4;
  return shuffle(words, rnd).map((w, i) => {
    const ex = w.ex?.find((e) => e.toLowerCase().includes(w.term.toLowerCase()));
    const base = {
      id: `wq${i}-${w.term}`,
      word: true,
      stem: w.mean,
      // 예문이 있으면 단어 자리를 빈칸으로 바꿔 힌트로 보여 준다
      prompt: ex ? blankOut(ex, w.term) : '',
      emoji: w.emoji,
      expl: ex ? `${w.term} = ${w.mean}\n예) ${ex}` : `${w.term} = ${w.mean}`,
    };
    if (!mc) return { ...base, type: 'short' as const, answer: w.term };
    const others = shuffle(words.filter((x) => x !== w), rnd).slice(0, 3).map((x) => x.term);
    const choices = shuffle([w.term, ...others], rnd);
    return { ...base, type: 'mc' as const, choices, answer: choices.indexOf(w.term) };
  });
}
