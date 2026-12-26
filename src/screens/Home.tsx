import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNav } from '../core/nav';
import { quizRoute } from '../core/quiz-start';
import { useStore, todayKey } from '../core/store';
import { HAND, PEN } from '../core/theme';
import { Btn, Card, CheckBox, Highlight, Icon, IconBtn, LabelTape, Memo, Row, Screen, SectionTitle, T, useT } from '../core/ui';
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

  const quizToday = S.bonusDay === today && S.quizBonus > 0;
  const diaryToday = !!S.diary[today]?.text?.trim();
  const nextSet = S.sets.find((x) => x.score == null) ?? S.sets[0];
  const todo: { on: boolean; label: string; go: () => void }[] = [
    {
      on: quizToday,
      label: quizToday ? '오늘 퀴즈 풀었어요' : nextSet ? `${nextSet.title} 풀어 보기` : '시험지 찍어서 퀴즈 만들기',
      go: () => (nextSet ? openSet(nextSet.id) : nav.go({ name: 'scan', mode: 'quiz' })),
    },
    { on: w === 0, label: w ? `오답노트 ${w}문제 다시 풀기` : '오답노트 다 비웠어요', go: () => nav.go({ name: 'wrong' }) },
    { on: diaryToday, label: diaryToday ? '다이어리 오늘 칸 채웠어요' : '다이어리에 오늘 한 줄 쓰기', go: () => nav.go({ name: 'day', d: today }) },
  ];
  const dots = Math.min(7, streak);

  return (
    <Screen
      dock={
        <Row gap={6}>
          <Btn label="시험지 찍기" icon="camera" style={{ flex: 1.4 }} onPress={() => nav.go({ name: 'scan', mode: 'quiz' })} />
          <Btn label="단어장 찍기" kind="secondary" style={{ flex: 1 }} onPress={() => nav.go({ name: 'scan', mode: 'word' })} />
        </Row>
      }
    >
      <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
        <LabelTape text={`${now.getMonth() + 1}.${now.getDate()} ${WD[now.getDay()]}요일`} />
        <Row gap={8}>
          <Pressable onPress={() => nav.go({ name: 'shop' })} accessibilityRole="button" accessibilityLabel={`크레딧 ${S.credits}`} hitSlop={6}>
            <Row gap={4}>
              <Icon name="sparkle" size={20} color={t.ac} />
              <T hand size={17}>
                {S.credits}
              </T>
            </Row>
          </Pressable>
          <IconBtn icon="gear" a11y="설정" onPress={() => nav.go({ name: 'settings' })} />
        </Row>
      </Row>

      <Highlight size={34} style={{ marginTop: 8 }}>
        오늘의 복습
      </Highlight>

      <Memo i={0} tape="left" tilt={-1.2} style={{ marginTop: 14 }}>
        <T hand size={19} style={{ lineHeight: 28 }}>
          {w ? `오답 ${w}문제만 다시 풀면\n이번 단원 끝!` : S.sets.length ? '오답이 하나도 없어요\n새 시험지를 찍어 볼까요?' : '시험지를 찍으면\n바로 다시 푸는 문제가 돼요'}
        </T>
        <Row gap={5} style={{ marginTop: 8 }}>
          {Array.from({ length: 7 }, (_, k) => (
            <Icon key={k} name={k < dots ? 'heartFill' : 'heart'} size={20} color={k < dots ? t.ac : t.tx3} />
          ))}
        </Row>
        <T size={12.5} c="heroS" style={{ marginTop: 4 }}>
          {streak ? `${streak}일째 이어서 하는 중` : '오늘부터 하트를 채워 봐요'} · 평균 {avg}점 · 이번 주 {week}문제
        </T>
      </Memo>

      <Memo i={1} tape="right" tilt={0.8} style={{ marginTop: 10 }}>
        <T pen size={20} style={{ marginBottom: 4 }}>
          TO DO
        </T>
        <View style={{ gap: 2 }}>
          {todo.map((x) => (
            <Pressable key={x.label} onPress={x.go} accessibilityRole="button" style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <CheckBox on={x.on} />
              <T
                hand
                size={16}
                lines={1}
                style={[{ flex: 1 }, x.on && { textDecorationLine: 'line-through', opacity: 0.55 }]}
              >
                {x.label}
              </T>
            </Pressable>
          ))}
        </View>
      </Memo>

      <Row gap={4} style={{ marginTop: 14, justifyContent: 'space-between' }}>
        {(
          [
            ['book', '단어장', 'words', -6, t.memo[3]],
            ['wrong', '오답노트', 'wrong', 5, t.memo[0]],
            ['calendar', '다이어리', 'diary', -3, t.memo[2]],
            ['headphone', '듣기', 'listen', 4, t.memo[1]],
            ['star', '스티커', 'shop', 7, t.memo[0]],
          ] as const
        ).map(([ic, l, r, rot, bg]) => (
          <Pressable
            key={r}
            onPress={() => nav.go({ name: r })}
            accessibilityRole="button"
            accessibilityLabel={r === 'wrong' && w ? `오답노트 ${w}문제` : l}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={[st.sticker, { backgroundColor: bg, borderColor: t.dark ? t.ln2 : '#FFFFFF', transform: [{ rotate: `${rot}deg` }] }]}>
              <Icon name={ic} size={28} />
              {r === 'wrong' && w ? (
                <View style={[st.badge, { backgroundColor: t.ac }]}>
                  <Text style={{ color: t.acI, fontFamily: HAND, fontSize: 14 }}>{w}</Text>
                </View>
              ) : null}
            </View>
            <T hand size={14}>
              {l}
            </T>
          </Pressable>
        ))}
      </Row>

      <Card onPress={() => nav.go({ name: 'gen' })} style={{ marginTop: 14, transform: [{ rotate: '-0.5deg' }] }}>
        <Row>
          <Icon name="sparkle" size={26} color={t.ac} />
          <View style={{ flex: 1 }}>
            <T hand size={16}>
              AI 문제 만들기{S.pro ? ' · PRO' : ''}
            </T>
            <T size={11.5} c="tx2">
              주제만 적으면 문제를 만들어 줘요 · 1회 1크레딧
            </T>
          </View>
          <View style={{ transform: [{ scaleX: -1 }] }}>
            <Icon name="back" size={16} color={t.tx3} />
          </View>
        </Row>
      </Card>

      <SectionTitle title="내 학습 세트" right={S.pro ? `${S.sets.length}개` : `${S.sets.length}/${FREE_SET_LIMIT}`} />
      {S.sets.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginHorizontal: -2 }}>
          {S.sets.map((s, k) => (
            <Memo
              key={s.id}
              i={k + 3}
              tape={k % 2 ? 'right' : 'left'}
              tilt={k % 2 ? 1.6 : -1.6}
              pad={12}
              onPress={() => openSet(s.id)}
              onLongPress={() => setMenu(s.id)}
              style={{ width: '45%', marginBottom: 14 }}
            >
              <T hand size={15} lines={2} style={{ minHeight: 44 }}>
                {s.title}
              </T>
              <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
                <T size={11.5} c="tx2">
                  {s.qs.length}문항{s.src === 'ai' ? ' · AI' : s.src === 'sample' ? ' · 예시' : ''}
                </T>
                <ScoreTag score={s.score} />
              </Row>
            </Memo>
          ))}
        </View>
      ) : (
        <Card style={{ borderStyle: 'dashed', alignItems: 'center' }}>
          <T hand size={14} c="tx2">
            아직 학습 세트가 없어요
          </T>
        </Card>
      )}
      <T size={11} c="tx3" center style={{ marginTop: 6 }}>
        세트를 길게 누르면 지울 수 있어요
      </T>
    </Screen>
  );
}

const st = StyleSheet.create({
  sticker: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5A3A44',
    shadowOpacity: 0.22,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  badge: { position: 'absolute', top: -6, right: -6, minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});

export function ScoreTag({ score }: { score: number | null }) {
  const t = useT();
  const good = score != null && score >= 80;
  const fg = score == null ? t.ac : good ? t.gd : t.bd;
  return (
    <Text style={{ color: fg, fontSize: 18, fontFamily: PEN }}>{score == null ? 'NEW' : `${score}점`}</Text>
  );
}
