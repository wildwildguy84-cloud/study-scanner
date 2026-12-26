/**
 * 촬영(최대 20장) → 추출. 기본 추출은 기기 안 ML Kit(무료), AI 정밀 추출은 5장당 1크레딧.
 * 추출이 끝나면 원본 사진은 바로 지운다.
 */
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { isOcrAvailable } from '../../modules/mlkit-ocr';
import { aiReady, preciseExtract } from '../ai/client';
import { useNav } from '../core/nav';
import { useStore } from '../core/store';
import { Btn, Card, Header, Row, Screen, Switch, T, useT, useToast } from '../core/ui';
import type { Word } from '../core/types';
import { guessEmoji } from '../data/samples';
import { fromParsed } from '../logic/convert';
import { parseVocabTable } from '../logic/vocabTable';
import { credit } from '../logic/rewards';
import { parseWordLines } from '../logic/words';
import { deletePhoto, keepPhoto, photoExists, recognizePagesSafe } from '../ocr/recognize';
import { MAX_PAGES, pickFromAlbum, scanWithCamera } from '../ocr/scan';
import { orderLines, parseExamPages } from '../parser/parser';
import { bookFromPages, looksLikeProse } from '../listen/book';
import { addMine } from './Listen';

type Busy = { pct: number; step: number; label: string };

