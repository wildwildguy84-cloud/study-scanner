/**
 * 시험지 문항 파서 (기기 안 글자 인식 결과 → 문항 목록)
 *
 * 입력: ML Kit 글자 인식이 돌려준 줄(line) 목록과 각 줄의 위치
 * 출력: 문항 번호 · 지문 · 질문 · 보기(①~⑤) · 그림 필요 여부 · 정답(정답표가 있으면)
 *
 * 외부 라이브러리를 쓰지 않아 Node에서 바로 테스트할 수 있다.
 */

// ───────────────────────── 타입 ─────────────────────────

export type Frame = { left: number; top: number; width: number; height: number };

export type OcrLine = {
  text: string;
  frame?: Frame; // 위치 정보가 없으면 받은 순서 그대로 사용
  block?: number; // ML Kit 문단 번호 (테스트 앱 9부터)
  hand?: boolean; // 연필·펜으로 쓴 손글씨 (src/ocr/hand.ts) → 문제가 아니라 학생이 쓴 답
};

export type Question = {
  number: number;
  passage: string; // 지문·예문 (없으면 빈 문자열)
  question: string; // 실제 질문 문장
  choices: string[]; // 보기 본문 (번호 기호 제외)
  answer?: number; // 정답 보기 번호 (1부터), 정답표가 있을 때만
  needsFigure: boolean; // 그림·그래프·표가 필요한 문항으로 보이면 true
  rawText: string; // 이 문항으로 묶인 원문 (검토 화면용)
  handAnswer?: string; // 이 문항 자리에 손으로 쓴 답 (연필 글씨)
};

export type ParseResult = {
  questions: Question[];
  orderedText: string; // 단 정렬 후 전체 원문 (디버그용)
  columns: 1 | 2;
  confidence: number; // 0~1, 낮으면 AI 정밀 추출 제안
  warnings: string[];
};

// ───────────────────────── 1. 잡음 줄 제거 ─────────────────────────

