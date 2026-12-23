/**
 * 공용 화면 조각: 버튼, 카드, 헤더, 태그, 스위치, 막대, 토스트, 아래쪽 시트
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from './store';
import { MONO, type Theme } from './theme';

export function useT(): Theme {
  return useStore().theme;
}

// ───────── 글자 ─────────
type TxtProps = {
  children?: ReactNode;
  style?: StyleProp<TextStyle>;
  size?: number;
  w?: '400' | '500' | '600' | '700' | '800';
  c?: 'tx' | 'tx2' | 'tx3' | 'ac' | 'gd' | 'bd' | 'heroI' | 'heroS' | 'acI';
  mono?: boolean;
  center?: boolean;
  lines?: number;
  selectable?: boolean;
};
export function T({ children, style, size = 15, w = '400', c = 'tx', mono, center, lines, selectable }: TxtProps) {
  const t = useT();
  return (
    <Text
      numberOfLines={lines}
      selectable={selectable}
      style={[
        { fontSize: size, fontWeight: w, color: t[c], lineHeight: Math.round(size * 1.5) },
        mono && { fontFamily: MONO },
        center && { textAlign: 'center' },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ───────── 버튼 ─────────
export function Btn(p: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const t = useT();
  const kind = p.kind ?? 'primary';
  const bg = kind === 'primary' ? t.ac : kind === 'danger' ? t.bd : t.sf;
  const fg = kind === 'secondary' ? t.tx : t.acI;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!p.disabled }}
      onPress={p.onPress}
      disabled={p.disabled}
      style={({ pressed }) => [
        {
          minHeight: p.small ? 42 : 50,
          borderRadius: 14,
          backgroundColor: bg,
          borderWidth: kind === 'secondary' ? 1 : 0,
          borderColor: t.ln2,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 14,
          opacity: p.disabled ? 0.45 : pressed ? 0.8 : 1,
        },
        p.style,
      ]}
    >
      <Text style={{ color: fg, fontWeight: '700', fontSize: p.small ? 14 : 15 }}>{p.label}</Text>
    </Pressable>
  );
}

export function LinkBtn({ label, onPress, c = 'ac' }: { label: string; onPress: () => void; c?: 'ac' | 'tx3' | 'bd' | 'tx2' }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <T size={12.5} w="700" c={c}>
        {label}
      </T>
    </Pressable>
  );
}

// ───────── 카드 ─────────
export function Card({
  children,
  style,
  onPress,
  onLongPress,
  tone,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onLongPress?: () => void;
  tone?: 'ac' | 'gd' | 'bd' | 'sf2';
}) {
  const t = useT();
  const toneStyle =
    tone === 'ac'
      ? { backgroundColor: t.acS, borderColor: t.acL }
      : tone === 'gd'
        ? { backgroundColor: t.gdS, borderColor: t.gdL }
        : tone === 'bd'
          ? { backgroundColor: t.bdS, borderColor: t.bdL }
          : tone === 'sf2'
            ? { backgroundColor: t.sf2, borderColor: t.ln }
            : { backgroundColor: t.sf, borderColor: t.ln };
  const base = [{ borderWidth: 1, borderRadius: 10, padding: 12 }, toneStyle, style];
  if (!onPress && !onLongPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      style={({ pressed }) => [...base, pressed && { opacity: 0.75 }]}
    >
      {children}
    </Pressable>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

// ───────── 헤더 ─────────
export function Header({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  const t = useT();
  return (
    <Row style={{ marginBottom: 10 }} gap={10}>
      <Pressable
        onPress={onBack}
        accessibilityLabel="뒤로"
        style={[s.iconBtn, { borderColor: t.ln, backgroundColor: t.sf }]}
        hitSlop={6}
      >
        <Text style={{ color: t.tx, fontSize: 22, marginTop: -2 }}>‹</Text>
      </Pressable>
      <T size={16} w="700" center style={{ flex: 1 }} lines={1}>
        {title}
      </T>
      <View style={{ minWidth: 36, alignItems: 'flex-end' }}>{right}</View>
    </Row>
  );
}

export function IconBtn({ label, onPress, a11y }: { label: string; onPress: () => void; a11y: string }) {
  const t = useT();
  return (
    <Pressable onPress={onPress} accessibilityLabel={a11y} style={[s.iconBtn, { borderColor: t.ln, backgroundColor: t.sf }]} hitSlop={6}>
      <Text style={{ color: t.tx, fontSize: 17 }}>{label}</Text>
    </Pressable>
  );
}

// ───────── 화면 틀: 스크롤 영역 + 아래 고정 버튼 ─────────
export function Screen({ children, dock, scroll = true }: { children: ReactNode; dock?: ReactNode; scroll?: boolean }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingTop: 12, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 16, paddingTop: 12 }}>{children}</View>
      )}
      {dock ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 + insets.bottom, gap: 8, backgroundColor: t.bg }}>
          {dock}
        </View>
      ) : (
        <View style={{ height: insets.bottom }} />
      )}
    </View>
  );
}

// ───────── 태그 ─────────
export function Tag({ label, tone = 'ac' }: { label: string; tone?: 'ac' | 'm' | 'r' | 'g' }) {
  const t = useT();
  const c =
    tone === 'm'
      ? { b: t.ln2, bg: t.sf2, fg: t.tx2 }
      : tone === 'r'
        ? { b: t.bdL, bg: t.bdS, fg: t.bd }
        : tone === 'g'
          ? { b: t.gdL, bg: t.gdS, fg: t.gd }
          : { b: t.acL, bg: t.acS, fg: t.ac };
  return (
    <View style={{ borderWidth: 1, borderColor: c.b, backgroundColor: c.bg, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 1 }}>
      <Text style={{ color: c.fg, fontSize: 11, fontWeight: '700', fontFamily: MONO }}>{label}</Text>
    </View>
  );
}

// ───────── 스위치 ─────────
export function Switch({ on, onToggle, a11y }: { on: boolean; onToggle: () => void; a11y: string }) {
  const t = useT();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={a11y}
      style={{ width: 46, height: 28, borderRadius: 99, backgroundColor: on ? t.ac : t.ln2, justifyContent: 'center' }}
    >
      <View
        style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', marginLeft: on ? 21 : 3 }}
      />
    </Pressable>
  );
}

// ───────── 여러 개 중 하나 ─────────
export function Seg<K extends string | number>({ items, value, onChange }: { items: [K, string][]; value: K; onChange: (k: K) => void }) {
  const t = useT();
  return (
    <Row gap={4} style={{ padding: 4, borderWidth: 1, borderColor: t.ln, borderRadius: 10, backgroundColor: t.sf2 }}>
      {items.map(([k, label]) => (
        <Pressable
          key={String(k)}
          onPress={() => onChange(k)}
          accessibilityRole="button"
          accessibilityState={{ selected: k === value }}
          style={{ flex: 1, borderRadius: 7, paddingVertical: 9, alignItems: 'center', backgroundColor: k === value ? t.ac : 'transparent' }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: k === value ? t.acI : t.tx2 }}>{label}</Text>
        </Pressable>
      ))}
    </Row>
  );
}

// ───────── 진행 막대 ─────────
export function Bar({ pct, style, height = 6 }: { pct: number; style?: StyleProp<ViewStyle>; height?: number }) {
  const t = useT();
  return (
    <View style={[{ height, borderRadius: 9, backgroundColor: t.ln, overflow: 'hidden', flex: 1 }, style]}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', backgroundColor: t.ac, borderRadius: 9 }} />
    </View>
  );
}

/** 큰 원 안에 퍼센트 (SVG 없이 테두리 색으로 표시) */
export function ScoreCircle({ pct, size = 96, label }: { pct: number; size?: number; label?: string }) {
  const t = useT();
  const color = pct >= 80 ? t.gd : pct >= 50 ? t.ac : t.bd;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 8,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: t.sf,
      }}
    >
      <Text style={{ fontFamily: MONO, fontWeight: '700', fontSize: size / 4.8, color: t.tx }}>{pct}%</Text>
      {label ? <Text style={{ fontSize: 9, color: t.tx3 }}>{label}</Text> : null}
    </View>
  );
}

