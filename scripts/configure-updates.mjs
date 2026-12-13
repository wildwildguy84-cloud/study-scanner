// CI 전용: eas init 이 app.json 에 넣은 projectId 로 무선 업데이트(expo-updates) 설정을 채운다.
// runtimeVersion = app.json 의 version. 네이티브 코드(카메라·인식 모듈·라이브러리)를 바꾸면 version 을 올려야
// 예전 앱이 맞지 않는 업데이트를 받지 않는다.
import fs from 'node:fs';

const path = 'app.json';
const app = JSON.parse(fs.readFileSync(path, 'utf8'));
const expo = app.expo;
const projectId = expo?.extra?.eas?.projectId;
if (!projectId) {
  console.error('projectId 가 없어요. eas init 이 먼저 실행돼야 해요.');
  process.exit(1);
}
expo.runtimeVersion = expo.version;
expo.updates = {
  url: `https://u.expo.dev/${projectId}`,
  checkAutomatically: 'ON_LOAD',
  fallbackToCacheTimeout: 0,
  requestHeaders: { 'expo-channel-name': 'preview' },
};
fs.writeFileSync(path, JSON.stringify(app, null, 2));
console.log(`업데이트 설정 완료: runtime ${expo.runtimeVersion}, project ${projectId}`);