const NOISE_ONLY = /^[\s\-_=~·.,:;'"`|/\\()[\]{}<>*+^#@!?]*$/;

export function isNoiseLine(text: string): boolean {
  const t = text.trim();
  if (t.length === 0) return true;
  if (NOISE_ONLY.test(t)) return true;
  // 한 글자짜리 줄은 손글씨 체크(V, ✓, O) 같은 잡음일 가능성이 높다
  // 단, 원문자 보기(①)나 숫자 하나는 남긴다
  if (t.length === 1 && !/[①-⑤0-9가-힣]/.test(t)) return true;
  // 쪽 번호 "- 3 -", "3 / 8"
  if (/^-?\s*\d{1,3}\s*-?$/.test(t) && t.includes('-')) return true;
  if (/^\d{1,3}\s*\/\s*\d{1,3}$/.test(t)) return true;
  return false;
}

// ───────────────────────── 2. 2단 편집 정렬 ─────────────────────────

/**
 * 위치 정보로 1단/2단을 판단하고 읽는 순서대로 줄을 정렬한다.
 * 2단이면 왼쪽 단을 위→아래로 다 읽은 뒤 오른쪽 단을 읽는다.
 * 페이지 전체 폭에 걸친 줄(제목 등)은 위치에 맞게 맨 앞/사이에 둔다.
 */
export function orderLines(lines: OcrLine[]): { ordered: OcrLine[]; columns: 1 | 2 } {
  const withFrame = lines.filter((l) => l.frame);
  if (withFrame.length < lines.length * 0.8 || withFrame.length < 4) {
    return { ordered: lines, columns: 1 };
  }

  const minX = Math.min(...withFrame.map((l) => l.frame!.left));
  const maxX = Math.max(...withFrame.map((l) => l.frame!.left + l.frame!.width));
  const pageWidth = maxX - minX;
  const mid = minX + pageWidth / 2;

  const isWide = (l: OcrLine) => l.frame!.width > pageWidth * 0.6;
  const isLeft = (l: OcrLine) => l.frame!.left + l.frame!.width <= mid + pageWidth * 0.05;
  const isRight = (l: OcrLine) => l.frame!.left >= mid - pageWidth * 0.05;

  const narrow = withFrame.filter((l) => !isWide(l));
  const leftCount = narrow.filter(isLeft).length;
  const rightCount = narrow.filter(isRight).length;

  // 양쪽 단 모두에 줄이 충분히 있어야 2단으로 본다
  const twoColumns =
    leftCount >= 3 && rightCount >= 3 && (leftCount + rightCount) / Math.max(narrow.length, 1) > 0.8;

  const byY = (a: OcrLine, b: OcrLine) => a.frame!.top - b.frame!.top || a.frame!.left - b.frame!.left;

  if (!twoColumns) {
    return { ordered: readingOrder(withFrame), columns: 1 };
  }

  // 폭이 넓은 줄을 기준으로 영역(band)을 나누고, 영역마다 왼쪽 단 → 오른쪽 단
  const wide = withFrame.filter(isWide).sort(byY);
  const ordered: OcrLine[] = [];
  let bandTop = -Infinity;
  const bands: { top: number; bottom: number; header?: OcrLine }[] = [];
  for (const w of wide) {
    bands.push({ top: bandTop, bottom: w.frame!.top });
    bands.push({ top: w.frame!.top, bottom: w.frame!.top, header: w });
    bandTop = w.frame!.top + w.frame!.height;
  }
  bands.push({ top: bandTop, bottom: Infinity });

  for (const band of bands) {
    if (band.header) {
      ordered.push(band.header);
      continue;
    }
    const inBand = narrow.filter((l) => l.frame!.top >= band.top && l.frame!.top < band.bottom);
    const centerX = (l: OcrLine) => l.frame!.left + l.frame!.width / 2;
    ordered.push(...readingOrder(inBand.filter((l) => centerX(l) < mid)));
    ordered.push(...readingOrder(inBand.filter((l) => centerX(l) >= mid)));
  }
  return { ordered, columns: 2 };
}

/**
 * 위→아래, 같은 줄(높이가 겹침)이면 왼쪽→오른쪽.
 * 같은 줄에 인쇄 글씨와 손글씨가 나란히 있을 때 손글씨가 조금 위에 있어도 문항 번호 뒤에 오게 한다.
 */
export function readingOrder(lines: OcrLine[]): OcrLine[] {
  const sorted = [...lines].sort((a, b) => a.frame!.top - b.frame!.top || a.frame!.left - b.frame!.left);
  const rows: { top: number; bottom: number; items: OcrLine[] }[] = [];
  for (const l of sorted) {
    const f = l.frame!;
    const c = f.top + f.height / 2;
    const row = rows[rows.length - 1];
    if (row && c >= row.top && c <= row.bottom) {
      row.items.push(l);
      row.bottom = Math.max(row.bottom, Math.min(f.top + f.height, row.top + (row.bottom - row.top) * 1.5));
    } else rows.push({ top: f.top, bottom: f.top + f.height, items: [l] });
  }
  return rows.flatMap((r) => r.items.sort((a, b) => a.frame!.left - b.frame!.left));
}

// ───────────────────────── 3. 글자 정리 ─────────────────────────

const CIRCLED = ['①', '②', '③', '④', '⑤'];

/** 글자 인식이 원문자를 흔히 잘못 읽는 경우를 바로잡는다. */
export function normalizeText(text: string): string {
  return (
    text
      // 전각 괄호·숫자
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
      // ⑴~⑸ → (1)~(5)
      .replace(/[⑴⑵⑶⑷⑸]/g, (c) => `(${c.charCodeAt(0) - 0x2474 + 1})`)
      // ❶~❺, ➀~➄ → ①~⑤
      .replace(/[❶❷❸❹❺]/g, (c) => CIRCLED[c.charCodeAt(0) - 0x2776])
      .replace(/[➀➁➂➃➄]/g, (c) => CIRCLED[c.charCodeAt(0) - 0x2780])
      // ⓐ~ⓔ → a) ~ e) (영어 시험지 보기)
      .replace(/^[ⓐⓑⓒⓓⓔ]/, (c) => `${String.fromCharCode(c.charCodeAt(0) - 0x24d0 + 97)})`)
      .replace(/\s+/g, ' ')
      .trim()
  );
}

// ───────────────────────── 4. 문항 번호 분리 ─────────────────────────

// "3." "3)" "03." "[3]" "문 3." "3번" 으로 시작하는 줄
const QNUM = /^(?:문\s*)?(?:\[\s*(\d{1,3})\s*\]|(\d{1,3})\s*(?:[.)]|번(?=\s)))\s*(.*)$/;

