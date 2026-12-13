/**
 * 사진 → 글자 줄 목록 (기기 안 ML Kit, 한국어 모델, 비용 0원)
 * 처리가 끝난 사진은 바로 지운다 (스펙 v1.4 §3: 원본 사진은 추출 직후 삭제).
 */
import TextRecognition, { TextRecognitionScript } from '@react-native-ml-kit/text-recognition';
import { File } from 'expo-file-system';
import type { OcrLine } from '../parser/parser';

export async function recognizePage(imageUri: string): Promise<OcrLine[]> {
  const result = await TextRecognition.recognize(imageUri, TextRecognitionScript.KOREAN);
  const lines: OcrLine[] = [];
  for (const block of result.blocks) {
    for (const line of block.lines) {
      lines.push({
        text: line.text,
        frame: line.frame
          ? {
              left: line.frame.left,
              top: line.frame.top,
              width: line.frame.width,
              height: line.frame.height,
            }
          : undefined,
      });
    }
  }
  return lines;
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
