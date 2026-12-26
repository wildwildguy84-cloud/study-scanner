/**
 * 찍은 영어 책 페이지 → 문장 목록 (듣기 학습에서 읽어 주고 번역)
 * 시험지용 읽기 순서(위→아래 줄 맞추기)와 손글씨 나누기를 쓰지 않는다:
 * 책 사진은 종이가 휘고 그늘이 져서 인쇄 글자 일부를 손글씨로 잘못 떼어 내거나, 제목과 본문 줄이 섞였다 (테스트 앱 8, 12-26).
 * ML Kit 가 돌려준 문단(블록) 순서를 그대로 따르고, 문단 안 줄을 이어 붙인다.
 */
import type { OcrLine } from '../parser/parser';

type Orderer = (lines: OcrLine[]) => OcrLine[];

const ABBR = /\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|Mt|vs|etc|e\.g|i\.e|No)\.$/i;

/** 페이지 번호·머리말처럼 본문이 아닌 짧은 줄 */
function isFurniture(t: string): boolean {
  const s = t.trim();
  return /^\d{1,4}$/.test(s) || /^[-–—\s\d]+$/.test(s) || s.length <= 1;
}

/** 한 장의 줄들을 문단 목록으로. block 번호가 있으면(테스트 앱 9부터) 그대로, 없으면 order(단 나누기)로 정렬. 블록이 없으면 한 장이 한 문단 */
export function paragraphs(lines: OcrLine[], order: Orderer = (x) => x): string[] {
  const hasBlock = lines.some((l) => typeof l.block === 'number');
  const ordered = hasBlock ? lines : order(lines);
  const out: string[][] = [];
  let last: number | undefined = undefined;
  for (const l of ordered) {
    const t = l.text.replace(/\s+/g, ' ').trim();
    if (!t || isFurniture(t)) continue;
    if (!out.length || (hasBlock && l.block !== last)) out.push([]);
    out[out.length - 1].push(t);
    last = l.block;
  }
  return out.map(joinLines).filter(Boolean);
}

/** 줄을 이어 붙인다. 줄 끝 하이픈으로 끊긴 단어는 붙인다 (ex- ample → example) */
export function joinLines(ls: string[]): string {
  let s = '';
  for (const l of ls) {
    if (!s) s = l;
    else if (/[A-Za-z]-$/.test(s) && /^[a-z]/.test(l)) s = s.slice(0, -1) + l;
    else s += ' ' + l;
  }
  return s.replace(/\s+([,.;:!?])/g, '$1').trim();
}

/** 문단 → 문장. Mr. Mrs. 같은 줄임말에서는 끊지 않는다 */
export function sentences(p: string): string[] {
  const out: string[] = [];
  let cur = '';
  const parts = p.split(/(\s+)/);
  for (let i = 0; i < parts.length; i++) {
    cur += parts[i];
    const w = parts[i];
    if (/\s/.test(w)) continue;
    const next = parts.slice(i + 1).find((x) => !/^\s*$/.test(x)) ?? '';
    const ends = /[.!?]["'”’)]*$/.test(w) && !ABBR.test(w.replace(/["'”’)]+$/, ''));
    if (ends && (!next || /^["'“‘(]?[A-Z0-9]/.test(next))) {
      out.push(cur.trim());
      cur = '';
    }
  }
  if (cur.trim()) out.push(cur.trim());
  // 너무 짧은 조각은 앞 문장에 붙인다
  const merged: string[] = [];
  for (const s of out) {
    if (merged.length && s.length < 4) merged[merged.length - 1] += ' ' + s;
    else merged.push(s);
  }
  return merged;
}

export type BookPage = { title: string; s: string[] };

/** 여러 장 → 제목 + 문장 목록. 첫 문단이 짧고 마침표가 없으면 제목으로 본다 */
export function bookFromPages(pages: OcrLine[][], order?: Orderer): BookPage {
  const paras = pages.flatMap((p) => paragraphs(p, order));
  let title = '';
  if (paras.length > 1 && paras[0].length <= 60 && !/[.!?]["'”’]?$/.test(paras[0])) title = paras.shift()!;
  const s = paras.flatMap(sentences).filter((x) => /[A-Za-z]/.test(x));
  if (!title) title = s[0] ? s[0].split(/\s+/).slice(0, 5).join(' ') + '…' : '찍은 책';
  return { title, s };
}

/** 영어 책 본문 같은가 (시험지·단어장과 구분): 글자 대부분이 영어, 문장이 3개 이상, 문항 번호·보기가 거의 없음 */
export function looksLikeProse(pages: OcrLine[][]): boolean {
  const text = pages.flat().map((l) => l.text).join('\n');
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  const hangul = (text.match(/[가-힣]/g) ?? []).length;
  if (latin < 200 || hangul > latin * 0.1) return false;
  const numbered = (text.match(/^\s*(\d{1,2}[.)]|[①②③④⑤])/gm) ?? []).length;
  if (numbered >= 3) return false;
  return bookFromPages(pages).s.length >= 3;
}
