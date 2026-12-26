/**
 * 공용 화면 조각: 버튼, 카드, 헤더, 태그, 스위치, 막대, 토스트, 아래쪽 시트
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Image,
  ImageBackground,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from './store';
import { HAND, MONO, PEN, type Theme } from './theme';

export function useT(): Theme {
  return useStore().theme;
}

// ───────── 그림 자료 (다꾸 속지·마테·아이콘) ─────────
export const ICONS = {
  back: require('../../assets/diary/ic_back.png'),
  close: require('../../assets/diary/ic_close.png'),
  check: require('../../assets/diary/ic_check.png'),
  plus: require('../../assets/diary/ic_plus.png'),
  book: require('../../assets/diary/ic_book.png'),
  wrong: require('../../assets/diary/ic_wrong.png'),
  calendar: require('../../assets/diary/ic_calendar.png'),
  star: require('../../assets/diary/ic_star.png'),
  camera: require('../../assets/diary/ic_camera.png'),
  gear: require('../../assets/diary/ic_gear.png'),
  heart: require('../../assets/diary/ic_heart.png'),
  heartFill: require('../../assets/diary/ic_heart_fill.png'),
  sparkle: require('../../assets/diary/ic_sparkle.png'),
  pencil: require('../../assets/diary/ic_pencil.png'),
  trash: require('../../assets/diary/ic_trash.png'),
  mic: require('../../assets/diary/ic_mic.png'),
  image: require('../../assets/diary/ic_image.png'),
  bulb: require('../../assets/diary/ic_bulb.png'),
  headphone: require('../../assets/diary/ic_headphone.png'),
} as const;
export type IconName = keyof typeof ICONS;

const TAPES = [
  require('../../assets/diary/tape_heart.png'),
  require('../../assets/diary/tape_check.png'),
  require('../../assets/diary/tape_dots.png'),
  require('../../assets/diary/tape_stripe.png'),
];
const GRAIN = require('../../assets/diary/grain.png');
const LABEL_RED = require('../../assets/diary/label_red.png');
export const HIGHLIGHT = require('../../assets/diary/hl.png');
export const PEN_CIRCLE = require('../../assets/diary/pen_circle.png');

/**
 * 그림을 부모 크기에 맞춰 깔기.
 * 안드로이드의 Image 는 require() 그림의 원래 크기를 기본 크기로 쓰므로,
 * absoluteFill 만 주면 그림 원래 크기(수백 dp)로 커진다 → 감싸는 View 에 위치를 주고 그림은 100% 로.
 */
export function FillImage({ source, style, tint, opacity }: { source: ImageSourcePropType; style?: StyleProp<ViewStyle>; tint?: string; opacity?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Image source={source} resizeMode="stretch" style={{ width: '100%', height: '100%', tintColor: tint, opacity }} />
    </View>
  );
}

/** 손으로 그린 아이콘 (흰색 그림을 원하는 색으로 칠해서 보여 준다) */
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const t = useT();
  return <Image source={ICONS[name]} style={{ width: size, height: size, tintColor: color ?? t.tx }} resizeMode="contain" />;
}

/** 마스킹테이프 조각. 부모 기준 절대 위치로 붙인다. */
export function Tape({ kind = 0, style }: { kind?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: 84, height: 20, zIndex: 2 }, style]}>
      <Image source={TAPES[((kind % 4) + 4) % 4]} style={{ width: '100%', height: '100%' }} resizeMode="stretch" />
    </View>
  );
}

