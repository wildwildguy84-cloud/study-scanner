/** node src/data/concepts.test.ts — 힌트 개념 찾기, 힌트 속 행렬이 모두 행렬로 그려지는지 */
import assert from 'node:assert/strict';
import { LESSONS, lessonFor } from './concepts.ts';
import { splitMath } from '../logic/math.ts';

const id = (q: any) => lessonFor(q)?.id ?? null;
assert.equal(id({ stem: 'A = [[1, 2], [3, 4]]', prompt: '행렬 A의 det A 값을 쓰시오.' }), 'det');
assert.equal(id({ prompt: '2×2 행렬 A의 역행렬이 존재하지 않는 조건은?', choices: ['det A = 0'] }), 'det');
assert.equal(id({ stem: 'A = 2×3 행렬, B = 3×2 행렬', prompt: '두 행렬의 곱 AB의 크기는?' }), 'mat-mul');
assert.equal(id({ stem: 'A = [[2, 0], [0, 3]]', prompt: 'A²의 (2,2) 성분을 쓰시오.' }), 'mat-pow');
assert.equal(id({ prompt: '대한민국 임시정부가 수립된 해는?', choices: ['1910년', '1919년'] }), null);
assert.equal(id({ prompt: '아무 문제', concept: 'det' }), 'det');
// 힌트·심화 학습 글에 [[ 가 있으면 반드시 행렬로 그려져야 한다 (코드 글자로 남으면 안 됨)
for (const l of LESSONS) {
  const all = [...l.hint, ...l.sections.flatMap((s) => s.lines), ...l.practice.flatMap((p) => [p.q, p.a])];
  for (const line of all) {
    for (const sg of splitMath(line)) if (sg.kind === 'text') assert.ok(!sg.s.includes('[['), `행렬로 안 바뀐 글: ${line}`);
  }
}
console.log('힌트 개념 테스트 통과');
