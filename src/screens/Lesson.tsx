/**
 * 문제 아래 전구 "hint" 와 심화 학습 창.
 * 심화 학습은 퀴즈 위에 덮는 창(Modal)으로 띄워서, 닫으면 풀던 문제 그대로 돌아온다.
 */
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { MathText } from '../core/math';
import { Btn, Card, Header, Highlight, Icon, Memo, Row, Screen, T, useT } from '../core/ui';
import type { Lesson } from '../data/concepts';

function Lines({ lines, size = 15 }: { lines: string[]; size?: number }) {
  return (
    <View style={{ gap: 6 }}>
      {lines.map((l, i) => (
        <MathText key={i} text={l} size={size} style={{ lineHeight: size * 1.55 }} />
      ))}
    </View>
  );
}

export function HintBox({ lesson }: { lesson: Lesson }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [deep, setDeep] = useState(false);
  return (
    <View style={{ marginBottom: 12 }}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? '힌트 접기' : '힌트 보기'}
        hitSlop={8}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 6, paddingRight: 10, opacity: pressed ? 0.6 : 1 })}
      >
        <Icon name="bulb" size={26} color={t.dark ? '#FFD562' : '#E9A21B'} />
        <T hand size={17} style={{ color: t.dark ? '#FFD562' : '#B97A08' }}>
          hint
        </T>
      </Pressable>
      {open ? (
        <Memo i={1} tape="left" tilt={-0.6}>
          <T pen size={17} style={{ marginBottom: 4 }}>
            {lesson.title}
          </T>
          <Lines lines={lesson.hint} />
          <Btn label="심화 학습" icon="book" kind="secondary" small style={{ marginTop: 10, alignSelf: 'flex-start' }} onPress={() => setDeep(true)} />
        </Memo>
      ) : null}
      <Modal visible={deep} animationType="slide" onRequestClose={() => setDeep(false)}>
        <LessonView lesson={lesson} onClose={() => setDeep(false)} />
      </Modal>
    </View>
  );
}

export function LessonView({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const [shown, setShown] = useState<Record<number, boolean>>({});
  return (
    <Screen dock={<Btn label="문제로 돌아가기" onPress={onClose} />}>
      <Header title="심화 학습" onBack={onClose} />
      <Highlight size={28}>{lesson.title}</Highlight>
      {lesson.sections.map((s, i) => (
        <Memo key={i} i={i} tape={i % 2 ? 'right' : 'left'} tilt={i % 2 ? 0.7 : -0.7} style={{ marginTop: i ? 12 : 16 }}>
          <T hand size={17} style={{ marginBottom: 6 }}>
            {s.h}
          </T>
          <Lines lines={s.lines} />
        </Memo>
      ))}
      <T pen size={20} style={{ marginTop: 20, marginBottom: 6 }}>
        직접 해 보기
      </T>
      {lesson.practice.map((p, i) => (
        <Card key={i} style={{ marginBottom: 8, gap: 8 }}>
          <MathText text={`${i + 1}. ${p.q}`} size={15} />
          {shown[i] ? (
            <Row style={{ alignItems: 'flex-start' }}>
              <Icon name="check" size={20} />
              <View style={{ flex: 1 }}>
                <MathText text={p.a} size={15} />
              </View>
            </Row>
          ) : (
            <Pressable onPress={() => setShown({ ...shown, [i]: true })} accessibilityRole="button" hitSlop={6}>
              <T hand size={15} c="ac">
                답 보기
              </T>
            </Pressable>
          )}
        </Card>
      ))}
    </Screen>
  );
}
