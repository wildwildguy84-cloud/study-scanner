import { useState } from 'react';
import { Alert, Pressable, Share, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import { aiReady } from '../ai/client';
import { useNav } from '../core/nav';
import { freshState, useStore } from '../core/store';
import { THEME_LIST } from '../core/theme';
import { Btn, Card, Header, Row, Screen, SectionTitle, T, useT } from '../core/ui';

const POLICIES: [string, string][] = [
  [
    '개인정보 처리방침',
    '이름·나이·학교를 받지 않아요. 원본 사진은 추출 후 바로 지워요. 학습 기록은 이 기기에만 저장돼요. AI 기능을 쓸 때만 사진이나 주제가 Google Gemini로 잠깐 전송되고 저장되지 않아요(AI 서버 연결 후).',
  ],
  ['이용약관', '추출한 교재 문제는 본인 학습용으로만 쓰고 배포하지 않아요.'],
  [
    '크레딧 정책',
    '첫 실행 +10, 퀴즈 완료 +1(하루 10회), 연속 3·7·30일 +2·+3·+10. AI 생성 1, AI 정밀 추출 5장당 1, 실패하면 자동 환불. 광고 보상과 PRO 구독은 준비 중이에요.',
  ],
  ['저작권 정책', '문제는 내 기기에만 보관하고 공유하지 않아요.'],
];

export default function Settings() {
  const t = useT();
  const nav = useNav();
  const { S, update, replace } = useStore();
  const [open, setOpen] = useState<string | null>(null);

  function backup() {
    Share.share({ title: '외울래 백업', message: JSON.stringify(S) });
  }

  function resetAll() {
    Alert.alert('모든 기록을 지울까요?', '학습 세트, 단어장, 오답노트, 다이어리, 크레딧, 스티커가 모두 처음 상태로 돌아가요. 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      { text: '모두 지우기', style: 'destructive', onPress: () => replace({ ...freshState(), t: S.t }) },
    ]);
  }

  return (
    <Screen>
      <Header title="설정" onBack={() => nav.back()} />
      <SectionTitle title="테마" />
      {THEME_LIST.map((th) => {
        const on = S.t === th.id;
        return (
          <Pressable
            key={th.id}
            onPress={() => update((d) => void (d.t = th.id))}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              borderWidth: 1,
              borderColor: on ? t.ac : t.ln,
              backgroundColor: on ? t.acS : t.sf,
              borderRadius: 10,
              padding: 10,
              marginBottom: 6,
            }}
          >
            <View style={{ flexDirection: 'row', width: 42, height: 32, borderRadius: 6, overflow: 'hidden', borderWidth: 1, borderColor: t.ln2 }}>
              {th.swatch.map((c) => (
                <View key={c} style={{ flex: 1, backgroundColor: c }} />
              ))}
            </View>
            <View style={{ flex: 1 }}>
              <T size={13.5} w="700">
                {th.name}
              </T>
              <T size={11} c="tx2">
                {th.desc}
              </T>
            </View>
            <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: on ? t.ac : t.ln2, backgroundColor: on ? t.ac : 'transparent' }} />
          </Pressable>
        );
      })}

      <SectionTitle title="구독 · 크레딧" />
      <Card style={{ gap: 5 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T size={12} c="tx2">
            PRO
          </T>
          <T size={12} w="700">
            {S.pro ? '구독 중' : '준비 중'}
          </T>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <T size={12} c="tx2">
            보유 크레딧
          </T>
          <T size={12} w="700" mono>
            {S.credits}
          </T>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <T size={12} c="tx2">
            AI 기능
          </T>
          <T size={12} w="700">
            {aiReady ? '연결됨' : '준비 중 (서버 연결 전)'}
          </T>
        </Row>
        {S.log.slice(0, 5).map((l, i) => (
          <T key={i} size={11} c="tx3">
            {l.r} {l.a > 0 ? `+${l.a}` : l.a}
          </T>
        ))}
      </Card>

      <SectionTitle title="내 데이터" />
      <Card style={{ gap: 10 }}>
        <T size={12} c="tx2">
          로그인 없이 이 기기에만 저장돼요. 앱을 지우면 기록도 같이 지워지니, 지우기 전에 백업을 만들어 두세요.
        </T>
        <Row>
          <Btn label="백업 내보내기" kind="secondary" small style={{ flex: 1 }} onPress={backup} />
          <Btn label="모두 지우기" kind="danger" small style={{ flex: 1 }} onPress={resetAll} />
        </Row>
      </Card>

      <SectionTitle title="도움말" />
      <Card onPress={() => nav.go({ name: 'ocrtest' })} style={{ marginBottom: 6 }}>
        <T size={13.5} w="700">
          인식 테스트
        </T>
        <T size={11} c="tx2">
          시험지를 찍어 글자 인식과 문항 나누기 결과를 그대로 보고 공유해요
        </T>
      </Card>

      <SectionTitle title="약관 및 정책" />
      {POLICIES.map(([title, body]) => (
        <Card key={title} onPress={() => setOpen(open === title ? null : title)} style={{ marginBottom: 6 }}>
          <T size={13.5} w="700">
            {open === title ? '▾ ' : '▸ '}
            {title}
          </T>
          {open === title ? (
            <T size={12.5} c="tx2" style={{ marginTop: 8 }}>
              {body}
            </T>
          ) : null}
        </Card>
      ))}
      <Text style={{ fontSize: 10.5, color: t.tx3, textAlign: 'center', marginTop: 14 }}>
        외울래 v0.2.0 · 업데이트 {Updates.updateId ? Updates.updateId.slice(0, 8) : '내장 버전'}
      </Text>
    </Screen>
  );
}
