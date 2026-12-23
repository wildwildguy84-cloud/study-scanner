/**
 * AI 문제 생성 (1회 1크레딧). AI 서버가 연결되기 전에는 예시 문항으로 흐름만 보여 주고 크레딧은 쓰지 않는다.
 */
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { aiReady, generateQuestions } from '../ai/client';
import { useNav } from '../core/nav';
import { quizRoute } from '../core/quiz-start';
import { useStore } from '../core/store';
import { Btn, Card, Header, Input, Row, Screen, Seg, T, useT, useToast } from '../core/ui';
import { offlineGenerate } from '../data/samples';
import { uid } from '../logic/ids';
import { credit } from '../logic/rewards';

const CHIPS = ['수학 행렬', '영어 관계대명사', '한국사 근현대사', '과학 전기회로'];

export default function Gen() {
  const t = useT();
  const nav = useNav();
  const toast = useToast();
  const { S, update } = useStore();
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<3 | 5 | 10>(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    const tp = topic.trim();
    if (!tp) return toast('주제를 먼저 적어 주세요');
    setError(null);
    if (!aiReady) {
      const qs = offlineGenerate(tp, count);
      const id = uid('a');
      update((d) => {
        d.sets.unshift({ id, title: `${tp} (예시)`, src: 'ai', qs, score: null, at: Date.now() });
      });
      toast('AI 서버 연결 전이라 예시 문항으로 만들었어요');
      return nav.replace(quizRoute(qs, tp, id));
    }
    if (S.credits < 1) return;
    setBusy(true);
    update((d) => credit(d, -1, 'AI 문제 생성'));
    try {
      const qs = await generateQuestions(S.deviceId, tp, count);
      const id = uid('a');
      update((d) => {
        d.sets.unshift({ id, title: tp, src: 'ai', qs, score: null, at: Date.now() });
      });
      nav.replace(quizRoute(qs, tp, id));
    } catch (e: any) {
      update((d) => credit(d, 1, 'AI 생성 실패 환불'));
      setError(`[AI 문제 생성 단계] ${String(e?.message ?? e)} · 크레딧은 돌려드렸어요`);
    } finally {
      setBusy(false);
    }
  }

  if (aiReady && S.credits < 1) return <NoCredit />;

  return (
    <Screen dock={<Btn label={busy ? '만드는 중…' : aiReady ? 'AI 문제 생성하기 (-1 크레딧)' : '예시 문항 만들기 (무료)'} onPress={generate} disabled={busy} />}>
      <Header title="AI 문제 생성" onBack={() => nav.back()} right={S.pro ? <T size={11} w="700" c="ac">PRO</T> : undefined} />
      {!aiReady ? (
        <Card tone="sf2" style={{ marginBottom: 12 }}>
          <T size={12} c="tx2">
            AI 서버를 연결하기 전이에요. 지금은 예시 문항으로 흐름만 볼 수 있고, 크레딧은 쓰지 않아요.
          </T>
        </Card>
      ) : null}
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <T size={10.5} c="tx3" mono w="700">
          주제 입력
        </T>
        <T size={10.5} c="tx3" mono w="700">
          {aiReady ? '1크레딧' : '무료 예시'}
        </T>
      </Row>
      <Input value={topic} onChangeText={setTopic} placeholder="예: 수학 행렬의 곱셈과 역행렬" />
      <Row style={{ flexWrap: 'wrap', marginTop: 8 }} gap={6}>
        {CHIPS.map((c) => (
          <Pressable
            key={c}
            onPress={() => setTopic(c)}
            style={{ borderWidth: 1, borderColor: topic === c ? t.ac : t.ln, backgroundColor: topic === c ? t.acS : t.sf, borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6 }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: topic === c ? t.tx : t.tx2 }}>{c}</Text>
          </Pressable>
        ))}
      </Row>
      <T size={10.5} c="tx3" mono w="700" style={{ marginTop: 16, marginBottom: 6 }}>
        문항 수
      </T>
      <Seg<3 | 5 | 10> items={[[3, '3문항'], [5, '5문항'], [10, '10문항']]} value={count} onChange={setCount} />
      <Card tone="sf2" style={{ marginTop: 16 }}>
        <Row>
          <Text style={{ color: t.ac }}>✦</Text>
          <T size={12} c="tx2">
            보유 <Text style={{ color: t.tx, fontWeight: '700' }}>{S.credits}</Text>크레딧{aiReady ? ' · 이번 생성 1크레딧 차감, 실패하면 자동 환불' : ''}
          </T>
        </Row>
      </Card>
      {busy ? <ActivityIndicator style={{ marginTop: 20 }} color={t.ac} /> : null}
      {error ? (
        <T size={13} c="bd" style={{ marginTop: 12 }} selectable>
          오류: {error}
        </T>
      ) : null}
    </Screen>
  );
}

function NoCredit() {
  const nav = useNav();
  const toast = useToast();
  const { S } = useStore();
  return (
    <Screen>
      <Header title="AI 문제 생성" onBack={() => nav.back()} />
      <Card tone="sf2" style={{ gap: 10 }}>
        <T size={11} c="tx3" mono>
          PRO · 크레딧
        </T>
        <T size={15} w="700">
          보유 크레딧이 모두 소진되었어요
        </T>
        <T size={12} c="tx2">
          퀴즈를 풀 때마다 크레딧을 드려요(하루 10번까지). 광고 보상과 PRO 구독은 준비 중이에요.
        </T>
        <Card onPress={() => toast('보상형 광고는 준비 중이에요')}>
          <Row>
            <T>▶</T>
            <View style={{ flex: 1 }}>
              <T size={13} w="700">
                보상형 광고 보고 +5 크레딧
              </T>
              <T size={11} c="tx2">
                준비 중 · 하루 5번까지
              </T>
            </View>
          </Row>
        </Card>
        {S.pro ? null : (
          <Card onPress={() => toast('PRO 구독은 준비 중이에요. 결제는 되지 않아요')}>
            <Row>
              <T c="ac">✦</T>
              <View style={{ flex: 1 }}>
                <T size={13} w="700">
                  PRO 구독
                </T>
                <T size={11} c="tx2">
                  월 4,900원 · 월 100크레딧 + 무제한 보관 (준비 중)
                </T>
              </View>
            </Row>
          </Card>
        )}
      </Card>
    </Screen>
  );
}
