/**
 * 간단한 화면 이동 (외부 내비게이션 라이브러리 없이). 안드로이드 뒤로 버튼을 지원한다.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler } from 'react-native';
import type { Q, Word } from './types';
import type { Bonus } from '../logic/rewards';

export type QuizResult = {
  title: string;
  setId: string;
  total: number;
  correct: number;
  wrong: [Q, string][];
  bonus: Bonus[];
  back: Route['name'];
};

export type Route =
  | { name: 'home' }
  | { name: 'scan'; mode: 'quiz' | 'word' | 'book' }
  | { name: 'review'; title: string; qs: Q[]; ai: boolean; shots: number; confidence?: number; warnings?: string[]; rawText?: string; book?: { title: string; s: string[] } }
  | { name: 'wreview'; title: string; words: Word[]; ai: boolean; shots: number; rawText?: string }
  | { name: 'wsetup'; wsId: string }
  | { name: 'quiz'; qs: Q[]; title: string; setId: string; retry?: boolean; back: Route['name']; img?: boolean }
  | { name: 'result'; r: QuizResult }
  | { name: 'gen' }
  | { name: 'words' }
  | { name: 'wrong' }
  | { name: 'shop' }
  | { name: 'diary' }
  | { name: 'day'; d: string }
  | { name: 'settings' }
  | { name: 'ocrtest' }
  | { name: 'listen' }
  | { name: 'listenPlay'; key: string }
  | { name: 'weak' };

type Nav = {
  route: Route;
  /** 새 화면으로 */
  go: (r: Route) => void;
  /** 현재 화면을 바꿔치기 (예: 퀴즈 → 결과) */
  replace: (r: Route) => void;
  back: () => void;
  /** 홈까지 비우고 이 화면으로 */
  reset: (r?: Route) => void;
};

const NavCtx = createContext<Nav | null>(null);

/** initial 은 화면 점검(테스트)용 */
export function NavProvider({ children, initial }: { children: ReactNode; initial?: Route[] }) {
  const [stack, setStack] = useState<Route[]>(initial ?? [{ name: 'home' }]);
  const depth = useRef(1);
  depth.current = stack.length;
  const go = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const replace = useCallback((r: Route) => setStack((s) => [...s.slice(0, -1), r]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const reset = useCallback((r?: Route) => setStack(r && r.name !== 'home' ? [{ name: 'home' }, r] : [{ name: 'home' }]), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (depth.current <= 1) return false; // 홈에서는 앱 종료 (기본 동작)
      setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
      return true;
    });
    return () => sub.remove();
  }, []);

  const route = stack[stack.length - 1];
  const value = useMemo(() => ({ route, go, replace, back, reset }), [route, go, replace, back, reset]);
  return <NavCtx.Provider value={value}>{children}</NavCtx.Provider>;
}

export function useNav() {
  const n = useContext(NavCtx);
  if (!n) throw new Error('NavProvider 밖');
  return n;
}
