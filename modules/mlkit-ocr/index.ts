import { requireOptionalNativeModule } from 'expo-modules-core';

export type OcrFrame = { left: number; top: number; width: number; height: number };
/** 테스트 앱 7부터: 단어마다 글씨 진하기(ink 0~1), 획 밝기(inkL), 채도(sat), 인식 확신도(conf) */
export type OcrWord = { text: string; frame: OcrFrame; ink?: number; inkL?: number; sat?: number; conf?: number };
export type OcrNativeResult = {
  width: number;
  height: number;
  lines: { text: string; frame?: OcrFrame; words?: OcrWord[] }[];
};

type MlkitOcrNative = { recognize(uri: string): Promise<OcrNativeResult> };

// 앱 안에 직접 만든 네이티브 모듈 (modules/mlkit-ocr/android).
// 앱 시작 때 없더라도 앱이 꺼지지 않도록, 실제로 쓸 때 확인한다.
const native = requireOptionalNativeModule<MlkitOcrNative>('MlkitOcr');

export const isOcrAvailable = native != null;

export default {
  async recognize(uri: string): Promise<OcrNativeResult> {
    if (!native) throw new Error('글자 인식 모듈(MlkitOcr)이 앱에 포함되지 않았어요');
    return native.recognize(uri);
  },
};
