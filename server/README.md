# 외울래 AI 서버 (초안)

앱의 AI 기능(문제 생성, 정밀 추출)을 위한 작은 서버. **아직 배포하지 않았다.**

- 앱에 Gemini 키를 넣으면 누구나 앱을 뜯어 키를 꺼낼 수 있어서, 키는 이 서버에만 둔다.
- 형식: Cloudflare Workers (`worker.js` 한 파일). 다른 곳에 올려도 `fetch` 핸들러만 맞추면 된다.
- 요청: `POST /v1/generate {deviceId, topic, count}` → `{questions}`, `POST /v1/extract {deviceId, mode, images[base64]}` → `{questions}` 또는 `{words}`

## 켜는 순서 (사용자 결정 필요)
1. Google AI Studio 에서 Gemini API 키 발급 (사용량에 따라 요금이 생길 수 있음)
2. Cloudflare 에 Worker 만들고 `worker.js` 붙여 넣기, 비밀 값 `GEMINI_API_KEY` 등록
3. GitHub 저장소 › Settings › Variables 에 `EXPO_PUBLIC_API_URL` = Worker 주소 등록 → 다음 업데이트부터 AI 켜짐

## 출시 전에 더 필요한 것
- 기기별 크레딧을 서버에서 확인·차감 (지금은 앱 안에서만 셈 → 서버 주소만 알면 무료로 부를 수 있음)
- 호출 횟수 제한
