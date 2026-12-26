/**
 * 듣기 학습: 서가 → 한 화 듣기 → 내 약점 복습
 * 단어를 누르면 뜻, 문장을 길게 누르면 번역. 모르는 건 알아서 '내 약점'에 모이고 1·3·7·14·30일 간격으로 복습.
 * 화 끝 확인 문제는 보상일 뿐이라, 안 풀어도 다음 화로 넘어간다.
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useNav } from '../core/nav';
import { todayKey, useStore } from '../core/store';
import { HAND, PEN } from '../core/theme';
import type { AppState, ListenState } from '../core/types';
import { Btn, Card, Header, Highlight, Icon, LabelTape, Memo, Row, Screen, SectionTitle, Seg, Switch, T, Tag, useT, useToast } from '../core/ui';
import { canTranslate, translateEnKo } from '../../modules/mlkit-ocr';
import { BOOKS, findAny, findEpisode } from '../listen/content';
import { gloss, tokenize } from '../listen/gloss';
import { canSpeak, speak, stopSpeaking, wait } from '../listen/speech';
import { collect, dueItems, grade, stage, type WeakItem } from '../listen/weak';
import { uid } from '../logic/ids';

export function listenOf(d: AppState): ListenState {
  if (!d.listen) d.listen = { weak: {}, done: {}, ans: {}, vans: {}, pos: {}, rate: 0.9, auto: true, showKo: false };
  return d.listen;
}
/** 찍은 책 쪽을 저장하고 id 를 돌려준다 */
export function addMine(d: AppState, b: { title: string; s: string[] }): string {
  const l = listenOf(d);
  if (!l.mine) l.mine = {};
  const id = uid('b');
  l.mine[id] = { id, title: b.title, s: b.s, ko: b.s.map(() => null), at: Date.now() };
  return id;
}
const EMPTY: ListenState = { weak: {}, done: {}, ans: {}, vans: {}, pos: {}, rate: 0.9, auto: true, showKo: false };

