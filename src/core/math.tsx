/**
 * 수식이 들어간 문장 보여 주기. 행렬은 괄호 안에 칸을 맞춘 진짜 행렬 모양으로 그린다.
 * (예: "A = [[1, 2], [3, 4]]" →  A = ⎡1 2⎤ / ⎣3 4⎦ )
 */
import { Text, View, type StyleProp, type TextStyle } from 'react-native';
import { splitMath } from '../logic/math';
import { useT } from './ui';

export function Matrix({ rows, paren, size = 18, color }: { rows: string[][]; paren?: boolean; size?: number; color?: string }) {
  const t = useT();
  const c = color ?? t.tx;
  const cols = rows[0]?.length ?? 0;
  // 칸 너비: 열마다 가장 긴 글자에 맞춤
  const widths = Array.from({ length: cols }, (_, j) => Math.max(...rows.map((r) => (r[j] ?? '').length)));
  const bracket = (side: 'l' | 'r') => (
    <View
      style={{
        width: 7,
        alignSelf: 'stretch',
        borderColor: c,
        borderTopWidth: paren ? 0 : 2,
        borderBottomWidth: paren ? 0 : 2,
        [side === 'l' ? 'borderLeftWidth' : 'borderRightWidth']: 2,
        borderRadius: paren ? 10 : 1,
        [side === 'l' ? 'borderTopRightRadius' : 'borderTopLeftRadius']: 0,
        [side === 'l' ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 0,
      }}
    />
  );
  return (
    <View
      accessible
      accessibilityLabel={`${rows.length}행 ${cols}열 행렬: ${rows.map((r) => r.join(', ')).join(' / ')}`}
      style={{ flexDirection: 'row', alignItems: 'stretch', marginHorizontal: 4, marginVertical: 2 }}
    >
      {bracket('l')}
      <View style={{ paddingHorizontal: 6, paddingVertical: 3, gap: 2 }}>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: size * 0.9 }}>
            {r.map((cell, j) => (
              <Text
                key={j}
                style={{ fontSize: size, color: c, textAlign: 'center', minWidth: Math.max(1, widths[j]) * size * 0.62, fontVariant: ['tabular-nums'] }}
              >
                {cell.replace(/^-/, '−')}
              </Text>
            ))}
          </View>
        ))}
      </View>
      {bracket('r')}
    </View>
  );
}

/** 글자와 행렬이 섞인 문장. 행렬이 없으면 평범한 글자 하나로 그린다. */
export function MathText({ text, style, size = 17 }: { text: string; style?: StyleProp<TextStyle>; size?: number }) {
  const t = useT();
  const segs = splitMath(text);
  if (segs.length === 1 && segs[0].kind === 'text') return <Text style={[{ fontSize: size, color: t.tx }, style]}>{text}</Text>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
      {segs.map((sg, i) =>
        sg.kind === 'text' ? (
          <Text key={i} style={[{ fontSize: size, color: t.tx }, style]}>
            {sg.s}
          </Text>
        ) : (
          <Matrix key={i} rows={sg.rows} paren={sg.paren} size={size} />
        ),
      )}
    </View>
  );
}