function matchQuestionStart(text: string): { num: number; rest: string } | null {
  const m = text.match(QNUM);
  if (!m) return null;
  const num = Number(m[1] ?? m[2]);
  if (!(num >= 1 && num <= 200)) return null;
  const rest = m[3] ?? '';
  // "3.14", "2) 5" 처럼 숫자로 이어지면 문항 번호가 아닐 가능성이 크다.
  // 단 "1. 3+4는?" 처럼 띄어 쓰고 뒤에 글자(한글·영문)가 이어지면 숫자로 시작하는 문항으로 본다.
  if (/^\d/.test(rest)) {
    const spaced = /\s/.test(text.charAt(text.length - rest.length - 1));
    if (!spaced || !/[가-힣a-zA-Z]/.test(rest)) return null;
  }
  return { num, rest };
}

// ───────────────────────── 5. 정답표 인식 ─────────────────────────

const ANSWER_HEADER = /^(?:\[?\s*)?(정답|빠른\s*정답|정답\s*및\s*해설|답안)(?:\s*\]?)?\s*[:：]?/;

/**
 * "정답" 이후 줄에서 "1 ③ 2 ① 3. ⑤", "1) 3  2) 1" 같은 쌍을 찾는다.
 */
export function parseAnswerKey(text: string): Map<number, number> {
  const map = new Map<number, number>();
  const re = /(\d{1,3})\s*[.)번:]?\s*([①-⑤]|\(?[1-5]\)?(?!\d))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const q = Number(m[1]);
    const a = m[2];
    const ans = CIRCLED.includes(a) ? CIRCLED.indexOf(a) + 1 : Number(a.replace(/[()]/g, ''));
    if (q >= 1 && q <= 200 && ans >= 1 && ans <= 5 && !map.has(q)) map.set(q, ans);
  }
  return map;
}

// ───────────────────────── 6. 보기 분리 ─────────────────────────

/** 보기 기호가 망가져 읽힌 모양: "(b ", "b) " 대신 "6) ", "®", "©" 등 */
const WEAK_MARK = /^(?:[(\[]\s*[a-eA-E0-9]\s*[)\]]?|[a-eA-E0-9]\s*[)\]]|[®©@])\s+/;

/**
 * 문항 본문에서 보기를 떼어낸다. ①~⑤ 를 우선, 없으면 (1)~(5).
 * 한 줄에 "① 3 ② 5 ③ 7" 처럼 여러 보기가 있어도 나눈다.
 */
export function splitChoices(body: string): { stem: string; choices: string[] } {
  const circledIdx = body.indexOf('①');
  if (circledIdx >= 0) {
    const stem = body.slice(0, circledIdx).trim();
    const parts = body
      .slice(circledIdx)
      .split(/[①②③④⑤]/)
      .map((s) => s.replace(/\s+/g, ' ').trim())
      .filter((_, i) => i > 0);
    return { stem, choices: parts };
  }

  // (1) ... (2) ... — 1부터 차례대로 나와야 보기로 인정
  const paren = /\((\d)\)/g;
  const marks: { n: number; idx: number; len: number }[] = [];
  let m: RegExpExecArray | null;
  let expect = 1;
  while ((m = paren.exec(body))) {
    if (Number(m[1]) === expect) {
      marks.push({ n: expect, idx: m.index, len: m[0].length });
      expect++;
    }
  }
  if (marks.length >= 3) {
    const stem = body.slice(0, marks[0].idx).trim();
    const choices = marks.map((mk, i) =>
      body
        .slice(mk.idx + mk.len, i + 1 < marks.length ? marks[i + 1].idx : undefined)
        .replace(/\s+/g, ' ')
        .trim(),
    );
    return { stem, choices };
  }
  // a) b) c) d) / (a) / A. — 줄 맨 앞에 a부터 차례대로 나와야 보기로 인정 (영어 시험지)
  // 손글씨 동그라미 때문에 한 글자를 못 읽은 경우를 위해 한 칸 건너뛴 글자도 받는다.
  const lines = body.split('\n');
  const letterAt = (line: string) => {
    const t = line.trim();
    const circ = t.match(/^([ⓐⓑⓒⓓⓔ])\s*(.*)$/);
    if (circ) return { k: circ[1].charCodeAt(0) - 0x24d0, text: circ[2] };
    const lm = t.match(/^\(?([a-eA-E])\s*[).]\s*(.*)$/);
    return lm ? { k: lm[1].toLowerCase().charCodeAt(0) - 97, text: lm[2] } : null;
  };
  let first = -1;
  let next = 0;
  const lettered: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const lm = letterAt(lines[i]);
    if (lm && (lm.k === next || (first >= 0 && lm.k === next + 1))) {
      if (first < 0) first = i;
      if (lm.k === next + 1) lettered.push(''); // 못 읽은 보기 자리
      lettered.push(lm.text.trim());
      next = lm.k + 1;
    } else if (first >= 0 && next < 5 && WEAK_MARK.test(lines[i].trim())) {
      // 손글씨 동그라미가 겹쳐 "(b", "6)", "®" 처럼 읽힌 보기 기호
      lettered.push(lines[i].trim().replace(WEAK_MARK, '').trim());
      next++;
    } else if (first >= 0 && lines[i].trim()) {
      lettered[lettered.length - 1] = `${lettered[lettered.length - 1]} ${lines[i].trim()}`.trim();
    }
  }
  if (first >= 0 && lettered.length >= 2) {
    return { stem: lines.slice(0, first).join('\n').trim(), choices: lettered.map((c) => c.replace(/\s+/g, ' ')) };
  }
  return { stem: body.trim(), choices: [] };
}

