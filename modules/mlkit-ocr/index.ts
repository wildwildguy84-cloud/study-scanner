import { requireNativeModule } from 'expo';

export type OcrFrame = { left: number; top: number; width: number; height: number };
export type OcrNativeResult = {
  width: number;
  height: number;
  lines: { text: string; frame?: OcrFrame }[];
};

type MlkitOcrModule = { recognize(uri: string): Promise<OcrNativeResult> };

// 앱 안에 직접 만든 네이티브 모듈 (modules/mlkit-ocr/android)
export default requireNativeModule<MlkitOcrModule>('MlkitOcr');