export default function Scan({ mode }: { mode: 'quiz' | 'word' | 'book' }) {
  const t = useT();
  const nav = useNav();
  const toast = useToast();
  const { S, update } = useStore();
  const [photos, setPhotos] = useState<string[]>([]);
  const [ai, setAi] = useState(false);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const word = mode === 'word';
  const book = mode === 'book';
  const n = photos.length;
  const cost = Math.ceil(n / 5);

  async function add(source: 'camera' | 'album') {
    setError(null);
    let stage = source === 'camera' ? '촬영' : '앨범';
    try {
      const { uris, note } = source === 'camera' ? await scanWithCamera() : await pickFromAlbum();
      if (note) setError(note);
      if (!uris.length) return;
      const room = MAX_PAGES - photos.length;
      uris.slice(room).forEach(deletePhoto); // 20장을 넘는 사진은 바로 지움
      stage = '사진 저장';
      const kept: string[] = [];
      for (const u of uris.slice(0, room)) kept.push(await keepPhoto(u));
      const next = photos.concat(kept);
      setPhotos(next);
      toast(uris.length > room ? `20장까지만 담았어요` : `${next.length}장 찍었어요`);
    } catch (e: any) {
      setError(`[${stage} 단계] ${String(e?.message ?? e)}`);
    }
  }

  function remove(i: number) {
    deletePhoto(photos[i]);
    setPhotos(photos.filter((_, k) => k !== i));
  }

  async function extract() {
    if (!n) return;
    setError(null);
    const dateLabel = `${new Date().getMonth() + 1}/${new Date().getDate()}`;
    let stage = ai ? 'AI 정밀 추출' : '글자 인식';
    try {
      if (ai && !book) {
        if (!aiReady) throw new Error('AI 서버가 아직 연결되지 않았어요. 기본 추출을 써 주세요');
        if (S.credits < cost) {
          toast('크레딧이 부족해요');
          return;
        }
        update((d) => credit(d, -cost, 'AI 정밀 추출'));
        setBusy({ pct: 5, step: 0, label: '5장씩 나눠 보내는 중' });
        let result;
        try {
          result = await preciseExtract(S.deviceId, mode, photos, (done, total) =>
            setBusy({ pct: Math.round((done / total) * 90), step: done < total ? 1 : 2, label: `AI가 읽는 중 ${done}/${total}` }),
          );
        } catch (e) {
          update((d) => credit(d, cost, 'AI 추출 실패 환불'));
          throw e;
        }
        photos.forEach(deletePhoto);
        setPhotos([]);
        if (word) {
          const words = result.words.map((w) => ({ ...w, emoji: guessEmoji(w.mean) }));
          nav.replace({ name: 'wreview', title: `단어장 · ${dateLabel}`, words, ai: true, shots: n });
        } else nav.replace({ name: 'review', title: `스캔 · ${dateLabel}`, qs: result.qs, ai: true, shots: n });
        return;
      }

      if (!isOcrAvailable) throw new Error('글자 인식 모듈이 앱에 없어요. 앱을 새로 설치해야 해요');
      const missing = photos.map((u, k) => (photoExists(u) ? 0 : k + 1)).filter(Boolean);
      if (missing.length) {
        throw new Error(`${missing.join(', ')}번째 사진 파일이 없어요. 그 사진을 지우고 다시 찍어 주세요`);
      }
      setBusy({ pct: 5, step: 0, label: `글자 읽는 중 0/${n}` });
      const { pages, plain, failed } = await recognizePagesSafe(photos, (d, total) =>
        setBusy({ pct: Math.round((d / total) * 80), step: 0, label: `글자 읽는 중 ${d}/${total}` }),
      );
      if (!pages.length) throw new Error(failed[0]?.message ?? '글자를 읽지 못했어요');
      const pageWarnings = failed.map((f) => `${f.page}번째 사진은 읽지 못했어요 (${f.message})`);
      photos.forEach(deletePhoto); // 다 읽은 뒤에만 지운다
      setPhotos([]);
      const order = (ls: typeof plain[number]) => orderLines(ls).ordered;
      if (book) {
        // 영어 책 쪽: 문제로 만들지 않고 듣기 학습에서 읽어 주고 번역
        const b = bookFromPages(plain, order);
        if (!b.s.length) throw new Error('영어 문장을 찾지 못했어요. 글자가 잘 보이게 다시 찍어 주세요');
        let id = '';
        update((d) => void (id = addMine(d, b)));
        nav.replace({ name: 'listenPlay', key: `mine:${id}` });
        return;
      }
      stage = word ? '단어 나누기' : '문항 나누기';
      setBusy({ pct: 90, step: 1, label: word ? '단어를 나누는 중' : '필기·채점 표시 걸러내는 중' });
      if (word) {
        const lines = pages.flat().map((l) => l.text);
        // 표로 된 단어장(번호 | 단어(품사)·뜻풀이 | 예문)은 칸을 나눠서, 아니면 "단어 뜻" 줄로 읽는다
        const tableWords: Word[] = [];
        for (const pg of pages) {
          const rows = parseVocabTable(pg);
          if (rows) tableWords.push(...rows.map((r) => ({ term: r.term, mean: r.mean, pos: r.pos, ex: r.ex })));
        }
        const words = (tableWords.length ? tableWords : parseWordLines(lines)).map((w) => ({ ...w, emoji: guessEmoji(w.mean) }));
        nav.replace({ name: 'wreview', title: `단어장 · ${dateLabel}`, words, ai: false, shots: n, rawText: [...pageWarnings, ...lines].join('\n') });
      } else {
        const parsed = parseExamPages(pages);
        setBusy({ pct: 100, step: 2, label: '문항 구조화' });
        nav.replace({
          name: 'review',
          title: `스캔 · ${dateLabel}`,
          qs: fromParsed(parsed.questions, `s${Date.now().toString(36)}-`),
          ai: false,
          shots: n,
          confidence: parsed.confidence,
          warnings: [...pageWarnings, ...parsed.warnings],
          rawText: parsed.orderedText,
          // 영어 책 본문 같으면 검토 화면 위에 '듣기로 읽기'를 띄운다
          ...(looksLikeProse(plain) ? { book: bookFromPages(plain, order) } : {}),
        });
      }
    } catch (e: any) {
      setError(`[${stage} 단계] ${String(e?.message ?? e)}`);
      setBusy(null);
    }
  }

  if (busy) return <Extracting busy={busy} ai={ai} word={word} shots={n} />;

  return (
    <Screen
      dock={
        <Btn
          label={n ? (book ? `읽어 주기 (${n}장 · 무료)` : `${word ? '단어' : '문제'} 추출 (${n}장 · ${ai ? `-${cost}크레딧` : '무료'})`) : '먼저 사진을 찍어 주세요'}
          onPress={extract}
          disabled={!n}
        />
      }
    >
      <Header
        title={book ? '영어 책 찍기' : word ? '단어장 촬영' : '시험지 촬영'}
        onBack={() => {
          photos.forEach(deletePhoto);
          nav.back();
        }}
        right={
          <T mono w="700" c="tx2">
            {n}/{MAX_PAGES}
          </T>
        }
      />

      <View style={{ height: 230, borderRadius: 14, overflow: 'hidden', backgroundColor: '#0B111C' }}>
        {n ? (
          <Image source={{ uri: photos[n - 1] }} style={{ flex: 1 }} resizeMode="contain" accessibilityLabel="방금 찍은 사진" />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <Text style={{ fontSize: 40 }}>📄</Text>
            <Text style={{ color: '#CBD5E1', textAlign: 'center', marginTop: 8, fontSize: 13 }}>
              카메라는 종이 경계를 자동으로 찾아 반듯하게 펴 줘요.{'\n'}한 번에 여러 장 찍을 수 있어요.
            </Text>
          </View>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 12 }}>
        {Array.from({ length: Math.max(5, Math.min(MAX_PAGES, n + 1)) }, (_, i) =>
          i < n ? (
            <View key={i} style={{ width: 42, height: 54 }}>
              <Image source={{ uri: photos[i] }} style={{ width: 42, height: 54, borderRadius: 5 }} />
              <Text style={{ position: 'absolute', left: 3, top: 3, backgroundColor: t.hero, color: '#fff', fontSize: 8, paddingHorizontal: 3, borderRadius: 2 }}>
                {i + 1}
              </Text>
              <Pressable
                onPress={() => remove(i)}
                accessibilityLabel={`${i + 1}번째 사진 지우기`}
                hitSlop={6}
                style={{ position: 'absolute', right: 2, top: 2, width: 16, height: 16, borderRadius: 8, backgroundColor: t.hero, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ color: '#fff', fontSize: 8 }}>✕</Text>
              </Pressable>
            </View>
          ) : (
            <View
              key={i}
              style={{ width: 42, height: 54, borderRadius: 5, borderWidth: 1, borderStyle: 'dashed', borderColor: t.ln2, backgroundColor: t.sf2, alignItems: 'center', justifyContent: 'center' }}
            >
              <T size={10} c="tx3" mono>
                {i + 1}
              </T>
            </View>
          ),
        )}
      </ScrollView>
      <T size={11} c="tx3" center>
        최대 20장 · 추출은 5장씩 나눠서 처리
      </T>

      <Row style={{ marginTop: 10 }}>
        <Btn label="촬영" icon="camera" style={{ flex: 1 }} onPress={() => add('camera')} disabled={n >= MAX_PAGES} />
        <Btn label="앨범에서" icon="image" kind="secondary" style={{ flex: 1 }} onPress={() => add('album')} disabled={n >= MAX_PAGES} />
      </Row>

      {book ? (
        <T size={11.5} c="tx2" style={{ marginTop: 14 }}>
          찍은 쪽은 문제로 만들지 않고 듣기 학습에서 문장마다 읽어 줘요. 글자는 이 휴대폰 안에서 읽고, 사진은 바로 지워요. 찍은 글은 이 휴대폰에만 저장돼요.
        </T>
      ) : (
      <Card style={{ marginTop: 14 }}>
        <Row>
          <View style={{ flex: 1 }}>
            <T size={13.5} w="700">
              AI 정밀 추출
            </T>
            <T size={11} c="tx2">
              {aiReady ? '손글씨가 많을 때 · 5장당 1크레딧' : '준비 중이에요 (AI 서버 연결 전)'}
            </T>
          </View>
          <Switch on={ai} onToggle={() => (aiReady ? setAi(!ai) : toast('AI 정밀 추출은 준비 중이에요'))} a11y="AI 정밀 추출" />
        </Row>
      </Card>
      )}
      <T size={11} c="tx3" style={{ marginTop: 8 }}>
        기본 추출은 기기 안에서 무료로 처리돼요. 원본 사진은 추출 후 바로 지워요.
        {ai ? ' AI 정밀 추출은 사진을 Google Gemini로 잠깐 보내고 저장하지 않아요.' : ''}
      </T>
      {error ? (
        <T size={13} c="bd" style={{ marginTop: 10 }} selectable>
          오류: {error}
        </T>
      ) : null}
    </Screen>
  );
}

