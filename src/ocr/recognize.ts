/**
 * 사진 → 글자 줄 목록 (기기 안 ML Kit, 한국어 모델, 비용 0원)
 * 처리가 끝난 사진은 바로 지운다 (스펙 v1.4 §3: 원본 사진은 추출 직후 삭제).
 */
import { Directory, File, Paths } from 'expo-file-system';
import MlkitOcr from '../../modules/mlkit-ocr';
import type { OcrLine } from '../parser/parser';
import { splitHandwriting } from './hand';

export async function recognizePage(imageUri: string): Promise<OcrLine[]> {
  return (await recognizePageBoth(imageUri)).lines;
}

/** lines: 손글씨를 떼어 낸 줄(시험지용) · plain: 기기가 준 그대로의 줄과 문단 번호(책 읽기용) */
export async function recognizePageBoth(imageUri: string): Promise<{ lines: OcrLine[]; plain: OcrLine[] }> {
  const result = await MlkitOcr.recognize(imageUri);
  // 단어별 글씨 진하기가 있으면(테스트 앱 7부터) 연필 손글씨를 따로 떼어 낸다
  const plain = result.lines.map((l) => ({ text: l.text, frame: l.frame, ...(typeof l.block === 'number' ? { block: l.block } : {}) }));
  return { lines: splitHandwriting(result.lines), plain };
}

/** 앱이 만든 임시 사진만 지운다. 앨범 원본은 건드리지 않는다(앨범 사진도 앱 캐시에 복사본으로 들어옴). */
export function deletePhoto(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // 이미 지워졌거나 접근할 수 없으면 무시
  }
}

/**
 * 여러 장을 차례대로 인식한다. onProgress(완료 장수, 전체 장수)
 * keepPhotos=true 는 2단계(도형 잘라내기) 전까지 테스트용으로만 쓴다.
 */
export async function recognizePages(
  uris: string[],
  onProgress?: (done: number, total: number) => void,
  keepPhotos = false,
): Promise<OcrLine[][]> {
  const pages: OcrLine[][] = [];
  for (let i = 0; i < uris.length; i++) {
    try {
      pages.push(await recognizePage(uris[i]));
    } finally {
      if (!keepPhotos) deletePhoto(uris[i]);
    }
    onProgress?.(i + 1, uris.length);
  }
  return pages;
}

// ───────── 외울래 v0.2: 찍은 사진을 앱 전용 폴더로 옮겨 두기 ─────────
// 앨범·카메라가 준 사진은 다른 앱(사진 선택기)의 임시 폴더에 있어서, 추출을 누르기 전에 사라질 수 있다
// (테스트 앱 5에서 실제로 "open failed: ENOENT" 발생). 받자마자 앱 폴더로 복사해 둔다.

function scanDir(): Directory {
  const dir = new Directory(Paths.cache, 'oeullae-scan');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

let copySeq = 0;

/** 사진을 앱 전용 폴더로 복사하고 새 주소를 돌려준다. 원본이 앱 캐시에 있으면 지운다. */
export async function keepPhoto(uri: string): Promise<string> {
  const src = new File(uri);
  if (!src.exists) throw new Error('사진 파일을 찾을 수 없어요');
  const ext = /\.png$/i.test(uri) ? 'png' : 'jpg';
  const dest = new File(scanDir(), `p${Date.now().toString(36)}-${(copySeq++).toString(36)}.${ext}`);
  await src.copy(dest);
  if (!dest.exists) throw new Error('사진을 앱 폴더로 옮기지 못했어요');
  if (uri.includes('/cache/')) deletePhoto(uri); // 사진 선택기·스캐너가 만든 임시 복사본만 지운다
  return dest.uri;
}

export function photoExists(uri: string): boolean {
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export type PageFailure = { page: number; message: string };

/**
 * 여러 장을 차례대로 인식한다. 한 장이 실패해도 나머지는 계속하고, 실패한 장을 알려 준다.
 * 사진은 지우지 않는다 (모두 끝난 뒤 화면에서 지운다 → 실패하면 다시 시도할 수 있다).
 */
export async function recognizePagesSafe(
  uris: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ pages: OcrLine[][]; plain: OcrLine[][]; failed: PageFailure[] }> {
  const pages: OcrLine[][] = [];
  const plain: OcrLine[][] = [];
  const failed: PageFailure[] = [];
  for (let i = 0; i < uris.length; i++) {
    try {
      const r = await recognizePageBoth(uris[i]);
      pages.push(r.lines);
      plain.push(r.plain);
    } catch (e: any) {
      failed.push({ page: i + 1, message: String(e?.message ?? e) });
    }
    onProgress?.(i + 1, uris.length);
  }
  return { pages, plain, failed };
}
