/**
 * 연필(손글씨)과 인쇄 글씨 나누기.
 *
 * 테스트 앱 7부터 글자 인식 모듈이 단어마다 "글씨 진하기(ink)"를 재서 준다.
 *  인쇄 글씨: 검은 잉크 → 바탕과 차이가 크다 (보통 0.6 이상)
 *  연필 손글씨: 흑연 회색 → 차이가 작다 (보통 0.25~0.5)
 * 한 장 안에서 진하기를 두 무리로 나눠(2-평균), 두 무리가 충분히 떨어져 있을 때만 흐린 쪽을 손글씨로 본다.
 * 그 밖에 빨간·파란 펜(채도 높음)으로 쓴 글씨도 손글씨로 본다.
 *
 * 외부 라이브러리 없이 Node 에서 바로 테스트한다 (src/ocr/hand.test.ts).
 */
import type { Frame, OcrLine } from '../parser/parser';

export type InkWord = { text: string; frame: Frame; ink?: number; sat?: number; conf?: number };
export type InkLine = { text: string; frame?: Frame; words?: InkWord[] };

/** 두 무리 가운데 값 차이가 이만큼은 나야 손글씨가 섞였다고 본다 */
const MIN_GAP = 0.14;
/** 펜 색 글씨로 볼 채도 */
const PEN_SAT = 0.35;

const QNUM_WORD = /^(?:\d{1,3}[.)]|\(\d{1,3}\)|\[\d{1,3}\]|[①-⑳])$/;

/** 글자 수로 무게를 준 2-평균. 손글씨 문턱값 또는 null(한 무리뿐) */
export function inkThreshold(words: InkWord[]): number | null {
  const pts = words.filter((w) => typeof w.ink === 'number').map((w) => ({ v: w.ink!, n: Math.max(1, w.text.length) }));
  if (pts.length < 4) return null;
  let lo = Math.min(...pts.map((p) => p.v));
  let hi = Math.max(...pts.map((p) => p.v));
  if (hi - lo < MIN_GAP) return null;
  for (let it = 0; it < 30; it++) {
    const mid = (lo + hi) / 2;
    let sl = 0, nl = 0, sh = 0, nh = 0;
    for (const p of pts) {
      if (p.v < mid) { sl += p.v * p.n; nl += p.n; } else { sh += p.v * p.n; nh += p.n; }
    }
    if (!nl || !nh) return null;
    const nlo = sl / nl, nhi = sh / nh;
    if (Math.abs(nlo - lo) < 1e-4 && Math.abs(nhi - hi) < 1e-4) break;
    lo = nlo;
    hi = nhi;
  }
  if (hi - lo < MIN_GAP) return null;
  const total = pts.reduce((a, p) => a + p.n, 0);
  const light = pts.filter((p) => p.v < (lo + hi) / 2).reduce((a, p) => a + p.n, 0);
  // 흐린 쪽이 너무 적으면(얼룩·그림자) 무시
  if (light / total < 0.03) return null;
  return (lo + hi) / 2;
}

export function isHandWord(w: InkWord, thr: number | null): boolean {
  if (QNUM_WORD.test(w.text.trim())) return false; // 문항 번호는 인쇄로 본다
  if (typeof w.sat === 'number' && w.sat >= PEN_SAT) return true;
  return thr != null && typeof w.ink === 'number' && w.ink < thr;
}

const union = (fs: Frame[]): Frame => {
  const l = Math.min(...fs.map((f) => f.left));
  const t = Math.min(...fs.map((f) => f.top));
  const r = Math.max(...fs.map((f) => f.left + f.width));
  const b = Math.max(...fs.map((f) => f.top + f.height));
  return { left: l, top: t, width: r - l, height: b - t };
};

/**
 * 한 장의 인식 결과를 줄 목록으로. 손글씨가 섞인 줄은 인쇄 부분과 손글씨 부분으로 쪼개고 hand 표시를 단다.
 * 단어 정보가 없으면(테스트 앱 6 이하) 예전처럼 줄 그대로.
 */
export function splitHandwriting(lines: InkLine[]): OcrLine[] {
  const all = lines.flatMap((l) => l.words ?? []);
  const thr = inkThreshold(all);
  const out: OcrLine[] = [];
  for (const l of lines) {
    if (!l.words?.length || (thr == null && !l.words.some((w) => (w.sat ?? 0) >= PEN_SAT))) {
      out.push({ text: l.text, frame: l.frame });
      continue;
    }
    let run: InkWord[] = [];
    let runHand = false;
    const flush = () => {
      if (!run.length) return;
      out.push({ text: run.map((w) => w.text).join(' '), frame: union(run.map((w) => w.frame)), ...(runHand ? { hand: true } : {}) });
      run = [];
    };
    for (const w of l.words) {
      const h = isHandWord(w, thr);
      if (run.length && h !== runHand) flush();
      runHand = h;
      run.push(w);
    }
    flush();
  }
  return out;
}