function Extracting({ busy, ai, word, shots }: { busy: Busy; ai: boolean; word: boolean; shots: number }) {
  const t = useT();
  const steps = ai
    ? [
        ['5장씩 나눠 전송', '추출에만 쓰고 저장하지 않아요'],
        ['AI 정밀 추출', '손글씨·정답 체크는 무시'],
        ['정리', '문항·보기·정답을 나눠 담아요'],
      ]
    : [
        ['글자 인식 (기기 안)', '사진은 서버로 보내지 않아요'],
        ['필기·채점 표시 걸러내기', '체크·동그라미 잡음 제거'],
        [word ? '단어 정리' : '문항 구조화', word ? '단어와 뜻을 짝지어요' : '문항·보기·정답을 나눠 담아요'],
      ];
  return (
    <Screen>
      <View style={{ alignItems: 'center', marginTop: 40 }}>
        <ActivityIndicator size="large" color={t.ac} />
        <T size={28} w="700" mono style={{ marginTop: 12 }}>
          {busy.pct}%
        </T>
        <T size={17} w="700">
          {word ? '단어를 뽑고 있어요' : '문제를 만들고 있어요'}
        </T>
        <T size={11} c="tx2" mono>
          사진 {shots}장 · {busy.label}
        </T>
      </View>
      <View style={{ borderWidth: 1, borderColor: t.ln, borderRadius: 10, backgroundColor: t.sf, marginTop: 24 }}>
        {steps.map(([a, b], i) => {
          const done = i < busy.step;
          const on = i === busy.step;
          return (
            <Row key={a} style={{ padding: 12, opacity: done || on ? 1 : 0.45, borderTopWidth: i ? 1 : 0, borderTopColor: t.ln }} gap={10}>
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: done || on ? t.ac : t.ln2,
                  backgroundColor: done ? t.ac : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 10, color: done ? t.acI : t.ac, fontWeight: '800' }}>{done ? '✓' : on ? '●' : ''}</Text>
              </View>
              <View>
                <T size={13} w="700">
                  {a}
                </T>
                <T size={11} c="tx2">
                  {b}
                </T>
              </View>
            </Row>
          );
        })}
      </View>
    </Screen>
  );
}
