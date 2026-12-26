/**
 * 추출 결과 검토: 잘못 읽은 글자 고치기, 정답 지정, 문항 삭제/추가 → 저장하고 풀기
 */
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { MathText } from '../core/math';
import { hasMatrix } from '../logic/math';
import { useNav } from '../core/nav';
import { quizRoute } from '../core/quiz-start';
import { useStore } from '../core/store';
import { MONO } from '../core/theme';
import type { Q, Word } from '../core/types';
import { Btn, Card, Header, Input, LinkBtn, Memo, Row, Screen, Tag, T, useT } from '../core/ui';
import { addMine } from './Listen';
import { guessEmoji } from '../data/samples';
import { MK, hasAnswer } from '../logic/grading';
import { uid } from '../logic/ids';
import { LOW_CONFIDENCE } from '../parser/parser';

export function Review(p: { title: string; qs: Q[]; ai: boolean; shots: number; confidence?: number; warnings?: string[]; rawText?: string; book?: { title: string; s: string[] } }) {
  const t = useT();
  const nav = useNav();
  const { update } = useStore();
  const [title, setTitle] = useState(p.title);
  const [qs, setQs] = useState<Q[]>(p.qs);
  const [raw, setRaw] = useState(false);
  const miss = qs.filter((q) => !hasAnswer(q)).length;

  const edit = (i: number, patch: Partial<Q>) => setQs((a) => a.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const editChoice = (i: number, ci: number, v: string) =>
    setQs((a) => a.map((q, k) => (k === i ? { ...q, choices: (q.choices ?? []).map((c, j) => (j === ci ? v : c)) } : q)));
  const toggleType = (i: number) =>
    setQs((a) =>
      a.map((q, k) =>
        k !== i
          ? q
          : q.type === 'mc'
            ? { ...q, type: 'short', answer: '', choices: q.choices }
            : { ...q, type: 'mc', answer: null, choices: q.choices && q.choices.length >= 2 ? q.choices : ['', '', '', ''] },
      ),
    );

  function save() {
    const id = uid('s');
    const final = qs.map((q) => ({ ...q, prompt: q.prompt.trim(), choices: q.type === 'mc' ? q.choices?.map((c) => c.trim()) : undefined }));
    update((d) => {
      d.sets.unshift({ id, title: title.trim() || '스캔 세트', src: 'scan', qs: final, score: null, at: Date.now() });
    });
    nav.replace(quizRoute(final, title.trim() || '스캔 세트', id));
  }

  function leave() {
    Alert.alert('검토를 그만둘까요?', '저장하지 않으면 추출한 문항이 사라져요. 사진은 이미 지워졌어요.', [
      { text: '계속 검토', style: 'cancel' },
      { text: '나가기', style: 'destructive', onPress: () => nav.back() },
    ]);
  }

  return (
    <Screen
      dock={
        <>
          {miss ? (
            <T size={11} c="tx2" center>
              정답이 비어 있는 문항 {miss}개 · 객관식은 보기를 눌러 정답을 지정해 주세요
            </T>
          ) : null}
          <Btn label={qs.length ? '저장하고 풀기' : '문항이 없어요'} onPress={save} disabled={!!miss || !qs.length} />
        </>
      }
    >
      <Header title="추출 결과 검토" onBack={leave} right={<LinkBtn label={raw ? '문항' : '원문'} onPress={() => setRaw(!raw)} c="tx2" />} />
      <T size={12} c="tx2">
        {qs.length}문항 · {p.ai ? 'AI 정밀 추출' : '기기 인식'} · 사진 {p.shots}장 · 잘못 읽은 글자는 바로 고칠 수 있어요
      </T>
      {p.book ? (
        <Memo i={1} tape="left" tilt={-0.5} style={{ marginTop: 10 }}>
          <T hand size={16}>
            영어 책 쪽 같아요
          </T>
          <T size={12} c="tx2">
            문제로 만들지 않고, 문장마다 읽어 주고 번역해 주는 듣기로 볼 수 있어요. 순서도 문단대로 다시 맞췄어요.
          </T>
          <Btn
            label="듣기로 읽기"
            icon="headphone"
            small
            style={{ marginTop: 8 }}
            onPress={() => {
              let id = '';
              update((d) => void (id = addMine(d, p.book!)));
              nav.replace({ name: 'listenPlay', key: `mine:${id}` });
            }}
          />
        </Memo>
      ) : null}
      {p.confidence != null && p.confidence < LOW_CONFIDENCE ? (
        <Card tone="bd" style={{ marginTop: 8 }}>
          <T size={12} c="bd" w="700">
            인식이 불안정해요 (신뢰도 {Math.round(p.confidence * 100)}%)
          </T>
          <T size={11} c="tx2">
            사진을 더 밝고 반듯하게 다시 찍거나, 손글씨가 많으면 AI 정밀 추출을 써 보세요.
          </T>
        </Card>
      ) : null}
      {(p.warnings ?? []).map((w, i) => (
        <T key={i} size={11} c="tx3">
          · {w}
        </T>
      ))}

      {raw ? (
        <Card style={{ marginTop: 10 }}>
          <T size={12} mono selectable>
            {p.rawText || '(원문 없음)'}
          </T>
        </Card>
      ) : (
        <>
          <Input value={title} onChangeText={setTitle} bold style={{ marginTop: 10 }} accessibilityLabel="세트 이름" />
          {qs.map((q, i) => (
            <Card key={q.id} style={{ marginTop: 10, gap: 8 }}>
              <Row>
                <Tag label={`${q.no ?? i + 1}번`} tone="m" />
                <Pressable onPress={() => toggleType(i)} hitSlop={6}>
                  <Tag label={q.type === 'mc' ? `${q.choices?.length ?? 0}지선다 ⇄` : '주관식 ⇄'} />
                </Pressable>
                {!hasAnswer(q) ? <Tag label="정답 필요" tone="r" /> : null}
                {q.needsFigure ? <Tag label="그림 있음" tone="m" /> : null}
                <View style={{ flex: 1 }} />
                <LinkBtn label="삭제" c="tx3" onPress={() => setQs((a) => a.filter((_, k) => k !== i))} />
              </Row>
              {q.passage != null ? (
                <Input value={q.passage} onChangeText={(v) => edit(i, { passage: v })} multiline style={{ fontSize: 13 }} placeholder="지문" />
              ) : null}
              {q.stem != null ? (
                <Input value={q.stem} onChangeText={(v) => edit(i, { stem: v })} multiline style={{ fontSize: 14 }} placeholder="문장 (빈칸은 ____)" />
              ) : null}
              {q.stem && hasMatrix(q.stem) ? (
                <View style={{ paddingVertical: 4 }}>
                  <MathText text={q.stem} size={15} />
                </View>
              ) : null}
              <Input
                value={q.prompt}
                onChangeText={(v) => edit(i, { prompt: v })}
                multiline
                bold
                style={{ fontSize: 14 }}
                placeholder="질문 (빈칸 문제는 비워도 돼요)"
              />
              {q.needsFigure ? (
                <T size={11} c="tx3">
                  그림·그래프가 있는 문항이에요. 그림 잘라 저장은 다음 버전에서 돼요. 풀 때는 시험지를 함께 봐 주세요.
                </T>
              ) : null}
              {q.type === 'mc' ? (
                <>
                  {(q.choices ?? []).map((c, ci) => {
                    const ok = q.answer === ci;
                    return (
                      <Row key={ci} gap={6}>
                        <Pressable
                          onPress={() => edit(i, { answer: ci })}
                          accessibilityLabel={`${ci + 1}번을 정답으로`}
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 6,
                            borderWidth: 1,
                            borderColor: ok ? t.gd : t.ln,
                            backgroundColor: ok ? t.gd : t.sf2,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ color: ok ? '#fff' : t.tx2, fontWeight: '800' }}>{MK[ci]}</Text>
                        </Pressable>
                        <Input value={c} onChangeText={(v) => editChoice(i, ci, v)} style={{ flex: 1, fontSize: 14, paddingVertical: 7 }} />
                      </Row>
                    );
                  })}
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T size={11} c="tx3">
                      번호를 눌러 정답 지정
                    </T>
                    <Row gap={14}>
                      {(q.choices?.length ?? 0) > 2 ? (
                        <LinkBtn
                          label="보기 빼기"
                          c="tx3"
                          onPress={() =>
                            edit(i, {
                              choices: q.choices?.slice(0, -1),
                              answer: typeof q.answer === 'number' && q.answer >= (q.choices?.length ?? 0) - 1 ? null : q.answer,
                            })
                          }
                        />
                      ) : null}
                      {(q.choices?.length ?? 0) < 5 ? <LinkBtn label="보기 더하기" onPress={() => edit(i, { choices: [...(q.choices ?? []), ''] })} /> : null}
                    </Row>
                  </Row>
                </>
              ) : (
                <Input
                  value={String(q.answer ?? '')}
                  onChangeText={(v) => edit(i, { answer: v })}
                  placeholder="정답 입력"
                  autoCapitalize="none"
                  style={{ fontSize: 14 }}
                />
              )}
              <Input value={q.expl ?? ''} onChangeText={(v) => edit(i, { expl: v || undefined })} placeholder="해설 (선택)" style={{ fontSize: 13 }} />
            </Card>
          ))}
          <Btn
            label="+ 문항 직접 추가"
            kind="secondary"
            small
            style={{ marginTop: 12 }}
            onPress={() => setQs((a) => [...a, { id: uid('m'), type: 'mc', prompt: '', choices: ['', '', '', ''], answer: null, no: a.length + 1 }])}
          />
        </>
      )}
    </Screen>
  );
}

