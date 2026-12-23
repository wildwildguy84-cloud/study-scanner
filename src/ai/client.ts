/**
 * AI 기능(문제 생성, 정밀 추출) 클라이언트.
 *
 * Gemini API 키는 앱에 넣지 않는다. 앱은 우리 서버(server/ 폴더)에만 요청하고,
 * 서버가 키를 가지고 Gemini 를 부른다. 서버 주소는 빌드할 때 EXPO_PUBLIC_API_URL 로 넣는다.
 * 주소가 없으면 AI 기능은 "준비 중"으로 표시하고, 문제 생성은 예시 문항으로 대신한다.
 */
import { File } from 'expo-file-system';
import type { Q, Word } from '../core/types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
export const aiReady = API_URL.length > 0;

const TIMEOUT_MS = 60_000;

async function post<T>(path: string, body: unknown): Promise<T> {
  if (!aiReady) throw new Error('AI 서버가 아직 연결되지 않았어요');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`AI 서버 오류 (${res.status})`);
    return (await res.json()) as T;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('AI 서버 응답이 너무 늦어요');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** 서버가 돌려준 문항을 앱 문항 모양으로 검사·정리한다. 모양이 이상한 문항은 버린다. */
export function sanitizeQs(raw: unknown, prefix: string, ai: boolean): Q[] {
  if (!Array.isArray(raw)) return [];
  const out: Q[] = [];
  raw.forEach((r: any, i) => {
    if (!r || typeof r !== 'object') return;
    const prompt = typeof r.prompt === 'string' ? r.prompt : typeof r.question === 'string' ? r.question : '';
    const choices = Array.isArray(r.choices) ? r.choices.filter((c: unknown) => typeof c === 'string' && c.trim()).slice(0, 8) : [];
    const isMc = choices.length >= 2;
    let answer: number | string | null = null;
    if (isMc) {
      const a = Number(r.answer);
      answer = Number.isInteger(a) && a >= 0 && a < choices.length ? a : null;
    } else if (typeof r.answer === 'string' || typeof r.answer === 'number') answer = String(r.answer);
    const stem = typeof r.stem === 'string' && r.stem.trim() ? r.stem : undefined;
    if (!prompt.trim() && !stem) return;
    out.push({
      id: `${prefix}${i}`,
      type: isMc ? 'mc' : 'short',
      no: Number.isInteger(r.no) ? r.no : undefined,
      passage: typeof r.passage === 'string' && r.passage.trim() ? r.passage : undefined,
      stem,
      formula: !!r.formula || undefined,
      prompt,
      choices: isMc ? choices : undefined,
      answer,
      expl: typeof r.expl === 'string' ? r.expl : undefined,
      needsFigure: !!r.needsFigure || undefined,
      ai: ai || undefined,
    });
  });
  return out;
}

export function sanitizeWords(raw: unknown): Word[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((w: any) => w && typeof w.term === 'string' && typeof w.mean === 'string' && w.term.trim() && w.mean.trim())
    .map((w: any) => ({ term: w.term.trim(), mean: w.mean.trim() }));
}

export async function generateQuestions(deviceId: string, topic: string, count: number): Promise<Q[]> {
  const r = await post<{ questions: unknown }>('/v1/generate', { deviceId, topic, count });
  const qs = sanitizeQs(r.questions, `g${Date.now().toString(36)}`, true);
  if (!qs.length) throw new Error('AI가 문항을 만들지 못했어요');
  return qs;
}

/** 사진 여러 장을 5장씩 나눠 보낸다. 사진은 서버에 저장되지 않는다(서버 코드 참고). */
export async function preciseExtract(
  deviceId: string,
  mode: 'quiz' | 'word',
  uris: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ qs: Q[]; words: Word[] }> {
  const qs: Q[] = [];
  const words: Word[] = [];
  for (let i = 0; i < uris.length; i += 5) {
    const batch = uris.slice(i, i + 5);
    const images = await Promise.all(batch.map((u) => new File(u).base64()));
    const r = await post<{ questions?: unknown; words?: unknown }>('/v1/extract', { deviceId, mode, images });
    qs.push(...sanitizeQs(r.questions, `x${i}-`, false));
    words.push(...sanitizeWords(r.words));
    onProgress?.(Math.min(i + 5, uris.length), uris.length);
  }
  return { qs, words };
}
