# 외울래 (v0.2)

시험지·단어장을 찍으면 다시 풀 수 있는 문제로 만들어 주는 학습 앱. 로그인 없이 기기 안에만 저장.

## 화면
홈(오늘의 복습·크레딧·통계) → 시험지/단어장 촬영(최대 20장) → 추출(기기 안 ML Kit, 무료 / AI 정밀 추출) →
검토(글자 고치기·정답 지정·문항 추가/삭제) → 퀴즈(객관식·주관식·말하기) → 결과(크레딧 보상·오답 다시 풀기),
단어장(객관식/주관식·이미지 연상), 오답노트, 다이어리(시험 D-day·스티커 끌어 붙이기), 십이간지 스티커, AI 문제 생성, 설정(테마 3종·백업·정책·인식 테스트)

## 구조
| 폴더 | 내용 |
|---|---|
| `App.tsx` | 화면 이동 |
| `src/core/` | 저장소(기기 JSON 파일), 테마, 공용 화면 조각, 화면 이동 |
| `src/screens/` | 화면들 (`OcrTest.tsx` 는 1단계 인식 테스트 화면, 설정에서 열림) |
| `src/logic/` | 채점·보상·단어 나누기·날짜 (휴대폰 없이 `npm test`) |
| `src/ai/client.ts` | AI 서버 호출 (주소가 없으면 AI 기능은 '준비 중') |
| `server/` | AI 서버 초안 (Gemini 키는 여기에만, 아직 배포 안 함) |
| `src/ocr/`, `src/parser/`, `modules/mlkit-ocr/` | 1단계 그대로: 촬영·기기 안 글자 인식·문항 파서 |

v0.2 는 새 네이티브 라이브러리를 넣지 않았다 → 이미 설치한 테스트 앱에 **무선 업데이트**로 반영 가능.
앱 이름(외울래)은 다음 APK 빌드부터 홈 화면 아이콘에 반영된다.

아직 안 된 것: 실제 결제(PRO)·광고, 서버 크레딧, 그림 부분 잘라 저장, 다이어리 이미지 공유, 실기기 검증.

---

# (1단계 기록) 시험지 인식 테스트 앱

목표: **실제 시험지를 찍었을 때 기기 안 글자 인식(0원)으로 문항이 제대로 나뉘는지 확인하기.**
저장·퀴즈·크레딧은 이 결과를 보고 다음 단계에서 만든다.

## 들어 있는 것

| 파일 | 역할 |
|---|---|
| `App.tsx` | 촬영/앨범 → 인식 → 결과 확인 화면 (원문 보기, 결과 공유) |
| `src/ocr/scan.ts` | ML Kit 문서 스캐너(자동 인식·경계 보정, 최대 20장) + 앨범 가져오기 |
| `src/ocr/recognize.ts` | ML Kit 한국어 글자 인식. 인식 직후 사진 삭제 |
| `src/parser/parser.ts` | 문항 파서: 잡음 줄 제거, 2단 정렬, 문항 번호, ①~⑤/(1)~(5) 보기, 정답표, 지문/질문 분리, 지시문 생략, 그림 필요 감지, 신뢰도 |
| `src/parser/parser.test.ts` | 파서 테스트 9개 (휴대폰 없이 `node src/parser/parser.test.ts`) |
| `eas.json` | 클라우드 빌드 설정 |

## 직접 해야 하는 일

ML Kit는 네이티브 기능이라 **Expo Go 앱으로는 안 돌아가고, 개발용 앱(APK)을 한 번 빌드해야 함.**
Android Studio 없이 Expo 클라우드 빌드(무료)로 할 수 있다.

### 1. 준비 (한 번만)
- 컴퓨터에 Node.js LTS 설치 (https://nodejs.org)
- https://expo.dev 가입
- Android 폰 (테스트용)

### 2. 프로젝트 만들기
```bash
npx create-expo-app@latest study-scanner --template blank-typescript
cd study-scanner
npx expo install expo-dev-client expo-image-picker expo-file-system expo-status-bar
npm install @react-native-ml-kit/text-recognition react-native-document-scanner-plugin
```
그다음 이 폴더의 `App.tsx`, `src/`, `eas.json` 을 프로젝트에 덮어쓰기.

### 3. `app.json` 수정
`"expo"` 안에 아래를 추가 (패키지 이름은 원하는 걸로):
```json
"android": { "package": "com.pogeun.studymate" },
"plugins": [
  ["expo-image-picker", { "photosPermission": "시험지 사진을 불러오기 위해 앨범 접근이 필요해요." }]
]
```

### 4. 개발용 앱 빌드 → 폰에 설치
```bash
npx eas-cli login
npx eas-cli build --profile development --platform android
```
10~20분 뒤 나오는 링크(QR)를 폰으로 열어 APK 설치.

### 5. 실행
```bash
npx expo start --dev-client
```
폰에 설치한 앱에서 QR을 찍으면 연결된다. 이후 코드 수정은 저장만 하면 바로 반영(재빌드 불필요).
네이티브 라이브러리를 새로 추가할 때만 4번을 다시 한다.

## 테스트 방법

다양한 시험지 **10장 이상** 찍어보기:
- 1단 / 2단 편집
- 수학(수식), 국어·영어(긴 지문), 과학(그림·표)
- 손글씨로 풀이·체크가 많은 것 / 깨끗한 것
- 정답표가 있는 페이지

각각 **`결과 공유`** 를 눌러 나온 텍스트를 Claude에게 붙여넣기 → 틀린 부분을 보고 파서를 고친다.
(사진 자체는 공유하지 않아도 됨. 원문 + 나뉜 결과만 있으면 고칠 수 있음)

확인할 것:
1. 한글·숫자가 원문에서 얼마나 정확한가 (원문 보기)
2. 문항 번호가 빠짐없이 나뉘는가
3. 보기 ①~⑤가 제대로 나뉘는가 (원문자 인식이 가장 불안한 부분)
4. 2단 시험지 순서가 맞는가
5. 한 장당 몇 초 걸리는가

## 다음 단계
- 2단계: 검토 화면(오타 수정·정답 지정), 기기 저장, 도형 부분 잘라 저장
- 3단계: 퀴즈 풀이(5지선다 UI), 오답노트
