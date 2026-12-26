/**
 * 낭독 소리. 기기에 들어 있는 음성(TTS)으로 읽는다 (expo-speech, 테스트 앱 8부터).
 * 예전 앱(테스트 앱 7 이하)에는 이 기능이 없어서, 없으면 글자 학습만 되고 소리는 안 난다.
 * 목소리: 따뜻하고 차분한 여성 음성을 먼저 고르고, 천천히 읽는다. 실존 인물 목소리를 흉내 내지 않는다.
 */
import { requireOptionalNativeModule } from 'expo-modules-core';

type SpeechMod = typeof import('expo-speech');
const native = requireOptionalNativeModule('ExpoSpeech');
// 네이티브가 없을 때 expo-speech 를 불러오면 앱이 멈추므로, 있을 때만 불러온다
const Speech: SpeechMod | null = native ? (require('expo-speech') as SpeechMod) : null;

export const canSpeak = Speech != null;

// 안드로이드 구글 음성 가운데 여성 목소리로 알려진 것들 (없으면 그 언어의 기본 목소리)
const PREFER: Record<'en' | 'ko', string[]> = {
  en: ['en-us-x-tpf', 'en-us-x-sfg', 'en-us-x-iob', 'en-gb-x-gba', 'en-gb-x-rjs', 'en-us-x-tpc'],
  ko: ['ko-kr-x-ism', 'ko-kr-x-kob', 'ko-kr-x-koc'],
};
const chosen: Partial<Record<'en' | 'ko', string>> = {};
let voicesLoaded = false;

async function pickVoices() {
  if (!Speech || voicesLoaded) return;
  voicesLoaded = true;
  try {
    const vs = await Speech.getAvailableVoicesAsync();
    for (const lang of ['en', 'ko'] as const) {
      const ofLang = vs.filter((v) => v.language.toLowerCase().startsWith(lang));
      const hit = PREFER[lang].map((p) => ofLang.find((v) => v.identifier.toLowerCase().startsWith(p))).find(Boolean);
      if (hit) chosen[lang] = hit.identifier;
    }
  } catch {
    // 목소리 목록을 못 받으면 기본 목소리로
  }
}

/** 한 문장을 읽고, 다 읽으면(또는 멈추면) 끝난다. stopped=true 면 중간에 멈춘 것 */
export async function speak(text: string, lang: 'en' | 'ko', rate = 0.9): Promise<{ stopped: boolean }> {
  if (!Speech) throw new Error('이 앱에는 낭독 기능이 없어요. 테스트 앱 8을 설치해 주세요');
  await pickVoices();
  return new Promise((resolve, reject) => {
    Speech.speak(text, {
      language: lang === 'en' ? 'en-US' : 'ko-KR',
      voice: chosen[lang],
      rate: rate * 0.92, // 차분하게 조금 천천히
      pitch: 1.0,
      onDone: () => resolve({ stopped: false }),
      onStopped: () => resolve({ stopped: true }),
      onError: (e) => reject(new Error(String((e as { message?: string })?.message ?? e))),
    });
  });
}

export function stopSpeaking() {
  try {
    void Speech?.stop();
  } catch {
    // 이미 멈춤
  }
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
