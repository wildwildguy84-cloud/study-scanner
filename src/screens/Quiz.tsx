/**
 * 퀴즈 풀이 → 결과. 객관식은 누르면 바로 채점, 주관식·말하기는 입력 후 채점.
 * 말하기 문항: 키보드의 마이크(음성 입력)로 말하면 글자로 들어와요.
 */
import { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, Text, Vibration, View } from 'react-native';
import { useNav, type QuizResult, type Route } from '../core/nav';
import { quizRoute } from '../core/quiz-start';
import { useStore, todayKey } from '../core/store';
import { StickerView } from '../core/sticker';
import { MONO } from '../core/theme';
import type { Q } from '../core/types';
import { Bar, Btn, Card, IconBtn, Input, Row, Screen, ScoreCircle, SectionTitle, Tag, T, useT } from '../core/ui';
import { prevDayKey } from '../logic/dates';
import { MK, answerLabel, checkChoice, checkText } from '../logic/grading';
import { applyQuizResult, type AnswerLog } from '../logic/rewards';

type P = { qs: Q[]; title: string; setId: string; retry?: boolean; back: Route['name']; img?: boolean };

/** 빈칸(____)을 밑줄 칸으로 보여 준다 */
function Stem({ text, formula }: { text: string; formula?: boolean }) {
  const t = useT();
  const parts = text.split(/_{2,}/);
  return (
    <View style={{ backgroundColor: t.sf, borderWidth: 1, borderColor: t.acL, borderRadius: 10, padding: 15 }}>
      <Text style={{ color: t.tx, fontSize: formula ? 15 : 17, fontWeight: '600', lineHeight: 28, fontFamily: formula ? MONO : undefined }}>
        {parts.map((p, i) => (
          <Text key={i}>
            {p}
            {i < parts.length - 1 ? <Text style={{ color: t.ac, textDecorationLine: 'underline' }}>{'\u00A0'.repeat(10)}</Text> : null}
          </Text>
        ))}
      </Text>
    </View>
  );
}

export function QBody({ q, img }: { q: Q; img?: boolean }) {
  const t = useT();
  return (
    <View style={{ gap: 14, marginBottom: 16 }}>
      {q.passage ? (
        <View style={{ backgroundColor: t.sf2, borderWidth: 1, borderColor: t.ln, borderLeftWidth: 3, borderLeftColor: t.ln2, borderRadius: 10, padding: 13 }}>
          <T size={13.5} c="tx2" style={{ lineHeight: 24 }}>
            {q.passage}
          </T>
        </View>
      ) : null}
      {img && q.emoji ? <Text style={{ fontSize: 64, textAlign: 'center' }}>{q.emoji}</Text> : null}
      {q.stem ? <Stem text={q.stem} formula={q.formula} /> : null}
      {q.needsFigure ? (
        <Card tone="sf2">
          <T size={12} c="tx2">
            🖼 그림·그래프가 있는 문항이에요. 시험지를 함께 보며 풀어 주세요.
          </T>
        </Card>
      ) : null}
      {q.prompt ? (
        <T size={16} w="700" style={{ lineHeight: 26 }}>
          {q.prompt}
        </T>
      ) : null}
    </View>
  );
}