// ───────── 서가 ─────────
export function Listen() {
  const t = useT();
  const nav = useNav();
  const { S, update } = useStore();
  const L = S.listen ?? EMPTY;
  const mine = Object.values(L.mine ?? {}).sort((a, b) => b.at - a.at);
  const due = dueItems(L.weak, todayKey()).length;
  const total = Object.keys(L.weak).length;
  return (
    <Screen>
      <Header title="듣기 학습" onBack={() => nav.back()} />
      <Highlight size={28}>고전으로 영어 듣기</Highlight>
      <T size={12.5} c="tx2" style={{ marginTop: 6 }}>
        짧은 화를 영어 원문으로 들어요. 단어를 누르면 뜻이, 문장을 길게 누르면 번역이 나와요. 모르는 건 알아서 내 약점에 모여요.
      </T>
      {!canSpeak ? (
        <Card tone="sf2" style={{ marginTop: 10 }}>
          <T size={12} c="tx2">
            지금 앱에는 낭독 소리가 없어서 글로만 볼 수 있어요. 테스트 앱 8을 설치하면 소리가 나요.
          </T>
        </Card>
      ) : null}
      <Memo i={0} tape="left" tilt={-0.8} style={{ marginTop: 14 }} onPress={() => nav.go({ name: 'weak' })}>
        <Row>
          <View style={{ flex: 1 }}>
            <T hand size={17}>
              내 약점 복습
            </T>
            <T size={12} c="heroS">
              {total ? `오늘 복습할 것 ${due}개 · 모두 ${total}개` : '듣다가 모르는 게 생기면 여기에 모여요'}
            </T>
          </View>
          <Icon name="bulb" size={26} color={t_gold} />
        </Row>
      </Memo>
      <SectionTitle title="내가 찍은 영어 책" right={mine.length ? `${mine.length}쪽` : undefined} />
      {mine.map((m) => (
        <Row key={m.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: t.ln }} gap={8}>
          <Pressable onPress={() => nav.go({ name: 'listenPlay', key: `mine:${m.id}` })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 }} accessibilityRole="button">
            <Icon name="book" size={20} />
            <View style={{ flex: 1 }}>
              <T hand size={15} lines={1}>
                {m.title}
              </T>
              <T size={11} c="tx3">
                {m.s.length}문장 · {L.done[`mine:${m.id}`] ? '다 들음' : `${(L.pos[`mine:${m.id}`] ?? 0) + 1}번째 문장부터`}
              </T>
            </View>
          </Pressable>
          <Pressable
            hitSlop={8}
            accessibilityLabel={`${m.title} 지우기`}
            onPress={() =>
              Alert.alert('이 책 쪽을 지울까요?', m.title, [
                { text: '취소', style: 'cancel' },
                { text: '지우기', style: 'destructive', onPress: () => update((d) => void delete listenOf(d).mine?.[m.id]) },
              ])
            }
          >
            <Icon name="close" size={16} color={t.tx3} />
          </Pressable>
        </Row>
      ))}
      <Btn label="영어 책 쪽 찍기" icon="camera" kind="secondary" small style={{ marginTop: 8 }} onPress={() => nav.go({ name: 'scan', mode: 'book' })} />
      <T size={11} c="tx3" style={{ marginTop: 4 }}>
        찍은 책은 이 휴대폰에만 저장되고 어디에도 올리지 않아요.
      </T>
      <SectionTitle title="고전 서가" />
      {BOOKS.map((b, bi) => (
        <View key={b.id} style={{ marginTop: 12 }}>
          <Memo color={b.color} tape={bi % 2 ? 'right' : undefined} tilt={bi % 2 ? 0.6 : -0.4}>
            <T hand size={17}>
              {b.ko}
            </T>
            <T size={11.5} c="tx2">
              {b.title} · {b.by}
            </T>
            <Row style={{ marginTop: 6, flexWrap: 'wrap' }} gap={6}>
              <Tag label={`난이도 ${b.level}`} tone="m" />
            </Row>
            <View style={{ marginTop: 8, gap: 6 }}>
              {b.eps.map((e) => {
                const done = !!L.done[e.key];
                const at = L.pos[e.key] ?? 0;
                return (
                  <Pressable
                    key={e.key}
                    onPress={() => nav.go({ name: 'listenPlay', key: e.key })}
                    accessibilityRole="button"
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, opacity: pressed ? 0.6 : 1 })}
                  >
                    <Icon name={done ? 'check' : 'book'} size={20} color={done ? '#2E8A5E' : undefined} />
                    <T hand size={15} style={{ flex: 1 }}>
                      {e.title}
                    </T>
                    <T size={11} c="tx3">
                      {done ? '다 들음' : at ? `${at}/${e.s.length}문장` : `${e.s.length}문장`}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          </Memo>
        </View>
      ))}
      <T size={10.5} c="tx3" style={{ marginTop: 14 }}>
        영어 원문은 저작권이 끝난 작품의 첫머리예요. 번역과 단어 뜻은 외울래가 직접 썼어요.
      </T>
    </Screen>
  );
}
const t_gold = '#E9A21B';

