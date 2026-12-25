/** node src/logic/math.test.ts */
import assert from 'node:assert/strict';
import { splitMath } from './math.ts';

assert.deepEqual(splitMath('A = [[1, 2], [3, 4]]'), [{ kind: 'text', s: 'A = ' }, { kind: 'matrix', rows: [['1', '2'], ['3', '4']] }]);
assert.deepEqual(splitMath('[[2,0],[0,3]]의 제곱'), [{ kind: 'matrix', rows: [['2', '0'], ['0', '3']] }, { kind: 'text', s: '의 제곱' }]);
assert.deepEqual(splitMath('B = [1 2 3; 4 5 6]')[1], { kind: 'matrix', rows: [['1', '2', '3'], ['4', '5', '6']] });
assert.deepEqual(splitMath('C = (a b; c d)')[1], { kind: 'matrix', rows: [['a', 'b'], ['c', 'd']], paren: true });
assert.deepEqual(splitMath('A = [[-1, 0], [0, -1]], B = [[1, 1], [0, 1]]').filter((s) => s.kind === 'matrix').length, 2);
// 행렬이 아닌 것
assert.deepEqual(splitMath('A = 2×3 행렬, B = 3×2 행렬'), [{ kind: 'text', s: 'A = 2×3 행렬, B = 3×2 행렬' }]);
assert.deepEqual(splitMath('구간 [1, 3]에서'), [{ kind: 'text', s: '구간 [1, 3]에서' }]);
assert.deepEqual(splitMath('[[1, 2], [3]]'), [{ kind: 'text', s: '[[1, 2], [3]]' }], '행마다 칸 수가 다르면 글자 그대로');
console.log('행렬 표시 테스트 통과');
