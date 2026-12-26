/**
 * 내 약점: 듣다가 모르는 걸 알아서 모으고 1·3·7·14·30일 간격으로 다시 보여 준다.
 * 모이는 것: 누른 단어, 번역해 본 문장, ▶로 다시 들은 문장, 화 끝 단어·내용 확인에서 틀린 것.
 * 외부 라이브러리 없이 Node 에서 테스트한다 (weak.test.ts).
 */
export type WeakItem = {
  k: string; // 'w:nightmare' 또는 's:<영어 문장>'
  en: string; // 단어 또는 문장
  ko: string; // 뜻 또는 번역
  src?: string; // 단어가 나온 문장
  box: number; // 0 새로 모음 · 1~3 익히는 중 · 4 이상 외움
  due: string; // 다음 복습 날 YYYY-MM-DD
  at: number;
  why: string; // 모인 까닭 (누른 단어, 번역해 본 문장 …)
};
export const INTERVALS = [0, 1, 3, 7, 14, 30];

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 새로 모으거나, 이미 있으면 다시 처음 단계로 (오늘 복습) */
export function collect(list: Record<string, WeakItem>, it: Omit<WeakItem, 'box' | 'due' | 'at'>, today: string, now = Date.now()) {
  const old = list[it.k];
  if (old) {
    old.box = Math.min(old.box, 1);
    old.due = today;
    if (it.ko) old.ko = it.ko;
    return old;
  }
  return (list[it.k] = { ...it, box: 0, due: today, at: now });
}

export const dueItems = (list: Record<string, WeakItem>, today: string) =>
  Object.values(list)
    .filter((x) => x.due <= today)
    .sort((a, b) => a.box - b.box || a.at - b.at);

/** 복습 결과: 알았으면 다음 간격으로, 몰랐으면 처음부터 */
export function grade(it: WeakItem, knew: boolean, today: string) {
  if (knew) {
    it.box = Math.min(INTERVALS.length - 1, it.box + 1);
    it.due = addDays(today, INTERVALS[it.box]);
  } else {
    it.box = 0;
    it.due = today;
  }
}

export const stage = (it: WeakItem) => (it.box >= 4 ? '외움' : it.box >= 1 ? '익히는 중' : '새로 모음');