// ───────── 한 화 듣기 ─────────
export function ListenPlay({ k }: { k: string }) {
  const t = useT();
  const nav = useNav();
  const toast = useToast();
  const { S, update } = useStore();
  const L = S.listen ?? EMPTY;
  const found = findAny(k, L.mine);
  const [busyKo, setBusyKo] = useState<number | null>(null);
  const [i, setI] = useState(() => Math.min(L.pos[k] ?? 0, (found?.ep.s.length ?? 1) - 1));
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [word, setWord] = useState<{ w: string; m: string | null; src: string } | null>(null);
  const [ended, setEnded] = useState(!!L.done[k]);
  const run = useRef(0);
  const scroll = useRef<ScrollView>(null);
  // 듣는 도중에 바꾼 설정(번역 같이 듣기·속도)이 바로 반영되게 최신 값을 따로 둔다 (12-26: 켜도 번역을 안 읽던 문제)
  const live = useRef(L);
  live.current = L;

  useEffect(() => () => {
    run.current++;
    stopSpeaking();
  }, []);

  if (!found) {
    return (
      <Screen>
        <Header title="듣기" onBack={() => nav.back()} />
        <T>이 화를 찾지 못했어요</T>
      </Screen>
    );
  }
  const { book, ep, index } = found;
  const next = book.eps[index + 1];

  function addWeak(it: Omit<WeakItem, 'box' | 'due' | 'at'>) {
    update((d) => void collect(listenOf(d).weak, it, todayKey()));
  }
  function savePos(n: number) {
    update((d) => void (listenOf(d).pos[k] = n));
  }
  function finish() {
    setEnded(true);
    update((d) => {
      const l = listenOf(d);
      l.done[k] = todayKey();
      l.pos[k] = 0;
    });
  }

  async function playFrom(start: number) {
    if (!canSpeak) {
      toast('테스트 앱 8을 설치하면 소리가 나요');
      return;
    }
    const me = ++run.current;
    stopSpeaking();
    setPlaying(true);
    try {
      for (let n = start; n < ep.s.length; n++) {
        if (run.current !== me) return;
        setI(n);
        savePos(n);
        const r = await speak(ep.s[n], 'en', live.current.rate);
        if (r.stopped || run.current !== me) return;
        const ko = ep.ko[n] || live.current.mine?.[k.slice(5)]?.ko[n];
        if (live.current.showKo && ko) {
          await wait(400);
          if (run.current !== me) return;
          const t0 = Date.now();
          const r2 = await speak(ko, 'ko', live.current.rate);
          if (r2.stopped || run.current !== me) return;
          // 긴 문장이 순식간에 끝나면 휴대폰에 한국어 음성이 없는 것
          if (Date.now() - t0 < 300 && ko.length > 8) toast('휴대폰에 한국어 음성이 없어요. 설정 › 텍스트 음성 변환에서 한국어를 받아 주세요');
        }
        await wait(900 / live.current.rate); // 문장 사이 쉼
      }
      if (run.current !== me) return;
      finish();
      // 화 끝 문제·예고는 소리로 읽지 않는다 (사용자 12-26)
      if (live.current.auto && next && run.current === me) {
        await wait(1500);
        if (run.current === me && live.current.auto) nav.replace({ name: 'listenPlay', key: next.key });
      }
    } catch (e: any) {
      toast(String(e?.message ?? e));
    } finally {
      if (run.current === me) setPlaying(false);
    }
  }

  function pause() {
    run.current++;
    stopSpeaking();
    setPlaying(false);
  }

  async function tapWord(w: string, src: string) {
    const g = gloss(w);
    const key = g?.w ?? w.toLowerCase().replace(/[^a-z'-]/g, '');
    setWord({ w: key, m: g?.m ?? null, src });
    if (!g && canTranslate) {
      try {
        const m = await translateEnKo(key);
        setWord((cur) => (cur && cur.w === key ? { ...cur, m } : cur));
      } catch {
        // 뜻을 못 찾으면 그대로 둔다
      }
    }
  }

  async function toggleKo(n: number) {
    const on = !open[n];
    setOpen((o) => ({ ...o, [n]: on }));
    if (!on) return;
    let ko = ep.ko[n];
    if (!ko && found?.mine) {
      // 내가 찍은 책: 기기 안에서 번역해 저장 (테스트 앱 9부터)
      if (!canTranslate) return;
      setBusyKo(n);
      try {
        ko = await translateEnKo(ep.s[n]);
        const id = found.mine.id;
        update((d) => {
          const m = listenOf(d).mine?.[id];
          if (m) m.ko[n] = ko;
        });
      } catch (e: any) {
        toast(String(e?.message ?? e));
        return;
      } finally {
        setBusyKo(null);
      }
    }
    if (ko) addWeak({ k: `s:${ep.s[n]}`, en: ep.s[n], ko, why: '번역해 본 문장' });
  }

  function replay(n: number) {
    // 이미 지나간 문장을 다시 들으면 어려웠던 문장으로 모은다
    if (n < i && ep.ko[n]) addWeak({ k: `s:${ep.s[n]}`, en: ep.s[n], ko: ep.ko[n], why: '다시 들은 문장' });
    void playFrom(n);
  }

  return (
    <Screen
      dock={
        <Row gap={6}>
          <Btn label="이전" kind="secondary" small style={{ flex: 1 }} onPress={() => (playing ? playFrom(Math.max(0, i - 1)) : setI(Math.max(0, i - 1)))} />
          <Btn label={playing ? '멈추기' : '듣기'} style={{ flex: 1.4 }} onPress={() => (playing ? pause() : playFrom(i))} />
          <Btn label="다음" kind="secondary" small style={{ flex: 1 }} onPress={() => (playing ? playFrom(Math.min(ep.s.length - 1, i + 1)) : setI(Math.min(ep.s.length - 1, i + 1)))} />
        </Row>
      }
    >
      <Header title={book.ko} onBack={() => nav.back()} />
      <LabelTape text={ep.title} />
      <Row style={{ marginTop: 10, flexWrap: 'wrap' }} gap={6}>
        <T size={12} c="tx2">
          속도
        </T>
        <View style={{ flex: 1, minWidth: 180 }}>
          <Seg
            items={[[0.8, '0.8'], [0.9, '0.9'], [1, '1.0'], [1.2, '1.2']]}
            value={L.rate}
            onChange={(r) => update((d) => void (listenOf(d).rate = r))}
          />
        </View>
      </Row>
      <Row style={{ marginTop: 8, justifyContent: 'space-between' }}>
        <T size={12.5} c="tx2">
          한국어 번역도 같이 듣기
        </T>
        <Switch on={L.showKo} onToggle={() => update((d) => void (listenOf(d).showKo = !listenOf(d).showKo))} a11y="한국어 번역도 같이 듣기" />
      </Row>
      <Row style={{ marginTop: 4, justifyContent: 'space-between' }}>
        <T size={12.5} c="tx2">
          화가 끝나면 다음 화 이어서
        </T>
        <Switch on={L.auto} onToggle={() => update((d) => void (listenOf(d).auto = !listenOf(d).auto))} a11y="다음 화 이어서 듣기" />
      </Row>

      <Memo color={book.color} tape="center" tilt={-0.4} style={{ marginTop: 16 }}>
        <View style={{ gap: 4 }}>
          {ep.s.map((s, n) => (
            <View key={n} style={{ paddingVertical: 6, paddingHorizontal: 6, borderRadius: 4, backgroundColor: n === i ? (t.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.75)') : 'transparent', borderLeftWidth: 3, borderLeftColor: n === i ? t.ac : 'transparent' }}>
              <Row style={{ alignItems: 'flex-start' }} gap={6}>
                <Pressable onPress={() => replay(n)} accessibilityLabel={`${n + 1}번째 문장부터 듣기`} hitSlop={6} style={{ paddingTop: 3 }}>
                  <Text style={{ color: n === i ? t.ac : t.tx3, fontSize: 13 }}>▶</Text>
                </Pressable>
                <Pressable onLongPress={() => toggleKo(n)} delayLongPress={350} style={{ flex: 1 }} accessibilityHint="길게 누르면 번역이 나와요">
                  {/* 안드로이드에서는 단어 Text가 손가락을 먼저 잡아서 바깥 Pressable의 길게 누르기가 안 왔다 → 단어·글자에도 onLongPress */}
                  <Text onLongPress={() => toggleKo(n)} style={{ fontSize: 16.5, lineHeight: 26, color: n === i ? t.tx : t.tx2 }}>
                    {tokenize(s).map((tk, j) =>
                      tk.word ? (
                        <Text key={j} onPress={() => tapWord(tk.t, s)} onLongPress={() => toggleKo(n)} suppressHighlighting={false} style={word && word.src === s && gloss(tk.t)?.w === word.w ? { backgroundColor: t.acS } : undefined}>
                          {tk.t}
                        </Text>
                      ) : (
                        <Text key={j} onLongPress={() => toggleKo(n)}>
                          {tk.t}
                        </Text>
                      ),
                    )}
                  </Text>
                  {open[n] || (L.showKo && n === i && ep.ko[n]) ? (
                    <Text style={{ marginTop: 4, fontSize: 14, lineHeight: 22, color: t.ac }}>
                      {ep.ko[n] || (busyKo === n ? '번역하는 중…' : canTranslate ? '' : '이 쪽 번역은 테스트 앱 9부터 돼요. 처음 한 번 번역 자료(약 30MB)를 받고, 그 뒤로는 인터넷 없이 돼요.')}
                    </Text>
                  ) : null}
                </Pressable>
              </Row>
            </View>
          ))}
        </View>
      </Memo>
      <T size={11} c="tx3" style={{ marginTop: 6 }}>
        단어를 누르면 뜻이, 문장을 길게 누르면 번역이 나와요. ▶를 누르면 그 문장부터 들어요.
      </T>

      {ended && !found.mine ? <EpisodeEnd k={k} /> : null}
      {ended && next ? <Btn label={`${next.title} 듣기`} kind="secondary" style={{ marginTop: 10 }} onPress={() => nav.replace({ name: 'listenPlay', key: next.key })} /> : null}
      {ended ? null : (
        <Pressable onPress={finish} hitSlop={6} style={{ marginTop: 14 }}>
          <T size={12} c="tx3" hand>
            다 읽었어요 (소리 없이 끝내기)
          </T>
        </Pressable>
      )}

      <Modal visible={!!word} transparent animationType="fade" onRequestClose={() => setWord(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(30,20,25,0.35)', justifyContent: 'flex-end', padding: 14 }} onPress={() => setWord(null)}>
          <Pressable onPress={() => {}}>
            <Memo i={1} tape="left">
              <Text style={{ fontFamily: PEN, fontSize: 32, color: t.tx }}>{word?.w}</Text>
              <T hand size={17}>
                {word?.m ?? (canTranslate ? '뜻 찾는 중…' : '이 단어는 아직 외울래 단어 뜻에 없어요.')}
              </T>
              {!word?.m ? (
                <T size={11.5} c="tx2">
                  테스트 앱 9부터는 기기 번역으로 바로 찾아 줘요.
                </T>
              ) : null}
              <Row style={{ marginTop: 10 }} gap={8}>
                <Btn
                  label={word && L.weak[`w:${word.w}`] ? '내 약점에 있어요' : '내 약점에 넣기'}
                  small
                  style={{ flex: 1 }}
                  disabled={!word?.m}
                  onPress={() => {
                    if (!word?.m) return;
                    addWeak({ k: `w:${word.w}`, en: word.w, ko: word.m, src: word.src, why: '누른 단어' });
                    toast('내 약점에 넣었어요');
                    setWord(null);
                  }}
                />
                {canSpeak && word ? <Btn label="발음" kind="secondary" small onPress={() => void speak(word.w, 'en', 0.8)} /> : null}
              </Row>
            </Memo>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

/** 화 끝 확인 (보상). 내용 확인 1문제 + 단어 확인 1문제. 틀린 단어는 내 약점으로. */
function EpisodeEnd({ k }: { k: string }) {
  const { S, update } = useStore();
  const L = S.listen ?? EMPTY;
  const f = findAny(k, L.mine)!;
  const q = f.ep.quiz;
  const a = L.ans[k];
  const vq = vocabQuestion(k);
  const va = L.vans[k];
  return (
    <Memo i={2} tape="left" tilt={0.6} style={{ marginTop: 16 }}>
      <T pen size={20}>
        {f.ep.title} 다 들었어요
      </T>
      <T size={12} c="tx2">
        안 풀어도 다음 화는 그대로 이어져요.
      </T>
      {q ? (
        <>
          <T hand size={15} style={{ marginTop: 8 }}>
            내용 확인 · {q.q}
          </T>
          <View style={{ gap: 6, marginTop: 6 }}>
            {q.o.map((o, n) => (
              <Choice key={n} label={o} state={a == null ? 'idle' : n === q.a ? 'right' : n === a ? 'wrong' : 'dim'} onPress={() => a == null && update((d) => void (listenOf(d).ans[k] = n))} />
            ))}
          </View>
        </>
      ) : null}
      {vq ? (
        <>
          <T hand size={15} style={{ marginTop: 12 }}>
            단어 확인 · "{vq.w}"의 뜻은?
          </T>
          <View style={{ gap: 6, marginTop: 6 }}>
            {vq.o.map((o, n) => (
              <Choice
                key={n}
                label={o}
                state={va == null ? 'idle' : n === vq.a ? 'right' : n === va ? 'wrong' : 'dim'}
                onPress={() => {
                  if (va != null) return;
                  update((d) => {
                    const l = listenOf(d);
                    l.vans[k] = n;
                    if (n !== vq.a) collect(l.weak, { k: `w:${vq.w}`, en: vq.w, ko: vq.o[vq.a], src: vq.src, why: '단어 확인에서 틀림' }, todayKey());
                  });
                }}
              />
            ))}
          </View>
          {va != null && va !== vq.a ? (
            <T size={12} c="tx2" style={{ marginTop: 4 }}>
              내 약점에 넣어 뒀어요.
            </T>
          ) : null}
        </>
      ) : null}
    </Memo>
  );
}

function Choice({ label, state, onPress }: { label: string; state: 'idle' | 'right' | 'wrong' | 'dim'; onPress: () => void }) {
  const t = useT();
  const bc = state === 'right' ? t.gd : state === 'wrong' ? t.bd : t.ln2;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ borderWidth: 1.5, borderColor: bc, borderRadius: 99, paddingVertical: 7, paddingHorizontal: 12, backgroundColor: state === 'right' ? t.gdS : state === 'wrong' ? t.bdS : t.sf, opacity: state === 'dim' ? 0.5 : 1 }}
    >
      <Text style={{ fontFamily: HAND, fontSize: 15, color: t.tx }}>{label}</Text>
    </Pressable>
  );
}

/** 이 화에서 뜻을 아는 긴 단어 하나 + 다른 뜻 2개 (화마다 늘 같은 문제) */
export function vocabQuestion(k: string): { w: string; o: string[]; a: number; src: string } | null {
  const f = findEpisode(k);
  if (!f) return null;
  const words = [...new Set(f.ep.s.join(' ').match(/[A-Za-z]+/g) ?? [])].map((w) => w.toLowerCase()).filter((w) => w.length > 4 && gloss(w));
  if (!words.length) return null;
  let h = 0;
  for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const w = words[h % words.length];
  const g = gloss(w)!;
  const others = [...new Set(f.book.eps.flatMap((e) => e.s.join(' ').match(/[A-Za-z]+/g) ?? []).map((x) => gloss(x)?.m).filter((m): m is string => !!m && m !== g.m))];
  const pool = others.length >= 2 ? others : ['여관', '보물', '그림'].filter((m) => m !== g.m);
  const o = [g.m, pool[(h >>> 3) % pool.length], pool[((h >>> 3) + 1) % pool.length]];
  const r = h % 3;
  [o[0], o[r]] = [o[r], o[0]];
  return { w: g.w, o, a: r, src: f.ep.s.find((s) => s.toLowerCase().includes(w)) ?? '' };
}

// ───────── 내 약점 복습 ─────────
export function Weak() {
  const t = useT();
  const nav = useNav();
  const toast = useToast();
  const { S, update } = useStore();
  const L = S.listen ?? EMPTY;
  const today = todayKey();
  const due = dueItems(L.weak, today);
  const [show, setShow] = useState(false);
  const [hands, setHands] = useState<string | null>(null);
  const run = useRef(0);
  const cur = due[0];
  const all = Object.values(L.weak).sort((a, b) => b.at - a.at);
  const counts = [all.filter((x) => x.box === 0).length, all.filter((x) => x.box >= 1 && x.box < 4).length, all.filter((x) => x.box >= 4).length];

  useEffect(() => () => {
    run.current++;
    stopSpeaking();
  }, []);

  function answer(knew: boolean) {
    if (!cur) return;
    update((d) => {
      const it = listenOf(d).weak[cur.k];
      if (it) grade(it, knew, today);
    });
    setShow(false);
  }

  async function handsFree() {
    if (hands) {
      run.current++;
      stopSpeaking();
      setHands(null);
      return;
    }
    if (!canSpeak) return toast('테스트 앱 8을 설치하면 듣기 복습을 할 수 있어요');
    const me = ++run.current;
    const list = dueItems(L.weak, today);
    try {
      for (let n = 0; n < list.length; n++) {
        const it = list[n];
        if (run.current !== me) return;
        setHands(`${n + 1}/${list.length} · ${it.k.startsWith('s:') ? '문장' : it.en}`);
        await speak(it.en, 'en', 0.85);
        await wait(1800);
        if (run.current !== me) return;
        await speak(it.ko, 'ko', 0.95);
        await wait(1200);
        if (run.current !== me) return;
        await speak(it.en, 'en', 0.85);
        await wait(1500);
        // 듣기 복습은 '익히는 중'까지만 올린다. 외웠는지는 탭 복습에서 확인
        update((d) => {
          const x = listenOf(d).weak[it.k];
          if (x && x.box < 3) grade(x, true, today);
        });
      }
    } catch (e: any) {
      toast(String(e?.message ?? e));
    }
    if (run.current === me) {
      setHands(null);
      toast('듣기 복습을 마쳤어요');
    }
  }

  function toWordSet() {
    const words = Object.values(L.weak).filter((x) => x.k.startsWith('w:'));
    if (!words.length) return toast('단어장으로 보낼 단어가 아직 없어요');
    update((d) => {
      const title = '듣기에서 모은 단어';
      let ws = d.wsets.find((w) => w.title === title);
      if (!ws) {
        ws = { id: uid('w'), title, words: [], score: null, at: Date.now() };
        d.wsets.unshift(ws);
      }
      for (const it of words) {
        if (ws.words.some((w) => w.term.toLowerCase() === it.en)) continue;
        ws.words.push({ term: it.en, mean: it.ko, ...(it.src ? { ex: [it.src] } : {}) });
      }
    });
    toast('단어장 "듣기에서 모은 단어"에 넣었어요');
  }

  return (
    <Screen>
      <Header title="내 약점 복습" onBack={() => nav.back()} />
      <Row gap={8}>
        {[
          ['새로 모음', counts[0]],
          ['익히는 중', counts[1]],
          ['외움', counts[2]],
        ].map(([l, n]) => (
          <Card key={String(l)} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: PEN, fontSize: 28, color: t.tx }}>{n}</Text>
            <T size={11.5} c="tx2">
              {l}
            </T>
          </Card>
        ))}
      </Row>
      <T size={12} c="tx2" style={{ marginTop: 8 }}>
        오늘 복습할 것 {due.length}개 · 1·3·7·14·30일 간격으로 다시 나와요
      </T>

      {cur ? (
        <Memo i={0} tape="center" tilt={-0.5} style={{ marginTop: 14 }}>
          {cur.k.startsWith('s:') ? (
            <T size={12} c="heroS">
              문장
            </T>
          ) : (
            <Text style={{ fontFamily: PEN, fontSize: 34, color: t.tx }}>{cur.en}</Text>
          )}
          <T size={cur.k.startsWith('s:') ? 16 : 13.5} c={cur.k.startsWith('s:') ? 'tx' : 'tx2'} style={{ marginTop: 2, lineHeight: 24 }}>
            {cur.k.startsWith('s:') ? cur.en : cur.src}
          </T>
          {show ? (
            <>
              <T hand size={17} style={{ marginTop: 8 }}>
                {cur.ko}
              </T>
              <Row style={{ marginTop: 10 }} gap={8}>
                <Btn label="알았어요" small style={{ flex: 1 }} onPress={() => answer(true)} />
                <Btn label="다시 볼래요" kind="secondary" small style={{ flex: 1 }} onPress={() => answer(false)} />
              </Row>
            </>
          ) : (
            <Row style={{ marginTop: 10 }} gap={8}>
              <Btn label="뜻 보기" small style={{ flex: 1 }} onPress={() => setShow(true)} />
              {canSpeak ? <Btn label="발음" kind="secondary" small onPress={() => void speak(cur.en, 'en', 0.85)} /> : null}
            </Row>
          )}
          <T size={11} c="heroS" style={{ marginTop: 6 }}>
            {stage(cur)} · {cur.why}
          </T>
        </Memo>
      ) : (
        <Card style={{ marginTop: 14, alignItems: 'center' }}>
          <T hand size={15} c="tx2">
            {all.length ? '오늘 복습할 것을 다 끝냈어요' : '듣다가 모르는 단어를 누르면 여기에 모여요'}
          </T>
        </Card>
      )}

      <Btn label={hands ? '듣기 복습 멈추기' : '화면 안 보고 듣기 복습'} icon="mic" kind="secondary" style={{ marginTop: 14 }} onPress={handsFree} disabled={!due.length && !hands} />
      <T size={11.5} c="tx2" style={{ marginTop: 4 }}>
        {hands ?? '걷거나 이동할 때 켜 두세요. 영어 → 잠깐 쉼 → 뜻 → 영어 한 번 더 순서로 들려줘요.'}
      </T>

      <SectionTitle title="내가 모은 약점" right={`${all.length}개`} />
      {all.map((x) => (
        <Row key={x.k} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.ln }} gap={10}>
          <View style={{ flex: 1 }}>
            <T size={13.5} w="700" lines={2}>
              {x.k.startsWith('s:') ? x.en : x.en}
            </T>
            <T size={12} c="tx2" lines={2}>
              {x.ko}
            </T>
            <T size={10.5} c="tx3">
              {stage(x)}
              {x.box >= 4 ? '' : ` · 다음 복습 ${x.due}`} · {x.why}
            </T>
          </View>
          <Pressable onPress={() => update((d) => void delete listenOf(d).weak[x.k])} accessibilityLabel={`${x.en} 지우기`} hitSlop={8}>
            <Icon name="close" size={16} color={t.tx3} />
          </Pressable>
        </Row>
      ))}
      {all.some((x) => x.k.startsWith('w:')) ? <Btn label="모은 단어를 외울래 단어장으로" kind="secondary" small style={{ marginTop: 12 }} onPress={toWordSet} /> : null}
    </Screen>
  );
}
