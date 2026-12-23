/**
 * 외울래 AI 서버 (초안, 아직 배포 안 함)
 *
 * 앱에 Gemini API 키를 넣지 않기 위해, 앱 → 이 서버 → Gemini 순서로 부른다.
 * Cloudflare Workers 형식. 대시보드에서 새 Worker 를 만들고 이 파일 내용을 붙여 넣으면 된다.
 *   - 비밀 값: GEMINI_API_KEY (Google AI Studio 에서 발급)
 *   - 선택 값: GEMINI_MODEL (기본 gemini-2.5-flash, 쓸 수 있는 최신 모델로 바꿔도 됨)
 * 배포 후 주소를 앱 빌드 환경변수 EXPO_PUBLIC_API_URL 에 넣으면 AI 기능이 켜진다.
 *
 * 사진은 Gemini 에 보내는 데만 쓰고 어디에도 저장하지 않는다.
 * 아직 없는 것(출시 전 필요): 기기별 크레딧 확인·차감(지금은 앱 안에서만 셈), 호출 횟수 제한.
 */

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };
const MAX_IMAGES = 5;
const MAX_IMAGE_B64 = 7_000_000; // 약 5MB

const Q_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      no: { type: 'INTEGER' },
      passage: { type: 'STRING' },
      stem: { type: 'STRING' },
      prompt: { type: 'STRING' },
      choices: { type: 'ARRAY', items: { type: 'STRING' } },
      answer: { type: 'STRING', description: '객관식이면 정답 보기의 0부터 센 번호, 주관식이면 정답 문장. 모르면 빈 문자열' },
      expl: { type: 'STRING' },
      needsFigure: { type: 'BOOLEAN' },
    },
    required: ['prompt'],
  },
};
const W_SCHEMA = {
  type: 'ARRAY',
  items: { type: 'OBJECT', properties: { term: { type: 'STRING' }, mean: { type: 'STRING' } }, required: ['term', 'mean'] },
};

function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

async function gemini(env, parts, schema) {
  const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.4 },
    }),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  return JSON.parse(text);
}

/** 객관식 정답을 숫자로 바꾼다 (Gemini 스키마는 문자열로 받음) */
function fixAnswers(qs) {
  return (Array.isArray(qs) ? qs : []).map((q) => {
    if (Array.isArray(q.choices) && q.choices.length >= 2) {
      const n = Number(q.answer);
      return { ...q, answer: Number.isInteger(n) && n >= 0 && n < q.choices.length ? n : null };
    }
    return q;
  });
}

async function generate(env, body) {
  const topic = String(body.topic ?? '').slice(0, 200).trim();
  const count = [3, 5, 10].includes(body.count) ? body.count : 5;
  if (!topic) return reply(400, { error: 'topic' });
  const prompt =
    `한국 중·고등학생용 학습 문제를 ${count}개 만들어 줘. 주제: "${topic}".\n` +
    '- 대부분 4~5지선다 객관식, 필요하면 짧은 주관식 1~2개.\n' +
    '- 교과 과정 수준에 맞게, 정답이 하나로 분명하게.\n' +
    '- 각 문항에 한두 문장 해설(expl).\n' +
    '- 수식·행렬은 stem 에 한 줄로 적기.';
  const qs = await gemini(env, [{ text: prompt }], Q_SCHEMA);
  return reply(200, { questions: fixAnswers(qs).slice(0, count) });
}

async function extract(env, body) {
  const mode = body.mode === 'word' ? 'word' : 'quiz';
  const images = Array.isArray(body.images) ? body.images.slice(0, MAX_IMAGES) : [];
  if (!images.length || images.some((b) => typeof b !== 'string' || b.length > MAX_IMAGE_B64)) return reply(400, { error: 'images' });
  const prompt =
    mode === 'word'
      ? '사진은 영어 단어장 페이지야. 인쇄된 "영어 단어 - 한국어 뜻" 쌍을 순서대로 모두 뽑아 줘. 손글씨 낙서·체크는 무시해.'
      : '사진은 시험지야. 인쇄된 문항만 순서대로 뽑아 줘. 학생이 쓴 손글씨 풀이, 동그라미, 체크, 채점 표시는 모두 무시해. ' +
        '문항 번호(no), 지문(passage), 빈칸이 있는 문장(stem, 빈칸은 ____), 질문(prompt), 보기(choices, 번호 기호 빼고)를 나눠 담아. ' +
        '정답표가 인쇄돼 있을 때만 answer 를 채우고, 학생이 표시한 답은 정답으로 쓰지 마. 그림·그래프가 필요한 문항은 needsFigure=true.';
  const parts = [{ text: prompt }, ...images.map((data) => ({ inlineData: { mimeType: 'image/jpeg', data } }))];
  const out = await gemini(env, parts, mode === 'word' ? W_SCHEMA : Q_SCHEMA);
  return reply(200, mode === 'word' ? { words: out } : { questions: fixAnswers(out) });
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return reply(405, { error: 'method' });
    if (!env.GEMINI_API_KEY) return reply(500, { error: 'not_configured' });
    let body;
    try {
      body = await request.json();
    } catch {
      return reply(400, { error: 'json' });
    }
    const path = new URL(request.url).pathname;
    try {
      if (path === '/v1/generate') return await generate(env, body);
      if (path === '/v1/extract') return await extract(env, body);
      return reply(404, { error: 'path' });
    } catch {
      // 오류 내용(키·사진 등)은 응답에 넣지 않는다
      return reply(502, { error: 'ai_failed' });
    }
  },
};
