import type { Q } from './types';
import type { Route } from './nav';

/** 퀴즈 화면 경로 만들기. 원본이 바뀌지 않도록 문항을 복사한다. */
export function quizRoute(qs: Q[], title: string, setId: string, opts: { retry?: boolean; back?: Route['name']; img?: boolean } = {}): Route {
  return { name: 'quiz', qs: qs.map((q) => ({ ...q })), title, setId, retry: opts.retry, back: opts.back ?? 'home', img: opts.img };
}