// ───────────────────────── 7. 지문 / 질문 분리 ─────────────────────────

// 질문 문장으로 끝나는 표현
const QUESTION_END =
  /(\?|？|것은|것을|고르시오|고른 것은|구하시오|쓰시오|답하시오|무엇인가|얼마인가|몇\s*개인가|옳은가|하시오)\s*[.?]?\s*(\[\d+점\]|\(\d+점\))?$/;

// 학생에게 뻔한 지시문 (화면에서 생략)
const OBVIOUS_INSTRUCTION =
  /^(다음\s*물음에\s*답하시오|다음을\s*읽고\s*물음에\s*답하시오|※\s*다음.*답하시오)\.?$/;

export function splitPassage(stemLines: string[]): { passage: string; question: string } {
  const lines = stemLines.filter((l) => !OBVIOUS_INSTRUCTION.test(l.trim()));
  if (lines.length === 0) return { passage: '', question: '' };

  // 질문 문장이 끝나는 줄을 찾는다. 질문이 앞에 있든("다음 중 옳은 것은?" → 지문)
  // 뒤에 있든(지문 → "위 글의 주제는?") 같은 방식으로 처리한다.
  const end = findQuestionSentenceEnd(lines);
  if (end === -1) {
    return { passage: '', question: lines.join(' ') };
  }
  // 질문 문장이 여러 줄에 걸친 경우: 앞 줄이 문장 끝(. ? ! 등)으로 끝나지 않으면 이어 붙인다 (최대 2줄 더)
  let start = end;
  while (start > 0 && end - start < 2 && !/[.?!。)\]」』]$/.test(lines[start - 1].trim())) start--;
  const question = lines.slice(start, end + 1).join(' ');
  const passage = [...lines.slice(0, start), ...lines.slice(end + 1)].join('\n');
  return { passage, question };
}

function findQuestionSentenceEnd(lines: string[]): number {
  for (let i = 0; i < lines.length; i++) {
    if (QUESTION_END.test(lines[i].trim())) return i;
  }
  return -1;
}

// ───────────────────────── 8. 그림 필요 문항 감지 ─────────────────────────

const FIGURE_HINT = /(그림|그래프|도형|표는|표에서|표를|아래\s*표|위\s*표|지도|좌표평면|다음\s*표)/;

// ───────────────────────── 9. 전체 파이프라인 ─────────────────────────

