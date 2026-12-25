/**
 * 십이간지 스티커: 기본 12종 무료, 레어 30크레딧, 전설 50크레딧(2027년 1월부터 매달 하나씩 열림)
 */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNav } from '../core/nav';
import { useStore, todayKey } from '../core/store';
import { StickerView } from '../core/sticker';
import { MONO } from '../core/theme';
import { Btn, Card, Header, Row, Screen, Sheet, T, useT, useToast } from '../core/ui';
import { ZODIAC, stickerById, type Sticker } from '../data/samples';
import { credit } from '../logic/rewards';

export default function Shop() {
  const t = useT();
  const nav = useNav();
  const toast = useToast();
  const { S, update } = useStore();
  const [buying, setBuying] = useState<Sticker | null>(null);
  const today = todayKey();

  function tap(s: Sticker) {
    if (S.own.includes(s.id)) return toast('이미 가지고 있어요');
    if (s.rel && s.rel > today) return toast(`${s.rel.slice(0, 4)}년 ${Number(s.rel.slice(5, 7))}월에 열려요`);
    if (S.credits < s.p) return toast(`${s.p}크레딧이 필요해요 (보유 ${S.credits})`);
    setBuying(s);
  }

  function confirm() {
    const s = buying;
    if (!s) return;
    update((d) => {
      if (d.own.includes(s.id) || d.credits < s.p) return;
      credit(d, -s.p, `${s.n} 스티커`);
      d.own.push(s.id);
    });
    setBuying(null);
    toast(`${s.n} 스티커를 얻었어요`);
  }

  return (
    <Screen>
      <Header
        title="십이간지 스티커"
        onBack={() => nav.back()}
        right={
          <Text style={{ fontFamily: MONO, fontWeight: '700', color: t.ac }}>크레딧 {S.credits}</Text>
        }
      />
      <T size={12} c="tx2">
        기본 12종은 처음부터 드려요. 레어는 30크레딧, 전설은 매달 하나씩 순서대로 열려요(50). 다이어리 꾸미기에 써요.
      </T>
      <View style={{ gap: 8, marginTop: 12 }}>
        {ZODIAC.map((z, i) => (
          <Card key={z[0]}>
            <Row gap={6}>
              <T size={13} w="700" style={{ width: 70 }}>
                {z[0]} · {z[1]}
              </T>
              {(['b', 'r', 'l'] as const).map((k) => {
                const s = stickerById(`${i}${k}`)!;
                const own = S.own.includes(s.id);
                const open = !s.rel || s.rel <= today;
                return (
                  <Pressable key={k} onPress={() => tap(s)} style={{ flex: 1, alignItems: 'center', gap: 4 }} accessibilityLabel={`${s.n} ${k === 'b' ? '기본' : k === 'r' ? '레어' : '전설'}`}>
                    <StickerView id={s.id} size={44} locked={!own} />
                    <Text style={{ fontFamily: MONO, fontSize: 10, fontWeight: '700', color: own ? t.gd : open ? t.tx2 : t.tx3 }}>
                      {own ? '보유' : open ? s.p : `${s.rel!.slice(2, 4)}.${Number(s.rel!.slice(5, 7))} 출시`}
                    </Text>
                  </Pressable>
                );
              })}
            </Row>
          </Card>
        ))}
      </View>

      <Sheet visible={!!buying} onClose={() => setBuying(null)}>
        {buying ? (
          <>
            <Row gap={12}>
              <StickerView id={buying.id} size={56} />
              <View>
                <T w="700">
                  {buying.n} {buying.r === 'legend' ? '전설' : '레어'} 스티커
                </T>
                <T size={12} c="tx2">
                  {buying.p}크레딧으로 살까요? (보유 {S.credits})
                </T>
              </View>
            </Row>
            <Row>
              <Btn label="취소" kind="secondary" style={{ flex: 1 }} onPress={() => setBuying(null)} />
              <Btn label="구매" style={{ flex: 1 }} onPress={confirm} />
            </Row>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