export function Quiz(p: P) {
  const t = useT();
  const nav = useNav();
  const { update } = useStore();
  const [i, setI] = useState(0);
  const [res, setRes] = useState<boolean | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [text, setText] = useState('');
  const log = useRef<AnswerLog[]>([]);
  const q = p.qs[i];
  const total = p.qs.length;
  const done = i + (res != null ? 1 : 0);
  const last = i === total - 1;

  function record(ok: boolean, my: string) {
    setRes(ok);
    log.current.push({ q, ok, my });
    if (!ok) Vibration.vibrate(60);
  }

  function choose(k: number) {
    if (res != null) return;
    setPick(k);
    record(checkChoice(q, k), q.choices?.[k] ?? '');
  }

  function check() {
    if (!text.trim() || res != null) return;
    record(checkText(q, text), text.trim());
  }

  function next() {
    if (!last) {
      setI(i + 1);
      setRes(null);
      setPick(null);
      setText('');
      return;
    }
    const today = todayKey();
    let out: { score: number; bonus: QuizResult['bonus'] } = { score: 0, bonus: [] };
    update((d) => {
      out = applyQuizResult(d, { log: log.current, setId: p.setId, retry: !!p.retry, today, yesterday: prevDayKey(today) });
    });
    const wrong = log.current.filter((x) => !x.ok).map((x) => [x.q, x.my] as [Q, string]);
    nav.replace({
      name: 'result',
      r: { title: p.title, setId: p.setId, total: log.current.length, correct: log.current.length - wrong.length, wrong, bonus: out.bonus, back: p.back },
    });
  }

  function quit() {
    if (i === 0 && res == null) return nav.back();
    Alert.alert('그만 풀까요?', '지금까지 푼 기록은 저장되지 않아요.', [
      { text: '계속 풀기', style: 'cancel' },
      { text: '그만하기', style: 'destructive', onPress: () => nav.back() },
    ]);
  }

  if (!q) {
    return (
      <Screen>
        <T center style={{ marginTop: 40 }}>
          풀 문제가 없어요
        </T>
        <Btn label="돌아가기" onPress={() => nav.back()} style={{ marginTop: 20 }} />
      </Screen>
    );
  }

  return (
    <Screen
      dock={
        res == null && q.type !== 'mc' ? (
          <Btn label="채점하기" onPress={check} disabled={!text.trim()} />
        ) : (
          <Btn label={last ? '결과 보기' : '다음 문제'} onPress={next} disabled={res == null} />
        )
      }
    >
      <Row style={{ marginBottom: 10 }}>
        <IconBtn label="✕" a11y="그만 풀기" onPress={quit} />
        <Bar pct={Math.round((done / total) * 100)} />
        <T size={11} w="700" c="tx2" mono>
          {i + 1}/{total}
        </T>
      </Row>
      <Row style={{ marginBottom: 12 }}>
        <Tag label={q.word ? '단어장' : q.ai ? 'AI 생성' : q.no ? `${q.no}번` : '문제'} tone={q.ai ? 'm' : 'ac'} />
        <T size={11} c="tx3" mono>
          {total - done}문제 남음
        </T>
      </Row>

      <QBody q={q} img={p.img} />

      {q.type === 'mc' ? (
        (q.choices ?? []).map((c, k) => {
          const ok = res != null && k === q.answer;
          const no = res === false && k === pick;
          const dim = res != null && !ok && !no;
          return (
            <Pressable
              key={k}
              onPress={() => choose(k)}
              disabled={res != null}
              accessibilityRole="button"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                borderWidth: 1,
                borderColor: ok ? t.gd : no ? t.bd : t.ln,
                backgroundColor: ok ? t.gdS : no ? t.bdS : t.sf,
                borderRadius: 10,
                padding: 12,
                marginBottom: 7,
                opacity: dim ? 0.55 : 1,
              }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: ok ? t.gd : no ? t.bd : t.ln,
                  backgroundColor: ok ? t.gd : no ? t.bd : t.sf2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontWeight: '800', fontSize: 12, color: ok || no ? '#fff' : t.tx2 }}>{MK[k] ?? k + 1}</Text>
              </View>
              <T size={14} w="600" style={{ flex: 1 }}>
                {c}
              </T>
              <Text style={{ fontWeight: '700', color: ok ? t.gd : t.bd }}>{ok ? '✓' : no ? '✕' : ''}</Text>
            </Pressable>
          );
        })
      ) : (
        <>
          {q.type === 'speak' ? (
            <Card tone="ac" style={{ marginBottom: 8 }}>
              <T size={12} c="tx2">
                🎤 입력칸을 누른 뒤 키보드의 마이크 버튼을 눌러 영어로 말해 보세요. 말한 문장이 글자로 들어와요.
              </T>
            </Card>
          ) : null}
          <Input
            value={text}
            onChangeText={setText}
            placeholder={q.type === 'speak' ? '말한 문장이 여기에 들어와요' : '정답 입력'}
            autoCapitalize="none"
            autoCorrect={false}
            editable={res == null}
            multiline={q.type === 'speak'}
            returnKeyType="done"
            onSubmitEditing={check}
            blurOnSubmit
          />
        </>
      )}

      {res != null ? (
        <View
          style={{
            marginTop: 12,
            borderWidth: 1,
            borderColor: t.ln,
            borderLeftWidth: 3,
            borderLeftColor: res ? t.gd : t.bd,
            borderRadius: 7,
            padding: 12,
            backgroundColor: t.sf,
          }}
        >
          <Text style={{ fontFamily: MONO, fontWeight: '800', fontSize: 11, color: res ? t.gd : t.bd, marginBottom: 3 }}>
            {res ? '정답' : `아쉬워요 · 정답 ${answerLabel(q)}`}
          </Text>
          {q.expl ? (
            <T size={12} c="tx2">
              {q.expl}
            </T>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

export function Result({ r }: { r: QuizResult }) {
  const nav = useNav();
  const { S } = useStore();
  const pct = r.total ? Math.round((r.correct / r.total) * 100) : 0;
  const wn = r.total - r.correct;
  const sticker = useMemo(() => S.own[Math.floor(Math.random() * S.own.length)], []); // eslint-disable-line react-hooks/exhaustive-deps
  const msg =
    pct >= 100
      ? '전부 맞혔어요. 이 단원은 정리 끝!'
      : pct >= 80
        ? `오답 ${wn}개만 잡으면 다음엔 100%예요.`
        : pct >= 50
          ? '절반은 넘었어요. 틀린 문제만 다시 보면 금방 올라가요.'
          : '오답부터 하나씩 잡으면 돼요.';
  const bt = r.bonus.reduce((a, b) => a + b[1], 0);

  function retry() {
    if (wn) return nav.replace(quizRoute(r.wrong.map(([q]) => q), r.title, r.setId, { retry: true, back: r.back }));
    const set = S.sets.find((s) => s.id === r.setId);
    if (set) return nav.replace(quizRoute(set.qs, set.title, set.id, { back: r.back }));
    const ws = S.wsets.find((s) => s.id === r.setId);
    if (ws) return nav.replace({ name: 'wsetup', wsId: ws.id });
    nav.back();
  }

  return (
    <Screen
      dock={
        <>
          <Btn label={wn ? '↻ 오답만 다시 풀기' : '↻ 한 번 더 풀기'} onPress={retry} />
          <Btn label="홈으로" kind="secondary" onPress={() => nav.reset()} />
        </>
      }
    >
      <Row gap={12} style={{ marginTop: 6, marginBottom: 12 }}>
        {sticker ? <StickerView id={sticker} size={52} /> : null}
        <View style={{ flex: 1 }}>
          <T size={19} w="700">
            학습 완료
          </T>
          <T size={11} c="tx3" mono lines={1}>
            {r.title} · {r.total}문제
          </T>
        </View>
      </Row>
      <Card>
        <Row gap={14}>
          <ScoreCircle pct={pct} label="정답률" />
          <View style={{ flex: 1 }}>
            <T size={13.5} w="700">
              {r.total}문제 중 {r.correct}문제 정답
            </T>
            <T size={12} c="tx2">
              {msg}
            </T>
          </View>
        </Row>
      </Card>
      {bt ? (
        <Card tone="ac" style={{ marginTop: 12 }}>
          <Row>
            <T size={12} c="tx2" style={{ flex: 1 }}>
              {r.bonus.map((b) => `${b[0]} +${b[1]}`).join(' · ')} 크레딧
            </T>
            <T w="700" mono c="ac">
              +{bt}
            </T>
          </Row>
        </Card>
      ) : null}
      <SectionTitle title="오답 복습" right={`${wn}문제 · 오답노트에 저장됨`} />
      {wn ? (
        r.wrong.map(([q, my], k) => (
          <Card key={k} style={{ marginBottom: 6, gap: 6 }}>
            <T size={13} w="700">
              {q.prompt || q.stem}
            </T>
            <Row style={{ flexWrap: 'wrap' }}>
              <Tag label={`내 답 ${my || '(빈칸)'}`} tone="r" />
              <Tag label={`정답 ${answerLabel(q)}`} tone="g" />
            </Row>
            {q.expl ? (
              <T size={11} c="tx2">
                {q.expl}
              </T>
            ) : null}
          </Card>
        ))
      ) : (
        <Card tone="gd" style={{ alignItems: 'center' }}>
          <T w="700" c="gd">
            틀린 문제가 없어요!
          </T>
        </Card>
      )}
    </Screen>
  );
}
