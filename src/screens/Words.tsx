import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useNav } from '../core/nav';
import { quizRoute } from '../core/quiz-start';
import { useStore } from '../core/store';
import { Btn, Card, Header, LinkBtn, Row, Screen, Seg, Switch, Tag, T } from '../core/ui';
import { answerLabel } from '../logic/grading';
import { buildWordQuiz } from '../logic/words';

export function Words() {
  const nav = useNav();
  const { S, update } = useStore();

  function menu(id: string) {
    const ws = S.wsets.find((w) => w.id === id);
    if (!ws) return;
    Alert.alert(ws.title, `${ws.words.length}단어`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => update((d) => void (d.wsets = d.wsets.filter((w) => w.id !== id))) },
    ]);
  }

  return (
    <Screen dock={<Btn label="단어장 페이지 찍기" icon="camera" onPress={() => nav.go({ name: 'scan', mode: 'word' })} />}>
      <Header title="단어장" onBack={() => nav.back()} />
      <T size={12} c="tx2">
        뜻을 보고 단어 맞히기 · 객관식/주관식 · 이미지 연상 · 틀리면 오답노트로
      </T>
      <View style={{ gap: 7, marginTop: 12 }}>
        {S.wsets.length ? (
          S.wsets.map((w) => (
            <Card key={w.id} onPress={() => nav.go({ name: 'wsetup', wsId: w.id })} onLongPress={() => menu(w.id)}>
              <Row>
                <Text style={{ fontSize: 22 }}>{w.words[0]?.emoji || '📒'}</Text>
                <View style={{ flex: 1 }}>
                  <T size={13.5} w="700" lines={1}>
                    {w.title}
                  </T>
                  <T size={11} c="tx2" mono>
                    {w.words.length}단어{w.score != null ? ` · 최근 ${w.score}%` : ''}
                  </T>
                </View>
                <T c="tx3">›</T>
              </Row>
            </Card>
          ))
        ) : (
          <Card style={{ borderStyle: 'dashed', alignItems: 'center' }}>
            <T size={12} c="tx2">
              아직 단어장이 없어요
            </T>
          </Card>
        )}
      </View>
      <T size={10.5} c="tx3" center style={{ marginTop: 14 }}>
        단어장을 길게 누르면 지울 수 있어요
      </T>
    </Screen>
  );
}

export function WordSetup({ wsId }: { wsId: string }) {
  const nav = useNav();
  const { S } = useStore();
  const ws = S.wsets.find((w) => w.id === wsId);
  const [mode, setMode] = useState<'mc' | 'short'>('mc');
  const [img, setImg] = useState(true);
  if (!ws) {
    return (
      <Screen>
        <Header title="단어장" onBack={() => nav.back()} />
        <T>단어장을 찾을 수 없어요</T>
      </Screen>
    );
  }
  const mcPossible = ws.words.length >= 4;
  return (
    <Screen
      dock={
        <Btn
          label="퀴즈 시작"
          disabled={!ws.words.length}
          onPress={() => nav.go(quizRoute(buildWordQuiz(ws.words, mode), ws.title, ws.id, { back: 'words', img }))}
        />
      }
    >
      <Header title={ws.title} onBack={() => nav.back()} />
      <Card style={{ gap: 12 }}>
        <T w="700">풀이 방식</T>
        <Seg<'mc' | 'short'> items={[['mc', '객관식'], ['short', '주관식']]} value={mode} onChange={setMode} />
        <T size={12} c="tx2">
          뜻을 보고 단어를 맞혀요. 주관식은 대소문자·띄어쓰기·문장부호를 따지지 않아요.
          {mode === 'mc' && !mcPossible ? ' 단어가 4개보다 적으면 주관식으로 나와요.' : ''}
        </T>
        <Row>
          <View style={{ flex: 1 }}>
            <T w="700">이미지 연상 모드</T>
            <T size={12} c="tx2">
              뜻 위에 연상 그림을 보여줘요 (그림이 있는 단어만)
            </T>
          </View>
          <Switch on={img} onToggle={() => setImg(!img)} a11y="이미지 연상" />
        </Row>
      </Card>
      <T size={11} c="tx3" style={{ marginTop: 8 }}>
        {ws.words.length}개 단어 · 틀린 단어는 오답노트에 자동 저장돼요
      </T>
      <View style={{ marginTop: 12, gap: 6 }}>
        {ws.words.map((w, i) => (
          <Row key={i}>
            <Text style={{ width: 26, textAlign: 'center' }}>{w.emoji ?? '·'}</Text>
            <T size={13} w="700" mono style={{ flex: 1 }}>
              {w.term}
            </T>
            <T size={13} c="tx2" style={{ flex: 1 }}>
              {w.mean}
            </T>
          </Row>
        ))}
      </View>
    </Screen>
  );
}

export function Wrong() {
  const nav = useNav();
  const { S, update } = useStore();
  return (
    <Screen
      dock={
        S.wrong.length ? (
          <Btn
            label={`오답 ${S.wrong.length}문제 다시 풀기`}
            onPress={() => nav.go(quizRoute(S.wrong.map((w) => w.q), '오답노트', 'wrong', { retry: true, back: 'wrong' }))}
          />
        ) : undefined
      }
    >
      <Header title="오답노트" onBack={() => nav.back()} />
      <T size={12} c="tx2">
        다시 풀어서 맞히면 자동으로 빠져요.
      </T>
      <View style={{ gap: 7, marginTop: 12 }}>
        {S.wrong.length ? (
          S.wrong.map((w, i) => (
            <Card key={`${w.q.id}-${i}`} style={{ gap: 5 }}>
              <Row>
                <Tag label={w.q.word ? '단어' : '문제'} tone="m" />
                {w.n > 1 ? <Tag label={`${w.n}번 틀림`} tone="r" /> : null}
              </Row>
              <T size={13} w="700">
                {w.q.prompt || w.q.stem}
              </T>
              <T size={11} c="tx2">
                내 답 {w.my || '(빈칸)'} → 정답 {answerLabel(w.q)}
              </T>
              <Row gap={16}>
                <LinkBtn label="이 문제 풀기" onPress={() => nav.go(quizRoute([w.q], '오답노트', 'wrong', { retry: true, back: 'wrong' }))} />
                <LinkBtn label="외웠어요" c="tx3" onPress={() => update((d) => void d.wrong.splice(i, 1))} />
              </Row>
            </Card>
          ))
        ) : (
          <Card style={{ borderStyle: 'dashed', alignItems: 'center' }}>
            <T size={12} c="tx2">
              오답이 없어요. 퀴즈를 풀어 보세요!
            </T>
          </Card>
        )}
      </View>
    </Screen>
  );
}
