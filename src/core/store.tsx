/**
 * 앱 상태 저장소. 기기 안 JSON 파일 하나(외울래-data.json)에 저장한다.
 * 로그인·서버 없이 동작. (크레딧을 서버에서 관리하는 건 서버를 붙일 때 옮긴다)
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { File, Paths } from 'expo-file-system';
import type { AppState } from './types';
import { THEMES, type Theme } from './theme';
import { BASIC_STICKERS, sampleSets, sampleWordSet } from '../data/samples';
import { dayKey } from '../logic/dates';
import { uid } from '../logic/ids';

const FILE_NAME = 'oeullae-data.json';

export function freshState(): AppState {
  return {
    v: 1,
    deviceId: uid('d'),
    t: 'blue',
    credits: 10,
    pro: false,
    streak: 0,
    streakDay: '',
    bonusDay: '',
    quizBonus: 0,
    sets: sampleSets(),
    wsets: [sampleWordSet()],
    wrong: [],
    diary: {},
    own: BASIC_STICKERS,
    log: [{ a: 10, r: '첫 실행', at: Date.now() }],
  };
}

function dataFile() {
  return new File(Paths.document, FILE_NAME);
}

async function load(): Promise<AppState> {
  try {
    const f = dataFile();
    if (!f.exists) return freshState();
    const parsed = JSON.parse(await f.text());
    if (!parsed || parsed.v !== 1) return freshState();
    return { ...freshState(), ...parsed };
  } catch {
    return freshState();
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave(s: AppState) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      const f = dataFile();
      if (!f.exists) f.create();
      await f.write(JSON.stringify(s));
    } catch {
      // 저장 실패는 다음 변경 때 다시 시도
    }
  }, 300);
}

type Ctx = {
  S: AppState;
  theme: Theme;
  /** 상태를 바꾸고 저장한다. fn 안에서 draft 를 직접 고쳐도 된다. */
  update: (fn: (draft: AppState) => void) => void;
  replace: (s: AppState) => void;
};

const StoreCtx = createContext<Ctx | null>(null);

/** initial 은 화면 점검(테스트)용. 앱에서는 비워 두면 기기 파일에서 불러온다. */
export function StoreProvider({ children, fallback, initial }: { children: ReactNode; fallback: ReactNode; initial?: AppState }) {
  const [S, setS] = useState<AppState | null>(initial ?? null);
  const ref = useRef<AppState | null>(initial ?? null);

  useEffect(() => {
    if (initial) return;
    load().then((s) => {
      ref.current = s;
      setS(s);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const update = useCallback((fn: (draft: AppState) => void) => {
    if (!ref.current) return;
    const draft: AppState = JSON.parse(JSON.stringify(ref.current));
    fn(draft);
    ref.current = draft;
    setS(draft);
    scheduleSave(draft);
  }, []);

  const replace = useCallback((s: AppState) => {
    ref.current = s;
    setS(s);
    scheduleSave(s);
  }, []);

  const value = useMemo(() => (S ? { S, theme: THEMES[S.t] ?? THEMES.blue, update, replace } : null), [S, update, replace]);
  if (!value) return <>{fallback}</>;
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider 밖에서 useStore 를 썼어요');
  return c;
}

/** 크레딧 더하기/빼기 + 기록 (draft 를 고친다) */
export function addCredit(d: AppState, a: number, r: string) {
  d.credits = Math.max(0, d.credits + a);
  d.log.unshift({ a, r, at: Date.now() });
  d.log = d.log.slice(0, 50);
}

export function todayKey() {
  return dayKey(new Date());
}
