/**
 * 문장 속 행렬 찾기. "A = [[1, 2], [3, 4]]" → 글자 "A = " + 2×2 행렬
 * 지원: [[1, 2], [3, 4]] · [[1,2,3]] · [1 2; 3 4] · [1, 2; 3, 4] · (1 2; 3 4)
 * 화면에서는 src/core/math.tsx 가 괄호 모양 행렬로 그린다.
 */
export type MathSeg = { kind: 'text'; s: string } | { kind: 'matrix'; rows: string[][]; paren?: boolean };

// 중첩 대괄호 행렬: [[...], [...], ...]
const NESTED = /\[\s*\[[^\[\]]*\](?:\s*,?\s*\[[^\[\]]*\])*\s*\]/g;
// 세미콜론 행렬: [1 2; 3 4] 또는 (1 2; 3 4)
const SEMI = /([\[(])\s*([^\[\]()]*;[^\[\]()]*)\s*([\])])/g;

function cells(row: string, sep: RegExp): string[] {
  return row
    .split(sep)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

function parseNested(m: string): string[][] | null {
  const rows = [...m.matchAll(/\[([^\[\]]*)\]/g)].map((r) => cells(r[1], /\s*,\s*|\s+/));
  return valid(rows) ? rows : null;
}

function parseSemi(body: string): string[][] | null {
  const rows = body.split(';').map((r) => cells(r, /\s*,\s*|\s+/));
  return valid(rows) ? rows : null;
}

/** 모든 행의 칸 수가 같고, 칸이 짧은 수·문자일 때만 행렬로 본다 */
function valid(rows: string[][]): boolean {
  if (!rows.length || !rows[0].length) return false;
  const n = rows[0].length;
  if (rows.length * n < 2) return false;
  return rows.every((r) => r.length === n && r.every((c) => c.length <= 8 && /^[-+−]?[\w.√π/^²³ⁿ]+$/u.test(c)));
}

export function splitMath(text: string): MathSeg[] {
  type Hit = { start: number; end: number; rows: string[][]; paren?: boolean };
  const hits: Hit[] = [];
  for (const m of text.matchAll(NESTED)) {
    const rows = parseNested(m[0]);
    if (rows) hits.push({ start: m.index!, end: m.index! + m[0].length, rows });
  }
  for (const m of text.matchAll(SEMI)) {
    const start = m.index!;
    if (hits.some((h) => start < h.end && start + m[0].length > h.start)) continue;
    if ((m[1] === '(') !== (m[3] === ')')) continue;
    const rows = parseSemi(m[2]);
    if (rows) hits.push({ start, end: start + m[0].length, rows, paren: m[1] === '(' });
  }
  if (!hits.length) return [{ kind: 'text', s: text }];
  hits.sort((a, b) => a.start - b.start);
  const out: MathSeg[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.start > at) out.push({ kind: 'text', s: text.slice(at, h.start) });
    out.push({ kind: 'matrix', rows: h.rows, ...(h.paren ? { paren: true } : {}) });
    at = h.end;
  }
  if (at < text.length) out.push({ kind: 'text', s: text.slice(at) });
  return out;
}

export const hasMatrix = (text: string) => splitMath(text).some((s) => s.kind === 'matrix');