export function WordReview(p: { title: string; words: Word[]; ai: boolean; shots: number; rawText?: string }) {
  const nav = useNav();
  const t = useT();
  const { update } = useStore();
  const [title, setTitle] = useState(p.title);
  const [words, setWords] = useState<Word[]>(p.words.length ? p.words : [{ term: '', mean: '' }]);
  const [raw, setRaw] = useState(false);
  const valid = words.filter((w) => w.term.trim() && w.mean.trim());
  const edit = (i: number, patch: Partial<Word>) => setWords((a) => a.map((w, k) => (k === i ? { ...w, ...patch } : w)));

  function save() {
    const id = uid('w');
    const ws = valid.map((w) => {
      const ex = (w.ex ?? []).map((e) => e.trim()).filter(Boolean);
      return { term: w.term.trim(), mean: w.mean.trim(), emoji: w.emoji ?? guessEmoji(w.mean), ...(w.pos ? { pos: w.pos } : {}), ...(ex.length ? { ex } : {}) };
    });
    update((d) => {
      d.wsets.unshift({ id, title: title.trim() || '단어장', words: ws, score: null, at: Date.now() });
    });
    nav.replace({ name: 'wsetup', wsId: id });
  }

  return (
    <Screen dock={<Btn label={`${valid.length}개 단어 저장하고 퀴즈`} onPress={save} disabled={!valid.length} />}>
      <Header title="단어 검토" onBack={() => nav.back()} right={<LinkBtn label={raw ? '단어' : '원문'} onPress={() => setRaw(!raw)} c="tx2" />} />
      <T size={12} c="tx2">
        {p.ai ? 'AI 정밀 추출' : '기기 인식'} · 사진 {p.shots}장 · {words.some((w) => w.ex?.length) ? '단어·뜻풀이·예문 칸을 나눠서 뽑았어요' : '"영어 단어 + 뜻"이 한 줄에 있는 것을 뽑았어요'}
      </T>
      {!p.words.length ? (
        <Card tone="bd" style={{ marginTop: 8 }}>
          <T size={12} c="bd" w="700">
            단어를 찾지 못했어요
          </T>
          <T size={11} c="tx2">
            원문을 보고 직접 적거나, 단어와 뜻이 한 줄에 같이 보이게 다시 찍어 주세요.
          </T>
        </Card>
      ) : null}
      {raw ? (
        <Card style={{ marginTop: 10 }}>
          <T size={12} mono selectable>
            {p.rawText || '(원문 없음)'}
          </T>
        </Card>
      ) : (
        <>
          <Input value={title} onChangeText={setTitle} bold style={{ marginTop: 10 }} accessibilityLabel="단어장 이름" />
          {words.map((w, i) => (
            <View key={i} style={{ marginTop: 8, gap: 4 }}>
              <Row gap={6}>
                <Text style={{ fontSize: 20, width: 28, textAlign: 'center', color: t.tx3 }}>{w.emoji || guessEmoji(w.mean) || '·'}</Text>
                <Input value={w.term} onChangeText={(v) => edit(i, { term: v })} placeholder="단어" autoCapitalize="none" style={{ flex: 1, fontFamily: MONO, fontSize: 14 }} />
                {w.pos ? (
                  <T size={12} c="tx3" mono>
                    {w.pos}
                  </T>
                ) : null}
                <Pressable onPress={() => setWords((a) => a.filter((_, k) => k !== i))} accessibilityLabel="삭제" hitSlop={6}>
                  <Text style={{ color: t.tx3, fontSize: 16, paddingHorizontal: 4 }}>✕</Text>
                </Pressable>
              </Row>
              <Input
                value={w.mean}
                onChangeText={(v) => edit(i, { mean: v, emoji: undefined })}
                placeholder="뜻 (뜻풀이)"
                multiline={w.mean.length > 24}
                style={{ marginLeft: 34, fontSize: 14 }}
              />
              {w.ex?.length ? (
                <Input
                  value={w.ex.join('\n')}
                  onChangeText={(v) => edit(i, { ex: v.split('\n') })}
                  placeholder="예문 (한 줄에 하나)"
                  multiline
                  autoCapitalize="none"
                  style={{ marginLeft: 34, fontSize: 13 }}
                  accessibilityLabel={`${w.term} 예문`}
                />
              ) : null}
            </View>
          ))}
          <Btn label="+ 단어 추가" kind="secondary" small style={{ marginTop: 12 }} onPress={() => setWords((a) => [...a, { term: '', mean: '' }])} />
        </>
      )}
    </Screen>
  );
}
