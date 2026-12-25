/**
 * 표로 된 영어 단어장 인식 (번호 | 그림 | 단어(품사) + 뜻풀이 | 예문)
 * 예) "Mr. Putter & Tabby … Vocabulary List" 처럼
 *   7 | [그림] | nightmare (n.)  / a very upsetting or frightening dream | - Watching horror movies …
 *
 * ML Kit 이 돌려준 줄의 위치(frame)로 칸을 나눈다. 외부 라이브러리 없이 Node 에서 바로 테스트한다.
 */
import type { OcrLine } from '../parser/parser';

type F = { left: number; top: number; width: number; height: number };
type L = { text: string; f: F };

export type VocabRow = { no: number; term: string; pos?: string; mean: string; ex: string[] };

const POS = /\(\s*(n|v|vt|vi|adj|adv|prep|conj|pron|int|phr|a|ad)\s*\.?\s*\)/i;
const NUM_ONLY = /^\s*(\d{1,3})\s*[.)]?\s*$/;
const BULLET = /^\s*[-–—•·]\s*/;
const HEADER = /(vocabulary|definition|sample\s*sentences?|example|meaning|^#$|단어|뜻|예문)/i;

const cx = (l: L) => l.f.left + l.f.width / 2;
const cy = (l: L) => l.f.top + l.f.height / 2;
const median = (a: number[]) => {
  const b = [...a].sort((x, y) => x - y);
  return b.length ? b[Math.floor(b.length / 2)] : 0;
};

/** 표 모양 단어장이면 행 목록, 아니면 null */
export function parseVocabTable(lines: OcrLine[]): VocabRow[] | null {
  const ls: L[] = lines.filter((l) => l.frame && l.text.trim()).map((l) => ({ text: l.text.trim(), f: l.frame! }));
  if (ls.length < 6) return null;

  // 1) 왼쪽 끝 번호 칸: 숫자만 있는 줄 중 가장 왼쪽 무리
  const nums = ls.filter((l) => NUM_ONLY.test(l.text));
  if (nums.length < 2) return null;
  const minLeft = Math.min(...nums.map((l) => l.f.left));
  const typH = median(ls.map((l) => l.f.height));
  const anchors = nums.filter((l) => l.f.left <= minLeft + typH * 4).sort((a, b) => cy(a) - cy(b));
  if (anchors.length < 2) return null;
  const numRight = Math.max(...anchors.map((l) => l.f.left + l.f.width));

  // 2) 품사가 붙은 단어 줄 → 단어 칸의 왼쪽 위치
  const posLines = ls.filter((l) => POS.test(l.text) && l.f.left > numRight);
  if (posLines.length < Math.max(2, Math.floor(anchors.length / 2))) return null;
  const wordLeft = median(posLines.map((l) => l.f.left));
  const wordRight = median(posLines.map((l) => l.f.left + l.f.width));

  // 3) 예문 칸: "-" 로 시작하는 줄의 왼쪽 위치 (없으면 단어 칸 오른쪽 전부)
  const bullets = ls.filter((l) => BULLET.test(l.text) && l.f.left > wordLeft + typH);
  const exLeft = bullets.length ? median(bullets.map((l) => l.f.left)) : Infinity;
  // 예문 칸 줄 바꿈으로 이어지는 줄도 비슷한 위치에서 시작한다. 이웃 쪽(펼친 책 오른쪽 면)은 버린다.
  const exMax = exLeft === Infinity ? Infinity : exLeft + typH * 4;

  // 4) 행 경계: 번호 줄 가운데 높이의 중간
  const ys = anchors.map(cy);
  const gap = median(ys.slice(1).map((y, i) => y - ys[i]));
  const rows: VocabRow[] = [];
  for (let i = 0; i < anchors.length; i++) {
    const top = i === 0 ? ys[0] - gap / 2 : (ys[i - 1] + ys[i]) / 2;
    const bottom = i === anchors.length - 1 ? ys[i] + gap / 2 : (ys[i] + ys[i + 1]) / 2;
    const inRow = ls.filter((l) => cy(l) >= top && cy(l) < bottom && !HEADER.test(l.text) && l !== anchors[i]);
    // 단어 칸: 단어 줄 왼쪽 근처에서 시작하고 예문 칸보다 왼쪽 (그림 속 글자·주소는 버린다)
    const vocab = inRow
      .filter((l) => l.f.left >= wordLeft - typH * 2.5 && (exLeft === Infinity ? true : cx(l) < exLeft - typH * 0.5))
      .filter((l) => !/^https?:|\.(com|net|kr)|tistory/i.test(l.text))
      .sort((a, b) => a.f.top - b.f.top || a.f.left - b.f.left);
    const exs = inRow
      .filter((l) => exLeft !== Infinity && l.f.left >= exLeft - typH * 1.5 && l.f.left <= exMax)
      .sort((a, b) => a.f.top - b.f.top || a.f.left - b.f.left);
    if (!vocab.length) continue;
    const wi = Math.max(0, vocab.findIndex((l) => POS.test(l.text)));
    const head = vocab[wi].text;
    const m = head.match(POS);
    const term = head.replace(POS, '').replace(/\s+/g, ' ').trim();
    const mean = vocab
      .filter((_, k) => k !== wi)
      .map((l) => l.text)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    // 예문: "-" 로 새 문장 시작, 그 밖의 줄은 앞 문장에 이어 붙인다
    const ex: string[] = [];
    for (const l of exs) {
      if (BULLET.test(l.text) || !ex.length) ex.push(l.text.replace(BULLET, '').trim());
      else ex[ex.length - 1] = `${ex[ex.length - 1]} ${l.text}`.replace(/\s+/g, ' ');
    }
    if (!term || !/[a-zA-Z]/.test(term)) continue;
    rows.push({ no: Number(anchors[i].text.match(/\d+/)![0]), term, pos: m ? `${m[1].toLowerCase()}.` : undefined, mean, ex: ex.filter(Boolean) });
  }
  void wordRight;
  return rows.length >= 2 ? rows : null;
}
