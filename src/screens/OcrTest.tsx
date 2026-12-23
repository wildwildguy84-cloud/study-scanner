/**
 * 인식 테스트 화면 (1단계 시제품 그대로, 설정 › 인식 테스트에서 열림):
 * 촬영/앨범 → 기기 안 글자 인식 → 문항 파서 → 결과 확인·공유. 파서 개선용.
 */
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { pickFromAlbum, scanWithCamera } from '../ocr/scan';
import { recognizePages } from '../ocr/recognize';
import { LOW_CONFIDENCE, parseExamPages, type ParseResult } from '../parser/parser';
import { isOcrAvailable } from '../../modules/mlkit-ocr';

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];

export default function OcrTest({ onBack }: { onBack: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  async function run(source: 'camera' | 'album') {
    setError(null);
    let stage = source === 'camera' ? '촬영' : '앨범 가져오기';
    try {
      const { uris, note } = source === 'camera' ? await scanWithCamera() : await pickFromAlbum();
      if (note) setError(note);
      if (uris.length === 0) return;
      const started = Date.now();
      stage = '글자 인식';
      setBusy(`글자 읽는 중 0/${uris.length}`);
      const pages = await recognizePages(uris, (d, t) => setBusy(`글자 읽는 중 ${d}/${t}`));
      stage = '문항 나누기';
      setBusy('문항 나누는 중');
      setResult(parseExamPages(pages));
      setElapsed((Date.now() - started) / 1000);
      setShowRaw(false);
    } catch (e: any) {
      setError(`[${stage} 단계] ${String(e?.message ?? e)}`);
    } finally {
      setBusy(null);
    }
  }

  async function shareResult() {
    if (!result) return;
    const summary = result.questions
      .map(
        (q) =>
          `[${q.number}] ${q.question}\n` +
          (q.passage ? `  지문: ${q.passage.replace(/\n/g, ' / ')}\n` : '') +
          q.choices.map((c, i) => `  ${CIRCLED[i] ?? i + 1} ${c}`).join('\n') +
          (q.answer ? `\n  정답: ${CIRCLED[q.answer - 1]}` : '') +
          (q.needsFigure ? '\n  (그림 필요)' : ''),
      )
      .join('\n\n');
    await Share.share({
      message:
        `== 인식 결과 (신뢰도 ${result.confidence}, ${result.columns}단, ${elapsed.toFixed(1)}초) ==\n` +
        `${result.warnings.join(' · ')}\n\n${summary}\n\n== 원문 ==\n${result.orderedText}`,
    });
  }

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <Pressable onPress={onBack} style={{ paddingHorizontal: 16 }} hitSlop={8}>
        <Text style={{ color: '#2563EB', fontWeight: '700' }}>‹ 설정으로</Text>
      </Pressable>
      <Text style={s.title}>시험지 인식 테스트</Text>

      <View style={s.row}>
        <Btn label="📷 시험지 촬영" onPress={() => run('camera')} disabled={!!busy} />
        <Btn label="🖼 앨범에서" onPress={() => run('album')} disabled={!!busy} />
      </View>

      {!isOcrAvailable && <Text style={s.error}>글자 인식 모듈이 앱에 없어요. 이 화면을 캡처해 주세요.</Text>}

      {busy && (
        <View style={s.center}>
          <ActivityIndicator size="large" />
          <Text style={s.muted}>{busy}</Text>
        </View>
      )}
      {error && <Text style={s.error}>오류: {error}</Text>}

      {result && !busy && (
        <>
          <View style={s.summary}>
            <Text style={s.summaryText}>
              문항 {result.questions.length}개 · {result.columns}단 · {elapsed.toFixed(1)}초 · 신뢰도{' '}
              {Math.round(result.confidence * 100)}%
            </Text>
            {result.confidence < LOW_CONFIDENCE && (
              <Text style={s.warn}>인식이 불안정해요. (나중에 여기서 AI 정밀 추출을 제안)</Text>
            )}
            {result.warnings.map((w, i) => (
              <Text key={i} style={s.warn}>
                · {w}
              </Text>
            ))}
            <View style={s.row}>
              <Btn small label={showRaw ? '문항 보기' : '원문 보기'} onPress={() => setShowRaw(!showRaw)} />
              <Btn small label="결과 공유" onPress={shareResult} />
            </View>
          </View>

          <ScrollView style={s.list} contentContainerStyle={{ paddingBottom: 40 }}>
            {showRaw ? (
              <Text selectable style={s.raw}>
                {result.orderedText}
              </Text>
            ) : (
              result.questions.map((q) => (
                <View key={q.number} style={s.card}>
                  <Text style={s.qnum}>
                    {q.number}번 {q.needsFigure ? '🖼 그림 필요' : ''}
                  </Text>
                  {!!q.passage && <Text style={s.passage}>{q.passage}</Text>}
                  <Text style={s.question}>{q.question || '(질문을 찾지 못함)'}</Text>
                  {q.choices.map((c, i) => (
                    <Text key={i} style={[s.choice, q.answer === i + 1 && s.answer]}>
                      {CIRCLED[i] ?? `(${i + 1})`} {c}
                    </Text>
                  ))}
                </View>
              ))
            )}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

function Btn(p: { label: string; onPress: () => void; disabled?: boolean; small?: boolean }) {
  return (
    <Pressable
      onPress={p.onPress}
      disabled={p.disabled}
      style={({ pressed }) => [s.btn, p.small && s.btnSmall, (pressed || p.disabled) && { opacity: 0.5 }]}
    >
      <Text style={[s.btnText, p.small && { fontSize: 14 }]}>{p.label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F8FF', paddingTop: 12 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center', marginBottom: 12, color: '#1E3A8A' },
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginVertical: 6 },
  btn: { flex: 1, backgroundColor: '#2563EB', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnSmall: { paddingVertical: 8, backgroundColor: '#64748B' },
  btnText: { color: 'white', fontSize: 16, fontWeight: '600' },
  center: { alignItems: 'center', marginTop: 30, gap: 8 },
  muted: { color: '#64748B' },
  error: { color: '#DC2626', padding: 16 },
  summary: { marginHorizontal: 16, padding: 12, backgroundColor: 'white', borderRadius: 12 },
  summaryText: { fontWeight: '600', color: '#0F172A' },
  warn: { color: '#B45309', marginTop: 4, fontSize: 13 },
  list: { flex: 1, marginTop: 8, paddingHorizontal: 16 },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 14, marginBottom: 10 },
  qnum: { fontWeight: '700', color: '#2563EB', marginBottom: 6 },
  passage: { backgroundColor: '#F1F5F9', padding: 10, borderRadius: 8, marginBottom: 8, color: '#334155' },
  question: { fontSize: 16, fontWeight: '600', marginBottom: 8, color: '#0F172A' },
  choice: { fontSize: 15, paddingVertical: 4, color: '#1E293B' },
  answer: { color: '#16A34A', fontWeight: '700' },
  raw: { fontFamily: 'monospace', fontSize: 12, color: '#0F172A', backgroundColor: 'white', padding: 12 },
});