export function parseExam(lines: OcrLine[]): ParseResult {
  const warnings: string[] = [];
  const clean = lines.filter((l) => !isNoiseLine(l.text));
  const { ordered, columns } = orderLines(clean);
  const items = ordered.map((l) => ({ t: normalizeText(l.text), hand: !!l.hand })).filter((x) => x.t.length > 0);
  const texts = items.filter((x) => !x.hand).map((x) => x.t);

  // 정답표 영역 분리 (인쇄 글씨 기준)
  let answerKey = new Map<number, number>();
  let bodyItems = items;
  const answerStartItem = items.findIndex((x) => !x.hand && ANSWER_HEADER.test(x.t));
  if (answerStartItem >= 0) {
    answerKey = parseAnswerKey(
      items
        .slice(answerStartItem)
        .filter((x) => !x.hand)
        .map((x) => x.t)
        .join(' ')
        .replace(ANSWER_HEADER, ''),
    );
    bodyItems = items.slice(0, answerStartItem);
  }

  // 문항 시작 줄 후보 (손글씨 줄은 번호로 보지 않는다)
  const starts = bodyItems.map((x) => (x.hand ? null : matchQuestionStart(x.t)));
  // 번호 n 뒤에 n+1 이 곧 이어 나오는지 (번호가 크게 건너뛰어도 진짜 문항 번호인지 확인용)
  const followedBy = (i: number, n: number) => {
    for (let j = i + 1; j < Math.min(bodyItems.length, i + 40); j++) if (starts[j]?.num === n + 1) return true;
    return false;
  };

  // 문항 시작 줄 찾기 — 번호가 1씩 늘어나는 것만 인정 (본문 속 "2." 같은 오인식 방지)
  type Block = { num: number; lines: string[]; hand: string[] };
  const blocks: Block[] = [];
  let expected: number | null = null;
  bodyItems.forEach((x, i) => {
    const qs = starts[i];
    const acceptable =
      qs &&
      (expected === null
        ? qs.num <= 50 // 첫 문항은 시험지 중간 페이지일 수도 있으니 50번까지 허용
        : (qs.num >= expected && qs.num <= expected + 2) || // 두 문항까지 놓친 경우 허용 (손글씨가 번호를 가린 경우)
          (qs.num > expected && qs.num <= expected + 20 && followedBy(i, qs.num))); // 크게 건너뛰어도 다음 번호가 이어지면 인정
    if (qs && acceptable) {
      for (let k = expected ?? qs.num; k < qs.num; k++) warnings.push(`${k}번 문항을 찾지 못했어요`);
      blocks.push({ num: qs.num, lines: qs.rest ? [qs.rest] : [], hand: [] });
      expected = qs.num + 1;
    } else if (blocks.length > 0) {
      if (x.hand) blocks[blocks.length - 1].hand.push(x.t);
      else blocks[blocks.length - 1].lines.push(x.t);
    }
    // 첫 문항 이전 줄(제목, 학교명 등)은 버린다
  });

  const questions: Question[] = blocks.map((b) => {
    const rawText = b.lines.join('\n');
    const { stem, choices } = splitChoices(b.lines.join('\n'));
    const stemLines = stem
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const { passage, question } = splitPassage(stemLines);
    const q: Question = {
      number: b.num,
      passage,
      question,
      choices,
      needsFigure: FIGURE_HINT.test(stem),
      rawText,
    };
    const hand = b.hand.join(' ').replace(/\s+/g, ' ').trim();
    if (hand) q.handAnswer = hand;
    const ans = answerKey.get(b.num);
    if (ans !== undefined && ans <= Math.max(choices.length, 5)) q.answer = ans;
    return q;
  });

  // 신뢰도: 문항이 있고, 객관식이면 보기가 4~5개인 비율
  let confidence = 0;
  if (questions.length > 0) {
    const mcq = questions.filter((q) => q.choices.length > 0);
    const goodMcq = mcq.filter((q) => q.choices.length === 4 || q.choices.length === 5);
    const choiceScore = mcq.length === 0 ? 0.7 : goodMcq.length / mcq.length;
    const missing = warnings.filter((w) => w.includes('찾지 못했어요')).length;
    const seqScore = Math.max(0, 1 - missing / questions.length);
    const emptyQ = questions.filter((q) => !q.question && !q.passage).length;
    const textScore = 1 - emptyQ / questions.length;
    confidence = Math.round((choiceScore * 0.5 + seqScore * 0.3 + textScore * 0.2) * 100) / 100;
  } else {
    warnings.push('문항 번호를 찾지 못했어요');
  }

  return { questions, orderedText: items.map((x) => (x.hand ? `✎ ${x.t}` : x.t)).join('\n'), columns, confidence, warnings };
}

/**
 * 여러 장을 한 번에 처리한다. 장마다 단 정렬을 먼저 하고 이어 붙여서
 * 1장 끝 문항이 2장으로 넘어가도 번호가 이어지게 한다.
 */
export function parseExamPages(pages: OcrLine[][]): ParseResult {
  let columns: 1 | 2 = 1;
  const merged: OcrLine[] = [];
  for (const page of pages) {
    const ordered = orderLines(page.filter((l) => !isNoiseLine(l.text)));
    if (ordered.columns === 2) columns = 2;
    merged.push(...ordered.ordered.map((l) => ({ text: l.text, ...(l.hand ? { hand: true } : {}) }))); // 위치는 버림 → 순서 유지
  }
  return { ...parseExam(merged), columns };
}

/** 기본 추출 결과가 이 값보다 낮으면 AI 정밀 추출을 제안한다. */
export const LOW_CONFIDENCE = 0.6;
