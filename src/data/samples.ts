/**
 * 처음 설치했을 때 보여 줄 예시 세트, 십이간지 스티커, AI 서버가 없을 때 쓰는 예시 문항.
 */
import type { Q, QSet, WordSet } from '../core/types';

export const SAMPLE_QS = (): Q[] => [
  {
    id: 'smp1',
    type: 'mc',
    no: 1,
    stem: 'I ______ to the library yesterday.',
    prompt: '빈칸에 알맞은 말은?',
    choices: ['go', 'went', 'gone', 'going', 'goes'],
    answer: 1,
    expl: 'yesterday처럼 과거를 가리키는 말이 있으면 과거형 went.',
  },
  {
    id: 'smp2',
    type: 'mc',
    no: 2,
    prompt: '대한민국 임시정부가 수립된 해는?',
    choices: ['1910년', '1919년', '1945년', '1948년'],
    answer: 1,
    expl: '3·1 운동 이후 1919년 상하이에서 수립했어요.',
  },
  {
    id: 'smp3',
    type: 'short',
    no: 3,
    stem: 'A = [[1, 2], [3, 4]]',
    formula: true,
    prompt: '행렬 A의 det A 값을 쓰시오.',
    answer: '-2',
    expl: 'det A = ad − bc = 1×4 − 2×3 = −2',
  },
  {
    id: 'smp4',
    type: 'mc',
    no: 4,
    passage:
      '플라스틱은 가볍고 편리하지만, 자연으로 돌아가는 데 500년이 넘게 걸린다. 그래서 많은 나라가 일회용 플라스틱을 줄이는 정책을 펴고 있다.',
    prompt: '이 글의 주제로 가장 알맞은 것은?',
    choices: ['플라스틱이 발명된 과정', '플라스틱 사용을 줄여야 하는 까닭', '바다에 사는 생물의 종류', '재활용품을 분류하는 방법'],
    answer: 1,
    expl: '"그래서 ~ 줄이는 정책"이 중심 문장이에요.',
  },
  {
    id: 'smp5',
    type: 'speak',
    no: 5,
    stem: 'A: Who is the girl?  B: She is the girl ______ I met yesterday.',
    prompt: '빈칸을 채워 B의 문장을 소리 내어 말해 보세요.',
    answer: 'She is the girl who I met yesterday',
    alts: ['She is the girl whom I met yesterday', 'She is the girl that I met yesterday'],
    expl: '목적격 관계대명사 who(m)/that',
  },
];

export function sampleSets(): QSet[] {
  return [{ id: 'sample1', title: '예시 · 둘러보기 문제', src: 'sample', qs: SAMPLE_QS(), score: null, at: Date.now() }];
}

export function sampleWordSet(): WordSet {
  return {
    id: 'wsample1',
    title: '예시 · 영어 단어',
    score: null,
    at: Date.now(),
    words: [
      { term: 'apple', mean: '사과', emoji: '🍎' },
      { term: 'library', mean: '도서관', emoji: '🏛️' },
      { term: 'run', mean: '달리다', emoji: '🏃' },
      { term: 'be interested in', mean: '~에 관심이 있다', emoji: '🤩' },
      { term: 'travel', mean: '여행하다', emoji: '🧳' },
      { term: 'environment', mean: '환경', emoji: '🌿' },
      { term: 'bread', mean: '빵', emoji: '🍞' },
      { term: 'earth', mean: '지구', emoji: '🌍' },
    ],
  };
}

/** 이미지 연상 모드: 뜻에 맞는 그림이 사전에 있으면 보여 준다 */
const EMOJI_DICT: Record<string, string> = {
  사과: '🍎', 도서관: '🏛️', 달리다: '🏃', 여행하다: '🧳', 환경: '🌿', 빵: '🍞', 지구: '🌍', 학교: '🏫', 책: '📚',
  물: '💧', 불: '🔥', 나무: '🌳', 꽃: '🌸', 개: '🐶', 고양이: '🐱', 집: '🏠', 자동차: '🚗', 비행기: '✈️', 바다: '🌊',
  산: '⛰️', 해: '☀️', 태양: '☀️', 달: '🌙', 별: '⭐', 비: '🌧️', 눈: '❄️', 음악: '🎵', 노래하다: '🎤', 먹다: '🍽️',
  마시다: '🥤', 자다: '😴', 웃다: '😄', 울다: '😢', 친구: '🧑‍🤝‍🧑', 가족: '👪', 돈: '💰', 시간: '⏰', 컴퓨터: '💻',
  전화: '📱', 의사: '🧑‍⚕️', 선생님: '🧑‍🏫', 학생: '🧑‍🎓', 병원: '🏥', 공원: '🏞️', 축구: '⚽', 야구: '⚾', 우유: '🥛',
  계란: '🥚', 물고기: '🐟', 새: '🐦', 말: '🐴', 소: '🐮', 돼지: '🐷', 닭: '🐔', 사랑: '❤️', 행복한: '😊', 슬픈: '😢',
};

