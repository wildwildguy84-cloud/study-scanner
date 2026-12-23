import { Alert, Pressable, Text, View } from 'react-native';
import { useNav } from '../core/nav';
import { quizRoute } from '../core/quiz-start';
import { useStore, todayKey } from '../core/store';
import { MONO } from '../core/theme';
import { Btn, Card, IconBtn, Row, Screen, SectionTitle, T, useT } from '../core/ui';
import { WD, prevDayKey } from '../logic/dates';
import { visibleStreak } from '../logic/rewards';

const FREE_SET_LIMIT = 30;

export default function Home() {
  const { S, update } = useStore();
  const t = useT();
  const nav = useNav();
  const now = new Date();
  const today = todayKey();
  const streak = visibleStreak(S, today, prevDayKey(today));
  const scored = S.sets.filter((s) => s.score != null);
  const avg = scored.length ? Math.round(scored.reduce((a, s) => a + (s.score ?? 0), 0) / scored.length) : 0;
  const week = S.sets.filter((s) => s.at > Date.now() - 7 * 864e5).reduce((a, s) => a + s.qs.length, 0);
  const w = S.wrong.length;

  function openSet(id: string) {
    const s = S.sets.find((x) => x.id === id);
    if (s) nav.go(quizRoute(s.qs, s.title, s.id));
  }

  function setMenu(id: string) {
    const s = S.sets.find((x) => x.id === id);
    if (!s) return;
    Alert.alert(s.title, `${s.qs.length}문항`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () =>
          Alert.alert('이 세트를 지울까요?', '지운 세트는 되돌릴 수 없어요. 오답노트에 있는 문제는 남아요.', [
            { text: '취소', style: 'cancel' },
            { text: '지우기', style: 'destructive', onPress: () => update((d) => void (d.sets = d.sets.filter((x) => x.id !== id))) },
          ]),
      },
      { text: '풀기', onPress: () => openSet(id) },
    ]);
  }

  return (
    <Screen
      dock={
        <Row>
          <Btn label="📷 시험지 스캔" style={{ flex: 1.4 }} onPress={() => nav.go({ name: 'scan', mode: 'quiz' })} />
          <Btn label="단어장 스캔" kind="secondary" style={{ flex: 1 }} onPress={() => nav.go({ name: 'scan', mode: 'word' })} />
        </Row>
      }
    >
      <Row style={{ alignItems: 'flex-start', marginTop: 4, marginBottom: 8 }}>
        <View style={{ flex: 1 }}>
          <T size={22} w="700">
            오늘의 복습
          </T>
          <T size={12} c="tx2">
            {now.getMonth() + 1}월 {now.getDate()}일 {WD[now.getDay()]}요일
          </T>
        </View>
        <Card style={{ paddingVertical: 6, paddingHorizontal: 9 }}>
          <Text style={{ color: t.tx, fontWeight: '700', fontSize: 12, fontFamily: MONO }}>
            {streak}
            <Text style={{ color: t.tx2, fontFamily: undefined }}> 일 연속</Text>
          </Text>
        </Card>
        <IconBtn label="⚙" a11y="설정" onPress={() => nav.go({ name: 'settings' })} />
      </Row>

      <View style={{ backgroundColor: t.hero, borderRadius: 14, padding: 16, marginTop: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T size={10} c="heroS" mono>
            외울래 · 오늘 남은 복습
          </T>
          <Pressable
            onPress={() => nav.go({ name: 'shop' })}
            style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,0.26)', backgroundColor: 'rgba(255,255,255,0.13)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}
          >
            <Text style={{ color: t.heroI, fontSize: 11, fontWeight: '700' }}>✦ 크레딧 {S.credits}</Text>
          </Pressable>
        </Row>
        <T size={16} w="700" c="heroI" style={{ marginTop: 8 }}>
          {w ? `오답 ${w}문제만 다시 풀면\n이번 단원 마무리예요` : '시험지를 찍으면\n바로 다시 풀 수 있는 문제가 돼요'}
        </T>
        <T size={11} c="heroS" style={{ marginTop: 6 }}>
          필기·정답 표시는 빼고 문제만 다시 만들어 드려요.
        </T>
      </View>

      <Row gap={0} style={{ borderWidth: 1, borderColor: t.ln, borderRadius: 10, backgroundColor: t.sf, marginTop: 12 }}>
        {[
          [`${avg}%`, '평균 정답률'],
          [String(week), '이번 주 문항'],
          [String(streak), '연속 학습일'],
        ].map(([v, l], i) => (
          <View key={l} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.ln }}>
            <T size={17} w="700" mono>
              {v}
            </T>
            <T size={11} c="tx2">
              {l}
            </T>
          </View>
        ))}
      </Row>

      <Card onPress={() => nav.go({ name: 'gen' })} style={{ marginTop: 10, borderColor: t.acL }}>
        <Row>
          <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: t.ac, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.acI }}>✦</Text>
          </View>
          <View style={{ flex: 1 }}>
            <T size={13.5} w="700">
              AI 문제 생성{S.pro ? ' · PRO' : ''}
            </T>
            <T size={11} c="tx2">
              주제만 적으면 문제 자동 생성 · 1회 1크레딧
            </T>
          </View>
          <T c="tx3">›</T>
        </Row>
      </Card>

      <Row gap={7} style={{ marginTop: 10 }}>
        {(
          [
            ['📒', '단어장', 'words'],
            ['❗', w ? `오답노트 ${w}` : '오답노트', 'wrong'],
            ['📅', '다이어리', 'diary'],
            ['🐯', '스티커', 'shop'],
          ] as const
        ).map(([e, l, r]) => (
          <Pressable
            key={r}
            onPress={() => nav.go({ name: r })}
            style={({ pressed }) => ({
              flex: 1,
              borderWidth: 1,
              borderColor: t.ln,
              backgroundColor: t.sf,
              borderRadius: 10,
              paddingVertical: 10,
              alignItems: 'center',
              gap: 3,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text style={{ fontSize: 20 }}>{e}</Text>
            <T size={11.5} w="700">
              {l}
            </T>
          </Pressable>
        ))}
      </Row>

      <SectionTitle title="내 학습 세트" right={S.pro ? `${S.sets.length}개` : `${S.sets.length}/${FREE_SET_LIMIT}`} />
      <View style={{ gap: 7 }}>
        {S.sets.length ? (
          S.sets.map((s) => (
            <Card key={s.id} onPress={() => openSet(s.id)} onLongPress={() => setMenu(s.id)}>
              <Row>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: s.src === 'ai' ? t.ac : t.ln,
                    backgroundColor: s.src === 'ai' ? t.ac : t.sf2,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: s.src === 'ai' ? t.acI : t.tx2 }}>{s.src === 'ai' ? '✦' : '▤'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <T size={13.5} w="700" lines={1}>
                    {s.title}
                  </T>
                  <T size={11} c="tx2" mono>
                    {s.qs.length}문항{s.src === 'ai' ? ' · AI 생성' : s.src === 'sample' ? ' · 예시' : ''}
                  </T>
                </View>
                <ScoreTag score={s.score} />
              </Row>
            </Card>
          ))
        ) : (
          <Card style={{ borderStyle: 'dashed', alignItems: 'center' }}>
            <T size={12} c="tx2">
              아직 학습 세트가 없어요
            </T>
          </Card>
        )}
      </View>
      <T size={10.5} c="tx3" center style={{ marginTop: 14 }}>
        세트를 길게 누르면 지울 수 있어요
      </T>
    </Screen>
  );
}

export function ScoreTag({ score }: { score: number | null }) {
  const t = useT();
  if (score == null)
    return (
      <View style={{ borderWidth: 1, borderColor: t.acL, backgroundColor: t.acS, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
        <Text style={{ color: t.ac, fontSize: 11, fontWeight: '700', fontFamily: MONO }}>NEW</Text>
      </View>
    );
  const good = score >= 80;
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: good ? t.gdL : t.bdL,
        backgroundColor: good ? t.gdS : t.bdS,
        borderRadius: 6,
        paddingHorizontal: 7,
        paddingVertical: 2,
      }}
    >
      <Text style={{ color: good ? t.gd : t.bd, fontSize: 11, fontWeight: '700', fontFamily: MONO }}>{score}%</Text>
    </View>
  );
}