/** 종이 결 (메모지 위에 살짝 덮는 질감) */
function Grain({ radius = 0 }: { radius?: number }) {
  return (
    <ImageBackground
      pointerEvents="none"
      source={GRAIN}
      resizeMode="repeat"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
      imageStyle={{ width: '100%', height: '100%' }}
    />
  );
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
  /** 손글씨(개구 굵게) */
  hand?: boolean;
  /** 펜 글씨(나눔손글씨 펜) — 제목용 */
  pen?: boolean;
};
export function T({ children, style, size = 15, w = '400', c = 'tx', mono, center, lines, selectable, hand, pen }: TxtProps) {
  const t = useT();
  // 손글씨 글꼴은 같은 크기에서 작아 보여서 조금 키운다
  const fs = pen ? size * 1.45 : hand ? size * 1.15 : size;
  return (
    <Text
      numberOfLines={lines}
      selectable={selectable}
      style={[
        { fontSize: fs, fontWeight: pen || hand ? '400' : w, color: t[c], lineHeight: Math.round(fs * (pen ? 1.15 : 1.45)) },
        hand && { fontFamily: HAND },
        pen && { fontFamily: PEN },
        mono && { fontFamily: MONO },
        center && { textAlign: 'center' },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** 형광펜 밑줄 친 제목 */
export function Highlight({ children, size = 30, style }: { children: ReactNode; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ alignSelf: 'flex-start' }, style]}>
      <FillImage source={HIGHLIGHT} opacity={0.9} style={{ left: -4, right: -4, top: size * 0.85, bottom: size * 0.1 }} />
      <T pen size={size} c="tx" style={{ paddingHorizontal: 2 }}>
        {children}
      </T>
    </View>
  );
}

/** 라벨 테이프 (날짜·작은 제목) */
export function LabelTape({ text, kind = 'dark', style }: { text: string; kind?: 'dark' | 'accent'; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const src = kind === 'dark' ? t.label2 : t.label;
  const fg = kind === 'dark' ? t.label2Tx : t.labelTx;
  return (
    <View style={[{ alignSelf: 'flex-start', paddingLeft: 14, paddingRight: 20, paddingVertical: 4 }, style]}>
      <FillImage source={src} />
      <Text style={{ color: fg, fontFamily: HAND, fontSize: 16, letterSpacing: 0.5 }}>{text}</Text>
    </View>
  );
}

// ───────── 버튼 (라벨 테이프 모양) ─────────
export function Btn(p: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  icon?: IconName;
}) {
  const t = useT();
  const kind = p.kind ?? 'primary';
  const src = kind === 'primary' ? t.label : kind === 'danger' ? LABEL_RED : t.label2;
  const fg = kind === 'primary' ? t.labelTx : kind === 'danger' ? '#FFFFFF' : t.label2Tx;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!p.disabled }}
      onPress={p.onPress}
      disabled={p.disabled}
      style={({ pressed }) => [
        {
          minHeight: p.small ? 44 : 52,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 6,
          paddingLeft: 16,
          paddingRight: 24,
          opacity: p.disabled ? 0.4 : 1,
          transform: [{ translateY: pressed ? 1.5 : 0 }, { rotate: kind === 'primary' ? '-0.6deg' : '0.5deg' }],
        },
        p.style,
      ]}
    >
      <FillImage source={src} />
      {p.icon ? <Icon name={p.icon} size={p.small ? 18 : 21} color={fg} /> : null}
      <Text style={{ color: fg, fontFamily: HAND, fontSize: p.small ? 17 : 20 }} numberOfLines={1}>
        {p.label}
      </Text>
    </Pressable>
  );
}

export function LinkBtn({ label, onPress, c = 'ac' }: { label: string; onPress: () => void; c?: 'ac' | 'tx3' | 'bd' | 'tx2' }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <T size={13} hand c={c}>
        {label}
      </T>
    </Pressable>
  );
}

