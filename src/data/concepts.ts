/**
 * 문제 아래 "hint" 와 심화 학습 내용.
 * 문제 글자에 개념 낱말(det, 행렬의 곱, A² …)이 있으면 그 개념의 힌트를 보여 준다.
 * 힌트는 정답을 알려 주지 않고, 개념과 구하는 방법만 알려 준다.
 * 행렬은 [[1, 2], [3, 4]] 처럼 적으면 화면에서 괄호 모양으로 그려진다 (src/core/math.tsx).
 */
import type { Q } from '../core/types';

export type Lesson = {
  id: string;
  title: string; // 개념 이름
  hint: string[]; // 힌트 (짧게, 줄마다)
  sections: { h: string; lines: string[] }[]; // 심화 학습
  practice: { q: string; a: string }[]; // 직접 해 보기
};

export const LESSONS: Lesson[] = [
  {
    id: 'det',
    title: '행렬식 det',
    hint: [
      'det A 는 행렬 A 의 행렬식이에요. 정사각행렬 하나에 수 하나를 대응시킨 값이에요.',
      '2×2 행렬 [[a, b], [c, d]] 이면',
      'det A = ad − bc',
      '왼쪽 위 × 오른쪽 아래에서, 오른쪽 위 × 왼쪽 아래를 빼요.',
    ],
    sections: [
      {
        h: '행렬식이 뭐예요?',
        lines: [
          '정사각행렬(행과 열의 수가 같은 행렬)에 수 하나를 정해 주는 규칙이에요.',
          '기호는 det A 또는 |A| 로 써요. det 는 determinant(결정하는 것)의 줄임말이에요.',
        ],
      },
      {
        h: '2×2 행렬에서 구하는 법',
        lines: [
          '[[a, b], [c, d]] 에서 대각선 두 개를 봐요.',
          '1) ↘ 방향 곱: a × d',
          '2) ↙ 방향 곱: b × c',
          '3) 첫째에서 둘째를 빼요: ad − bc',
          '예) [[1, 2], [3, 4]] → 1×4 − 2×3 = 4 − 6 = −2',
        ],
      },
      {
        h: '어디에 쓰나요?',
        lines: [
          'det A ≠ 0 이면 역행렬이 있어요. 이때 A⁻¹ = (1 / det A) × [[d, −b], [−c, a]]',
          'det A = 0 이면 역행렬이 없어요.',
          '두 열이 만드는 평행사변형의 넓이는 |det A| 와 같아요.',
        ],
      },
      {
        h: '자주 하는 실수',
        lines: ['ad + bc 처럼 더해 버리기', 'bc − ad 처럼 빼는 순서를 바꾸기', '음수가 있을 때 부호 놓치기: (−2)×3 = −6'],
      },
    ],
    practice: [
      { q: '[[2, 5], [1, 3]] 의 행렬식은?', a: '2×3 − 5×1 = 6 − 5 = 1' },
      { q: '[[4, 2], [6, 3]] 의 행렬식은? 역행렬이 있을까요?', a: '4×3 − 2×6 = 12 − 12 = 0 이라서 역행렬이 없어요.' },
    ],
  },
  {
    id: 'mat-mul',
    title: '행렬의 곱셈',
    hint: [
      '(m×n) 행렬과 (n×p) 행렬을 곱하면 (m×p) 행렬이 돼요.',
      '앞 행렬의 열 수와 뒤 행렬의 행 수가 같아야 곱할 수 있어요.',
      'AB 의 (i, j) 성분 = A 의 i 행과 B 의 j 열을 차례로 곱해서 더한 값',
    ],
    sections: [
      {
        h: '곱할 수 있는지 먼저 보기',
        lines: ['A 가 m×n, B 가 n×p 이면 AB 는 m×p 예요.', '가운데 두 수(n)가 같아야 곱할 수 있어요. 2×3 과 3×2 → 2×2'],
      },
      {
        h: '성분 하나씩 구하기',
        lines: [
          '[[1, 2], [3, 4]] × [[5, 6], [7, 8]]',
          '(1,1): 1×5 + 2×7 = 19',
          '(1,2): 1×6 + 2×8 = 22',
          '(2,1): 3×5 + 4×7 = 43',
          '(2,2): 3×6 + 4×8 = 50',
          '답: [[19, 22], [43, 50]]',
        ],
      },
      {
        h: '꼭 기억할 성질',
        lines: ['일반적으로 AB ≠ BA (곱하는 순서를 바꾸면 달라져요)', 'AB 가 정의돼도 BA 는 정의되지 않을 수 있어요.', '같은 위치끼리 곱하는 게 아니에요.'],
      },
    ],
    practice: [
      { q: '[[1, 0], [2, 1]] × [[3, 1], [0, 2]] 는?', a: '[[3, 1], [6, 4]]  (예: (2,2) = 2×1 + 1×2 = 4)' },
      { q: '3×2 행렬과 2×4 행렬을 곱하면 크기는?', a: '3×4' },
    ],
  },
  {
    id: 'mat-pow',
    title: '행렬의 거듭제곱',
    hint: ['A² = A × A 예요. 같은 행렬을 한 번 더 곱해요.', '대각행렬(대각선 밖이 모두 0)은 대각선 위 수만 각각 제곱하면 돼요.'],
    sections: [
      {
        h: 'A² 구하는 법',
        lines: ['A² = A × A 이므로 행렬의 곱셈 규칙대로 구해요.', '예) [[1, 1], [0, 1]]² = [[1, 2], [0, 1]]', '(1,2): 1×1 + 1×1 = 2'],
      },
      {
        h: '대각행렬은 쉬워요',
        lines: ['[[a, 0], [0, d]]² = [[a², 0], [0, d²]]', '예) [[2, 0], [0, 3]]² = [[4, 0], [0, 9]]'],
      },
      {
        h: '자주 하는 실수',
        lines: ['대각행렬이 아닌데 성분마다 제곱하기 → 꼭 행렬 곱셈으로 구해요.'],
      },
    ],
    practice: [
      { q: '[[3, 0], [0, −1]]² 는?', a: '[[9, 0], [0, 1]]' },
      { q: '[[1, 2], [0, 1]]² 의 (1,2) 성분은?', a: '1×2 + 2×1 = 4' },
    ],
  },
];

const byId = (id: string): Lesson | null => LESSONS.find((l) => l.id === id) ?? null;

/** 문제에 맞는 개념. 없으면 null */
export function lessonFor(q: Pick<Q, 'prompt' | 'stem' | 'passage' | 'choices'> & { concept?: string }): Lesson | null {
  if (q.concept) return byId(q.concept) ?? null;
  const text = [q.passage, q.stem, q.prompt, ...(q.choices ?? [])].filter(Boolean).join(' ');
  const matrixy = /행렬|matrix|\[\s*\[/i.test(text);
  if (/\bdet\b|행렬식|역행렬|determinant/i.test(text)) return byId('det');
  if (matrixy && /A\s*[²³]|A\s*\^\s*\d|거듭제곱|제곱/.test(text)) return byId('mat-pow');
  if (matrixy && /곱|AB|BA|\d\s*[×x]\s*\d/.test(text)) return byId('mat-mul');
  return null;
}