// ───────── 입력칸 ─────────
export function Input(props: TextInputProps & { bold?: boolean }) {
  const t = useT();
  const { bold, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={t.tx3}
      {...rest}
      style={[
        {
          fontSize: 16,
          color: t.tx,
          backgroundColor: t.sf2,
          borderWidth: 1,
          borderColor: t.ln2,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontWeight: bold ? '700' : '400',
        },
        style,
      ]}
    />
  );
}

export function SectionTitle({ title, right }: { title: string; right?: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 20, marginBottom: 8 }}>
      <T size={13} w="700">
        {title}
      </T>
      {right ? (
        <T size={11} c="tx3" mono>
          {right}
        </T>
      ) : null}
    </Row>
  );
}

// ───────── 토스트 ─────────
const ToastCtx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastHost({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const op = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const show = useCallback(
    (m: string) => {
      setMsg(m);
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(op, { toValue: 1, duration: 150, useNativeDriver: true }).start();
      timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 200, useNativeDriver: true }).start(), 1900);
    },
    [op],
  );
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 96 + insets.bottom, alignItems: 'center', opacity: op }}
      >
        <View style={{ backgroundColor: '#0F172A', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, maxWidth: '90%' }}>
          <Text style={{ color: '#F8FAFC', fontSize: 12.5, fontWeight: '700' }}>{msg}</Text>
        </View>
      </Animated.View>
    </ToastCtx.Provider>
  );
}

// ───────── 아래쪽 시트 (확인 창) ─────────
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: t.sf,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            padding: 16,
            paddingTop: 18,
            paddingBottom: 16 + insets.bottom,
            gap: 10,
          }}
        >
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  iconBtn: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