// ───────── 물결 메모지 ─────────
/** 가장자리가 물결 모양인 메모지. color 를 안 주면 테마 메모지 색을 돌아가며 쓴다. */
export function Memo({
  children,
  style,
  color,
  i = 0,
  tape,
  tilt = 0,
  onPress,
  onLongPress,
  pad = 14,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  color?: string;
  i?: number;
  /** 마테 붙일 자리 */
  tape?: 'left' | 'right' | 'center';
  tilt?: number;
  onPress?: () => void;
  onLongPress?: () => void;
  pad?: number;
}) {
  const t = useT();
  const bg = color ?? t.memo[((i % 4) + 4) % 4];
  const [size, setSize] = useState({ w: 0, h: 0 });
  const R = 7;
  const step = R * 2;
  const nx = Math.max(0, Math.floor(size.w / step));
  const ny = Math.max(0, Math.floor(size.h / step));
  const ox = (size.w - nx * step) / 2 + R;
  const oy = (size.h - ny * step) / 2 + R;
  const dots: ReactNode[] = [];
  if (size.w) {
    for (let k = 0; k < nx; k++) {
      dots.push(<View key={`t${k}`} style={[s.sc, { left: ox + k * step - R, top: -R + 1, backgroundColor: bg }]} />);
      dots.push(<View key={`b${k}`} style={[s.sc, { left: ox + k * step - R, bottom: -R + 1, backgroundColor: bg }]} />);
    }
    for (let k = 0; k < ny; k++) {
      dots.push(<View key={`l${k}`} style={[s.sc, { top: oy + k * step - R, left: -R + 1, backgroundColor: bg }]} />);
      dots.push(<View key={`r${k}`} style={[s.sc, { top: oy + k * step - R, right: -R + 1, backgroundColor: bg }]} />);
    }
  }
  const tapeStyle =
    tape === 'left'
      ? { left: -10, top: -16, transform: [{ rotate: '-14deg' }] }
      : tape === 'right'
        ? { right: -6, top: -14, transform: [{ rotate: '10deg' }] }
        : tape === 'center'
          ? { alignSelf: 'center' as const, left: '50%' as const, marginLeft: -42, top: -14, transform: [{ rotate: '-3deg' }] }
          : null;
  const body = (
    <View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) setSize({ w: width, h: height });
      }}
      style={{ backgroundColor: bg, padding: pad, paddingTop: pad + (tape ? 4 : 0) }}
    >
      {dots}
      <Grain />
      {!t.dark ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 5, right: 5, top: 5, bottom: 5, borderWidth: 1.2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.85)', borderRadius: 2 }}
        />
      ) : null}
      {children}
    </View>
  );
  const wrap: StyleProp<ViewStyle> = [{ margin: R - 1, transform: [{ rotate: `${tilt}deg` }] }, style];
  const inner = (
    <>
      {body}
      {tape ? <Tape kind={i + 1} style={tapeStyle} /> : null}
    </>
  );
  if (!onPress && !onLongPress) return <View style={wrap}>{inner}</View>;
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole="button" style={({ pressed }) => [wrap, pressed && { opacity: 0.8 }]}>
      {inner}
    </Pressable>
  );
}

// ───────── 카드 (흰 종이 쪽지) ─────────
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
  const base = [
    { borderWidth: 1, borderRadius: 3, padding: 12, shadowColor: '#5A3A44', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }, elevation: 1.5 },
    toneStyle,
    style,
  ];
  if (!onPress && !onLongPress)
    return (
      <View style={base}>
        <Grain radius={3} />
        {children}
      </View>
    );
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      style={({ pressed }) => [...base, pressed && { opacity: 0.75 }]}
    >
      <Grain radius={3} />
      {children}
    </Pressable>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

/** 손으로 그린 네모 체크칸 */
export function CheckBox({ on, size = 22 }: { on: boolean; size?: number }) {
  const t = useT();
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          left: 1,
          top: 2,
          width: size - 3,
          height: size - 4,
          borderWidth: 2,
          borderColor: t.tx,
          borderRadius: 3,
          transform: [{ rotate: '-3deg' }],
        }}
      />
      {on ? (
        <View style={{ position: 'absolute', left: 2, top: -4 }}>
          <Icon name="check" size={size + 2} color={t.ac} />
        </View>
      ) : null}
    </View>
  );
}

// ───────── 헤더 ─────────
export function Header({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <Row style={{ marginBottom: 12 }} gap={6}>
      <Pressable onPress={onBack} accessibilityLabel="뒤로" style={s.back} hitSlop={6}>
        <Icon name="back" size={24} />
      </Pressable>
      <T pen size={22} center style={{ flex: 1 }} lines={1}>
        {title}
      </T>
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </Row>
  );
}

const ICON_FOR: Record<string, IconName> = { '✕': 'close', '⚙': 'gear', '＋': 'plus', '+': 'plus', '‹': 'back', '✎': 'pencil', '🗑': 'trash' };

