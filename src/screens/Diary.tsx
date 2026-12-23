/**
 * 다이어리: 달력(시험 일정·일기·스티커 표시), 다가오는 시험 D-day, 날짜별 일기 + 끌어 붙이는 스티커
 */
import { useRef, useState } from 'react';
import { Alert, PanResponder, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useNav } from '../core/nav';
import { useStore, todayKey } from '../core/store';
import { StickerView } from '../core/sticker';
import { MONO } from '../core/theme';
import type { DiaryEntry, PlacedSticker } from '../core/types';
import { Btn, Card, Header, Input, Row, Screen, SectionTitle, T, useT } from '../core/ui';
import { DECO } from '../data/samples';
import { WD, dDay, dayKey, daysBetween, fromKey } from '../logic/dates';

const empty = (date: string): DiaryEntry => ({ date, text: '', exams: [], st: [] });

export function Diary() {
  const t = useT();
  const nav = useNav();
  const { S } = useStore();
  const today = todayKey();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = Array(first)
    .fill(null)
    .concat(Array.from({ length: days }, (_, i) => dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1))));
  while (cells.length % 7) cells.push(null);
  const upcoming = Object.values(S.diary)
    .flatMap((e) => e.exams.map((x) => ({ title: x, d: daysBetween(today, e.date) })))
    .filter((x) => x.d >= 0)
    .sort((a, b) => a.d - b.d)
    .slice(0, 3);

  return (
    <Screen>
      <Header title="다이어리" onBack={() => nav.back()} />
      {upcoming.length ? (
        <Card style={{ gap: 5, marginBottom: 12 }}>
          <T size={13} w="700">
            다가오는 시험
          </T>
          {upcoming.map((x, i) => (
            <Row key={i} style={{ justifyContent: 'space-between' }}>
              <T size={12}>{x.title}</T>
              <Text style={{ fontFamily: MONO, fontWeight: '700', color: x.d <= 3 ? t.bd : t.ac }}>{dDay(x.d)}</Text>
            </Row>
          ))}
        </Card>
      ) : null}
      <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <Btn label="‹" kind="secondary" small style={{ width: 44 }} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} />
        <T w="700">
          {month.getFullYear()}년 {month.getMonth() + 1}월
        </T>
        <Btn label="›" kind="secondary" small style={{ width: 44 }} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} />
      </Row>
      <View style={{ backgroundColor: t.sf, borderWidth: 1, borderColor: t.ln, borderRadius: 10, padding: 6 }}>
        <Row gap={0}>
          {WD.map((w, i) => (
            <Text key={w} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: i ? t.tx3 : t.bd, paddingVertical: 4 }}>
              {w}
            </Text>
          ))}
        </Row>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <Row key={r} gap={0}>
            {cells.slice(r * 7, r * 7 + 7).map((k, c) => {
              if (!k) return <View key={c} style={{ flex: 1 }} />;
              const e = S.diary[k];
              const isToday = k === today;
              return (
                <Pressable key={k} onPress={() => nav.go({ name: 'day', d: k })} style={{ flex: 1, alignItems: 'center', paddingTop: 3 }} accessibilityLabel={`${Number(k.slice(8))}일`}>
                  <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? t.ac : 'transparent' }}>
                    <Text style={{ color: isToday ? t.acI : t.tx, fontWeight: isToday ? '800' : '500', fontSize: 13 }}>{Number(k.slice(8))}</Text>
                  </View>
                  <Text style={{ height: 13, fontSize: 8, lineHeight: 13 }}>
                    {e?.exams.length ? <Text style={{ color: t.bd }}>●</Text> : null}
                    {e?.text ? <Text style={{ color: t.ac }}>●</Text> : null}
                    {e?.st.length ? <Text style={{ color: t.tx2 }}>★</Text> : null}
                  </Text>
                </Pressable>
              );
            })}
          </Row>
        ))}
      </View>
      <T size={11} c="tx3" style={{ marginTop: 8 }}>
        빨강 ● 시험 일정 · 파랑 ● 일기 · ★ 스티커. 날짜를 눌러 쓰고 꾸며 보세요.
      </T>
    </Screen>
  );
}

/** 끌어서 옮기는 스티커. 두 번 빠르게 누르면 지운다. */
function Placed({ p, onMove, onRemove }: { p: PlacedSticker; onMove: (x: number, y: number) => void; onRemove: () => void }) {
  const [pos, setPos] = useState({ x: p.x, y: p.y });
  const start = useRef({ x: p.x, y: p.y });
  const lastTap = useRef(0);
  const cur = useRef(pos);
  cur.current = pos;
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false, // 끄는 동안 화면이 스크롤되지 않게
      onPanResponderGrant: () => {
        start.current = { ...cur.current };
      },
      onPanResponderMove: (_, g) => setPos({ x: start.current.x + g.dx, y: start.current.y + g.dy }),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 4 && Math.abs(g.dy) < 4) {
          const now = Date.now();
          if (now - lastTap.current < 350) return onRemove();
          lastTap.current = now;
          return;
        }
        onMove(start.current.x + g.dx, start.current.y + g.dy);
      },
    }),
  ).current;
  return (
    <View {...responder.panHandlers} style={{ position: 'absolute', left: pos.x, top: pos.y }}>
      <StickerView id={p.s} size={48} />
    </View>
  );
}

