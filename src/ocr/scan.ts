/**
 * 시험지 촬영(ML Kit 문서 스캐너: 자동 인식 · 경계/곡면 보정) 과 앨범 가져오기
 */
import DocumentScanner, { ResponseType, ScanDocumentResponseStatus } from 'react-native-document-scanner-plugin';
import * as ImagePicker from 'expo-image-picker';

export const MAX_PAGES = 20;

export async function scanWithCamera(): Promise<string[]> {
  const { scannedImages, status } = await DocumentScanner.scanDocument({
    maxNumDocuments: MAX_PAGES,
    croppedImageQuality: 100,
    responseType: ResponseType.ImageFilePath,
  });
  if (status === ScanDocumentResponseStatus.Cancel || !scannedImages) return [];
  return scannedImages.map((p) => (p.startsWith('file://') ? p : `file://${p}`));
}

export async function pickFromAlbum(): Promise<string[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: MAX_PAGES,
    quality: 1,
  });
  if (res.canceled) return [];
  return res.assets.map((a) => a.uri);
}