/** 동그란 스티커 단추. label 이 ✕ ⚙ + 같은 기호면 손그림 아이콘으로 바꿔 보여 준다. */
export function IconBtn({ label, onPress, a11y, icon }: { label?: string; onPress: () => void; a11y: string; icon?: IconName }) {
  const t = useT();
  const name = icon ?? (label ? ICON_FOR[label] : undefined);
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={a11y}
      style={({ pressed }) => [s.round, { backgroundColor: t.sf, borderColor: t.dark ? t.ln2 : '#FFFFFF', opacity: pressed ? 0.7 : 1 }]}
      hitSlop={6}
    >
      {name ? <Icon name={name} size={20} /> : <Text style={{ color: t.tx, fontSize: 17 }}>{label}</Text>}
    </Pressable>
  );
}

// ───────── 화면 틀: 모눈 속지 + 스크롤 영역 + 아래 고정 버튼 ─────────
/**
 * 안드로이드는 화면이 끝까지(edge-to-edge) 그려져서 키보드가 올라와도 화면이 줄지 않는다.
 * 그래서 키보드 높이만큼 아래를 비우고, 누른 입력칸이 키보드 위로 오게 스크롤한다. (다이어리 시험 일정 칸, 12-26)
 */
function useKeyboard(): number | null {
  // 키보드 윗변의 화면 위치 (없으면 null)
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => setTop(e.endCoordinates?.screenY ?? null));
    const b = Keyboard.addListener('keyboardDidHide', () => setTop(null));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return top;
}

export function Screen({ children, dock, scroll = true }: { children: ReactNode; dock?: ReactNode; scroll?: boolean }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const kbTop = useKeyboard();
  const [pad, setPad] = useState(0); // 화면이 키보드만큼 줄지 않았을 때 아래에 비울 높이
  const ref = useRef<any>(null);
  const y = useRef(0);
  const box = useRef<any>(null);
  const root = useRef<any>(null);
  const kb = kbTop != null;

  useEffect(() => {
    if (kbTop == null) return setPad(0);
    // 화면 아래 끝이 키보드에 덮이는 만큼만 비운다 (안드로이드가 이미 줄여 줬으면 0)
    root.current?.measureInWindow((_x: number, top: number, _w: number, height: number) => {
      setPad(Math.max(0, Math.round(top + height - kbTop)));
    });
  }, [kbTop]);

  useEffect(() => {
    if (!kb || !scroll) return;
    const id = setTimeout(() => {
      const input: any = (TextInput as any).State?.currentlyFocusedInput?.();
      if (!input?.measureInWindow || !box.current) return;
      box.current.measureInWindow((_x: number, top: number, _w: number, height: number) => {
        input.measureInWindow((_ix: number, iy: number, _iw: number, ih: number) => {
          const visibleBottom = top + height - 12; // 스크롤 영역의 아래 끝 (키보드 바로 위)
          const over = iy + ih - visibleBottom;
          if (over > 0) ref.current?.scrollTo({ y: y.current + over + 8, animated: true });
        });
      });
    }, 80);
    return () => clearTimeout(id);
  }, [kb, pad, scroll]);

  return (
    <View ref={root} collapsable={false} style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <ImageBackground source={t.grid} resizeMode="repeat" style={StyleSheet.absoluteFill} imageStyle={{ width: '100%', height: '100%' }} />
      {scroll ? (
        <View ref={box} style={{ flex: 1 }} collapsable={false}>
          <ScrollView
            ref={ref}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 16, paddingTop: 12, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            onScroll={(e) => (y.current = e.nativeEvent.contentOffset.y)}
            scrollEventThrottle={32}
          >
            {children}
          </ScrollView>
        </View>
      ) : (
        <View style={{ flex: 1, padding: 16, paddingTop: 12 }}>{children}</View>
      )}
      {kb ? (
        <View style={{ height: pad }} />
      ) : dock ? (
        <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 + insets.bottom, gap: 6 }}>{dock}</View>
      ) : (
        <View style={{ height: insets.bottom }} />
      )}
    </View>
  );
}