export function Day({ d }: { d: string }) {
  const t = useT();
  const nav = useNav();
  const { S, update } = useStore();
  const e = S.diary[d] ?? empty(d);
  const date = fromKey(d);
  const dd = daysBetween(todayKey(), d);
  const [exam, setExam] = useState('');

  const edit = (fn: (x: DiaryEntry) => void) =>
    update((s) => {
      const x = s.diary[d] ?? (s.diary[d] = empty(d));
      fn(x);
      if (!x.text && !x.exams.length && !x.st.length) delete s.diary[d];
    });

  function share() {
    const lines = [`${date.getMonth() + 1}월 ${date.getDate()}일 ${WD[date.getDay()]}요일`, ...e.exams.map((x) => `📌 ${x}`), e.text].filter(Boolean);
    Share.share({ message: `${lines.join('\n')}\n\n— 외울래 다이어리` });
  }

  return (
    <Screen dock={<Btn label="공유하기" kind="secondary" onPress={share} />}>
      <Header title="다이어리" onBack={() => nav.back()} />
      <View style={{ minHeight: 340, backgroundColor: t.sf, borderWidth: 1, borderColor: t.ln, borderRadius: 14, padding: 16, overflow: 'hidden' }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T size={20} w="700">
            {date.getMonth() + 1}월 {date.getDate()}일{' '}
            <Text style={{ fontSize: 14, fontWeight: '500', color: t.tx2 }}>{WD[date.getDay()]}요일</Text>
          </T>
          {e.exams.length && dd >= 0 ? <Text style={{ fontFamily: MONO, fontWeight: '700', color: t.bd }}>{dDay(dd)}</Text> : null}
        </Row>
        <Row style={{ flexWrap: 'wrap', marginVertical: 10 }} gap={6}>
          {e.exams.map((x, i) => (
            <Pressable
              key={i}
              onPress={() =>
                Alert.alert('시험 일정을 지울까요?', x, [
                  { text: '취소', style: 'cancel' },
                  { text: '지우기', style: 'destructive', onPress: () => edit((y) => void y.exams.splice(i, 1)) },
                ])
              }
              style={{ borderWidth: 1, borderColor: t.bdL, backgroundColor: t.bdS, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 }}
            >
              <Text style={{ color: t.bd, fontSize: 12, fontWeight: '700' }}>📌 {x}</Text>
            </Pressable>
          ))}
        </Row>
        <Input
          value={e.text}
          onChangeText={(v) => edit((y) => void (y.text = v))}
          multiline
          placeholder="오늘 공부한 것, 기분, 다짐을 적어 보세요"
          style={{ minHeight: 190, textAlignVertical: 'top', borderWidth: 0, borderTopWidth: 1, borderRadius: 0, backgroundColor: 'transparent', paddingHorizontal: 0, lineHeight: 26 }}
        />
        {e.st.map((p, i) => (
          <Placed
            key={`${i}-${p.s}-${e.st.length}`}
            p={p}
            onMove={(x, y) => edit((z) => void Object.assign(z.st[i], { x, y }))}
            onRemove={() => edit((z) => void z.st.splice(i, 1))}
          />
        ))}
      </View>
      <T size={11} c="tx3" style={{ marginTop: 6 }}>
        스티커는 끌어서 옮기고, 두 번 누르면 지워져요. 시험 일정은 누르면 지울 수 있어요.
      </T>
      <Row style={{ marginTop: 12 }}>
        <Input value={exam} onChangeText={setExam} placeholder="시험 일정 추가 (예: 영어 중간고사)" style={{ flex: 1 }} />
        <Btn
          label="추가"
          small
          style={{ width: 64 }}
          onPress={() => {
            const v = exam.trim();
            if (!v) return;
            edit((y) => void y.exams.push(v));
            setExam('');
          }}
        />
      </Row>
      <SectionTitle title="스티커 붙이기" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
        {[...S.own, ...DECO.map((x) => `d:${x}`)].map((id) => (
          <Pressable
            key={id}
            onPress={() => edit((y) => void y.st.push({ s: id, x: 20 + Math.random() * 200, y: 60 + Math.random() * 180 }))}
            accessibilityLabel="스티커 붙이기"
          >
            {id.startsWith('d:') ? (
              <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: t.ln, backgroundColor: t.sf, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 22 }}>{id.slice(2)}</Text>
              </View>
            ) : (
              <StickerView id={id} size={44} />
            )}
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
