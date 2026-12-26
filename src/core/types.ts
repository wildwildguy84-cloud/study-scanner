/**
 * 앱 데이터 모양. 전부 기기 안 JSON 파일 하나에 저장된다 (로그인 없음).
 */
import type { ThemeId } from './theme';

export type QType = 'mc' | 'short' | 'speak';

export type Q = {
  id: string;
  type: QType;
  no?: number; // 시험지의 원래 문항 번호
  passage?: string; // 지문
  stem?: string; // 보기 위 문장/식 (빈칸 ____ 은 화면에서 밑줄로)
  formula?: boolean; // 수식이면 고정폭 글꼴
  prompt: string; // 질문
  choices?: string[]; // 객관식 보기
  answer: number | string | null; // 객관식: 보기 번호(0부터), 그 외: 정답 문장, null = 아직 모름
  alts?: string[]; // 주관식/말하기 다른 정답
  expl?: string; // 해설
  needsFigure?: boolean; // 그림·그래프가 필요한 문항
  ai?: boolean; // AI 생성 문항
  word?: boolean; // 단어장 문항
  emoji?: string; // 이미지 연상 그림
  concept?: string; // 힌트·심화 학습 개념 id (src/data/concepts.ts). 없으면 문제 글자로 찾는다
};

export type QSet = {
  id: string;
  title: string;
  src: 'scan' | 'ai' | 'sample';
  qs: Q[];
  score: number | null;
  at: number;
};

export type Word = { term: string; mean: string; emoji?: string; pos?: string; ex?: string[] }; // pos: 품사(n. v. …), ex: 예문

export type WordSet = { id: string; title: string; words: Word[]; score: number | null; at: number };

export type WrongItem = { q: Q; my: string; n: number; at: number };

export type PlacedSticker = { s: string; x: number; y: number }; // s: 스티커 id 또는 'd:⭐'

export type DiaryEntry = { date: string; text: string; exams: string[]; st: PlacedSticker[] };

/** 듣기 학습 (src/listen) */
export type ListenState = {
  weak: Record<string, import('../listen/weak').WeakItem>; // 내 약점
  done: Record<string, string>; // 다 들은 화 → 날짜
  ans: Record<string, number>; // 화 끝 내용 확인에서 고른 답
  vans: Record<string, number>; // 화 끝 단어 확인에서 고른 답
  pos: Record<string, number>; // 화마다 이어 들을 문장
  rate: number; // 재생 속도
  auto: boolean; // 화가 끝나면 다음 화 이어서
  showKo: boolean; // 번역 같이 보기
  mine?: Record<string, MyText>; // 내가 찍은 영어 책 (휴대폰에만 저장, 밖으로 보내지 않음)
};

/** 찍은 책 한 쪽. ko 는 기기 번역을 받은 문장만 채워진다 */
export type MyText = { id: string; title: string; s: string[]; ko: (string | null)[]; at: number };

export type CreditLog = { a: number; r: string; at: number };

export type AppState = {
  v: 1;
  deviceId: string; // 익명 기기 ID (AI 서버에 크레딧 확인용으로만 보냄)
  t: ThemeId;
  credits: number;
  pro: boolean;
  streak: number;
  streakDay: string; // 마지막으로 연속 학습을 센 날 (YYYY-MM-DD)
  bonusDay: string; // 퀴즈 완료 보상을 센 날
  quizBonus: number; // 그날 받은 퀴즈 완료 보상 횟수 (하루 10회)
  sets: QSet[];
  wsets: WordSet[];
  wrong: WrongItem[];
  diary: Record<string, DiaryEntry>;
  own: string[]; // 가진 스티커 id
  log: CreditLog[];
  listen?: ListenState;
};