// ───────── 태그 (작은 스티커 라벨) ─────────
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
    <View style={{ borderWidth: 1.5, borderColor: c.b, backgroundColor: c.bg, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 0, transform: [{ rotate: '-2deg' }] }}>
      <Text style={{ color: c.fg, fontSize: 14, fontFamily: HAND }}>{label}</Text>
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
      style={{ width: 48, height: 28, borderRadius: 99, borderWidth: 2, borderColor: on ? t.ac : t.ln2, backgroundColor: on ? t.acS : t.sf, justifyContent: 'center' }}
    >
      <View style={{ marginLeft: on ? 21 : 3 }}>
        <Icon name="heartFill" size={20} color={on ? t.ac : t.ln2} />
      </View>
    </Pressable>
  );
}

// ───────── 여러 개 중 하나 ─────────
export function Seg<K extends string | number>({ items, value, onChange }: { items: [K, string][]; value: K; onChange: (k: K) => void }) {
  const t = useT();
  return (
    <Row gap={6}>
      {items.map(([k, label]) => {
        const on = k === value;
        return (
          <Pressable
            key={String(k)}
            onPress={() => onChange(k)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={{
              flex: 1,
              borderRadius: 99,
              paddingVertical: 6,
              alignItems: 'center',
              borderWidth: 1.5,
              borderColor: on ? t.ac : t.ln2,
              backgroundColor: on ? t.acS : t.sf,
            }}
          >
            <Text style={{ fontSize: 16, fontFamily: HAND, color: on ? t.ac : t.tx2 }}>{label}</Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

// ───────── 진행 표시 (점선 위에 형광펜) ─────────
export function Bar({ pct, style, height = 10 }: { pct: number; style?: StyleProp<ViewStyle>; height?: number }) {
  const t = useT();
  const p = Math.max(0, Math.min(100, pct));
  return (
    <View style={[{ height: Math.max(height, 10), justifyContent: 'center', flex: 1 }, style]}>
      <View style={{ height: 0, borderTopWidth: 2.5, borderStyle: 'dashed', borderColor: t.ln2 }} />
      <View style={{ position: 'absolute', left: 0, width: `${p}%`, height: Math.max(height - 2, 7), borderRadius: 99, backgroundColor: t.acL }} />
      {p > 0 ? (
        <View style={{ position: 'absolute', left: `${p}%`, marginLeft: -9 }}>
          <Icon name="star" size={18} color={t.dark ? '#FFD562' : '#E9A21B'} />
        </View>
      ) : null}
    </View>
  );
}

/** 큰 동그라미 안에 점수 (펜으로 동그라미 친 느낌) */
export function ScoreCircle({ pct, size = 96, label }: { pct: number; size?: number; label?: string }) {
  const t = useT();
  const color = pct >= 80 ? t.gd : pct >= 50 ? t.ac : t.bd;
  return (
    <View style={{ width: size * 1.25, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <FillImage source={PEN_CIRCLE} tint={color} />
      <Text style={{ fontFamily: PEN, fontSize: size / 2.4, color: t.tx, lineHeight: size / 2.1 }}>{pct}점</Text>
      {label ? <Text style={{ fontSize: 12, fontFamily: HAND, color: t.tx2 }}>{label}</Text> : null}
    </View>
  );
}

// ───────── 입력칸 (줄 노트) ─────────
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
          backgroundColor: t.sf,
          borderWidth: 1,
          borderColor: t.ln,
          borderBottomWidth: 2,
          borderBottomColor: t.ln2,
          borderRadius: 3,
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
    <Row style={{ justifyContent: 'space-between', marginTop: 22, marginBottom: 6 }}>
      <T pen size={19}>
        {title}
      </T>
      {right ? (
        <T size={13} c="tx3" hand>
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
        <View style={{ backgroundColor: '#3C3A46', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 4, maxWidth: '90%', transform: [{ rotate: '-1deg' }] }}>
          <Text style={{ color: '#FFFFFF', fontSize: 16, fontFamily: HAND }}>{msg}</Text>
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
            borderTopLeftRadius: 6,
            borderTopRightRadius: 6,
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
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5A3A44',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sc: { position: 'absolute', width: 14, height: 14, borderRadius: 7 },
});