export function guessEmoji(mean: string): string | undefined {
  const m = mean.trim();
  if (EMOJI_DICT[m]) return EMOJI_DICT[m];
  const k = Object.keys(EMOJI_DICT).find((w) => m.startsWith(w));
  return k ? EMOJI_DICT[k] : undefined;
}

// ───────── 십이간지 스티커 ─────────
export const ZODIAC: [string, string, string][] = [
  ['자', '쥐', '🐭'], ['축', '소', '🐮'], ['인', '호랑이', '🐯'], ['묘', '토끼', '🐰'], ['진', '용', '🐲'], ['사', '뱀', '🐍'],
  ['오', '말', '🐴'], ['미', '양', '🐑'], ['신', '원숭이', '🐵'], ['유', '닭', '🐔'], ['술', '개', '🐶'], ['해', '돼지', '🐷'],
];

export type Rarity = 'basic' | 'rare' | 'legend';
export type Sticker = { id: string; a: string; n: string; e: string; r: Rarity; p: number; rel?: string };

/** 전설 스티커는 2027년 1월부터 매달 하나씩 열린다 */
export const STICKERS: Sticker[] = ZODIAC.flatMap(([a, n, e], i) => [
  { id: `${i}b`, a, n, e, r: 'basic' as const, p: 0 },
  { id: `${i}r`, a, n, e, r: 'rare' as const, p: 30 },
  { id: `${i}l`, a, n, e, r: 'legend' as const, p: 50, rel: `2027-${String(i + 1).padStart(2, '0')}-01` },
]);

export const BASIC_STICKERS = STICKERS.filter((s) => s.r === 'basic').map((s) => s.id);

export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);

export const DECO = ['⭐', '📌', '✏️', '📚', '💯', '🎯', '🌸', '☀️', '🌙', '❤️', '✅', '🔥'];

// ───────── AI 서버가 없을 때 쓰는 예시 문항 ─────────
const GEN_MATRIX: Omit<Q, 'id'>[] = [
  { type: 'mc', stem: 'A = 2×3 행렬, B = 3×2 행렬', formula: true, prompt: '두 행렬의 곱 AB의 크기는?', choices: ['2×3', '3×3', '2×2', '3×2'], answer: 2, expl: '(m×n)(n×p) → m×p' },
  { type: 'mc', prompt: '2×2 행렬 A의 역행렬이 존재하지 않는 조건은?', choices: ['det A = 0', 'det A > 0', 'A가 영행렬이 아님', '모든 성분이 양수'], answer: 0, expl: 'det A = 0이면 역행렬이 없어요.' },
  { type: 'mc', prompt: '행렬의 곱셈에 대한 설명으로 옳은 것은?', choices: ['항상 AB = BA', '일반적으로 AB ≠ BA', 'AB가 정의되면 BA도 정의됨', '같은 위치끼리 곱한다', '항등행렬은 없다'], answer: 1, expl: '교환법칙이 성립하지 않아요.' },
  { type: 'short', stem: 'A = [[2, 0], [0, 3]]', formula: true, prompt: 'A²의 (2,2) 성분을 쓰시오.', answer: '9', expl: '대각 성분끼리 제곱: 3² = 9' },
  { type: 'mc', stem: 'A = [[1, 2], [3, 4]]', formula: true, prompt: 'det A의 값은?', choices: ['-2', '2', '-5', '5'], answer: 0, expl: '1×4 − 2×3 = −2' },
];

export function offlineGenerate(topic: string, n: number): Q[] {
  const base: Omit<Q, 'id'>[] = topic.includes('행렬')
    ? GEN_MATRIX
    : [
        { type: 'mc', prompt: `'${topic}'을(를) 처음 공부할 때 먼저 할 일은?`, choices: ['핵심 개념의 정의와 범위 확인', '기출 정답만 외우기', '해설 건너뛰기', '여러 단원 섞어 풀기'], answer: 0, expl: '정의와 범위부터 잡아요.' },
        { type: 'mc', prompt: `'${topic}' 문제를 틀렸을 때 가장 좋은 복습은?`, choices: ['틀린 이유를 적고 같은 유형 다시 풀기', '정답만 외우기', '다음 단원으로 넘어가기', '문제를 통째로 외우기'], answer: 0, expl: '오답 이유를 적고 같은 유형을 다시 풀어요.' },
        { type: 'mc', prompt: `'${topic}' 이해도를 가장 잘 확인하는 방법은?`, choices: ['스스로 문제를 만들어 풀기', '교재 다시 읽기', '해설 정독', '형광펜 칠하기'], answer: 0, expl: '직접 문제를 낼 수 있으면 이해한 거예요.' },
      ];
  const out: Q[] = [];
  for (let i = 0; i < n; i++) out.push({ ...base[i % base.length], id: `g${Date.now().toString(36)}${i}`, ai: true });
  return out;
}
