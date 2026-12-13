/**
 * 시험지 촬영(ML Kit 문서 스캐너: 자동 인식 · 경계/곡면 보정) 과 앨범 가져오기
 * 문서 스캐너가 기기에서 실패하면 일반 카메라 촬영으로 대신한다.
 */
import DocumentScanner, { ResponseType, ScanDocumentResponseStatus } from 'react-native-document-scanner-plugin';
import * as ImagePicker from 'expo-image-picker';

export const MAX_PAGES = 20;

export type ScanResult = { uris: string[]; note?: string };

export async function scanWithCamera(): Promise<ScanResult> {
  try {
    const res = await DocumentScanner.scanDocument({
      maxNumDocuments: MAX_PAGES,
      croppedImageQuality: 100,
      responseType: ResponseType.ImageFilePath,
    });
    if (!res || res.status === ScanDocumentResponseStatus.Cancel || !res.scannedImages) return { uris: [] };
    return { uris: res.scannedImages.map((p) => (p.startsWith('file://') ? p : `file://${p}`)) };
  } catch (e: any) {
    // 문서 스캐너 실패 → 일반 카메라로 한 장 촬영
    const uris = await plainCamera();
    return { uris, note: `문서 스캐너 실패(${String(e?.message ?? e)}), 일반 카메라로 촬영했어요` };
  }
}

async function plainCamera(): Promise<string[]> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new Error('카메라 권한이 없어요. 설정에서 허용해 주세요');
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled) return [];
  return res.assets.map((a) => a.uri);
}

export async function pickFromAlbum(): Promise<ScanResult> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: MAX_PAGES,
    quality: 1,
  });
  if (res.canceled) return { uris: [] };
  return { uris: res.assets.map((a) => a.uri) };
}
