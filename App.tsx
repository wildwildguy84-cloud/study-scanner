/**
 * 외울래 — 시험지·단어장을 찍으면 다시 풀 수 있는 문제로 만들어 주는 학습 앱
 *
 * 화면: 홈 → 촬영 → 추출 → 검토 → 퀴즈 → 결과, 단어장, 오답노트, 다이어리, 스티커, AI 문제 생성, 설정
 * 데이터는 기기 안 JSON 파일에만 저장된다 (src/core/store.tsx).
 */
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavProvider, useNav } from './src/core/nav';
import { StoreProvider, useStore } from './src/core/store';
import { ToastHost } from './src/core/ui';
import { Day, Diary } from './src/screens/Diary';
import Gen from './src/screens/Gen';
import { Listen, ListenPlay, Weak } from './src/screens/Listen';
import Home from './src/screens/Home';
import OcrTest from './src/screens/OcrTest';
import { Quiz, Result } from './src/screens/Quiz';
import { Review, WordReview } from './src/screens/Review';
import Scan from './src/screens/Scan';
import Settings from './src/screens/Settings';
import Shop from './src/screens/Shop';
import { WordSetup, Words, Wrong } from './src/screens/Words';

export default function App() {
  // 손글씨 글꼴. 못 불러와도(오류) 기본 글꼴로 그냥 보여 준다.
  const [fontsOk, fontErr] = useFonts({
    NanumPen: require('./assets/fonts/NanumPenScript.ttf'),
    GaeguBold: require('./assets/fonts/GaeguBold.ttf'),
  });
  if (!fontsOk && !fontErr) {
    return <View style={{ flex: 1, backgroundColor: '#FFFCF6' }} />;
  }
  return (
    <SafeAreaProvider>
      <StoreProvider
        fallback={
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFCF6' }}>
            <ActivityIndicator color="#C2456B" />
          </View>
        }
      >
        <NavProvider>
          <ToastHost>
            <Router />
          </ToastHost>
        </NavProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

export function Router() {
  const nav = useNav();
  const r = nav.route;
  const { theme } = useStore();
  let screen;
  switch (r.name) {
    case 'scan':
      screen = <Scan key={r.mode} mode={r.mode} />;
      break;
    case 'review':
      screen = <Review {...r} />;
      break;
    case 'wreview':
      screen = <WordReview {...r} />;
      break;
    case 'wsetup':
      screen = <WordSetup wsId={r.wsId} />;
      break;
    case 'quiz':
      // 같은 화면이 다시 열릴 때 이전 풀이 상태가 남지 않도록 key 로 새로 만든다
      screen = <Quiz key={`${r.setId}-${r.qs.length}-${r.qs[0]?.id}`} {...r} />;
      break;
    case 'result':
      screen = <Result r={r.r} />;
      break;
    case 'gen':
      screen = <Gen />;
      break;
    case 'words':
      screen = <Words />;
      break;
    case 'wrong':
      screen = <Wrong />;
      break;
    case 'shop':
      screen = <Shop />;
      break;
    case 'diary':
      screen = <Diary />;
      break;
    case 'day':
      screen = <Day key={r.d} d={r.d} />;
      break;
    case 'settings':
      screen = <Settings />;
      break;
    case 'listen':
      screen = <Listen />;
      break;
    case 'listenPlay':
      screen = <ListenPlay key={r.key} k={r.key} />;
      break;
    case 'weak':
      screen = <Weak />;
      break;
    case 'ocrtest':
      screen = <OcrTest onBack={nav.back} />;
      break;
    default:
      screen = <Home />;
  }
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {screen}
    </View>
  );
}
