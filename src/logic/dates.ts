/** 날짜 도우미 (기기 시간대 기준) */
export const WD = ['일', '월', '화', '수', '목', '금', '토'];

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function fromKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** a 에서 b 까지 며칠 (b 가 뒤면 양수) */
export function daysBetween(a: string, b: string): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 864e5);
}

export function prevDayKey(k: string): string {
  const d = fromKey(k);
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

export function dDay(n: number): string {
  return n === 0 ? 'D-DAY' : n > 0 ? `D-${n}` : `D+${-n}`;
}
