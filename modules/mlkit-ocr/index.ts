import { requireOptionalNativeModule } from 'expo-modules-core';

export type OcrFrame = { left: number; top: number; width: number; height: number };
/** 테스트 앱 7부터: 단어마다 글씨 진하기(ink 0~1), 획 밝기(inkL), 채도(sat), 인식 확신도(conf) */
export type OcrWord = { text: string; frame: OcrFrame; ink?: number; inkL?: number; sat?: number; conf?: number };
export type OcrNativeResult = {
  width: number;
  height: number;
  lines: { text: string; frame?: OcrFrame; words?: OcrWord[]; block?: number }[];
};

type MlkitOcrNative = { recognize(uri: string): Promise<OcrNativeResult>; translate?(text: string): Promise<string> };

// 앱 안에 직접 만든 네이티브 모듈 (modules/mlkit-ocr/android).
// 앱 시작 때 없더라도 앱이 꺼지지 않도록, 실제로 쓸 때 확인한다.
const native = requireOptionalNativeModule<MlkitOcrNative>('MlkitOcr');

export const isOcrAvailable = native != null;
/** 기기 안 번역 (테스트 앱 9부터). 예전 앱에 무선 업데이트로 이 코드가 가도 꺼지지 않게 함수가 있는지 본다 */
export const canTranslate = typeof native?.translate === 'function';
export async function translateEnKo(text: string): Promise<string> {
  if (!native?.translate) throw new Error('번역은 테스트 앱 9부터 돼요');
  return native.translate(text);
}

export default {
  async recognize(uri: string): Promise<OcrNativeResult> {
    if (!native) throw new Error('글자 인식 모듈(MlkitOcr)이 앱에 포함되지 않았어요');
    return native.recognize(uri);
  },
};
