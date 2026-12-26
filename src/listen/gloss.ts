/**
 * 듣기 학습 단어 뜻 (외울래가 직접 쓴 뜻풀이). 콘텐츠에 나오는 낱말 위주.
 * 없는 낱말은 기기 번역(테스트 앱 8의 ML Kit 번역)으로 찾는다.
 */
export const GL: Record<string, string> = {
  abhorrent: '몹시 싫은, 혐오스러운', acknowledged: '인정된 (acknowledge: 인정하다)', admirably: '훌륭하게, 감탄할 만큼', admiral: '해군 제독',
  akin: '~와 비슷한, 닮은', balanced: '균형 잡힌', bank: '둑, 강기슭', barrow: '손수레 (hand-barrow)', bearings: '위치, 방위',
  broken: '부러진, 깨진', chain: '사슬, 줄 (daisy-chain: 데이지 화환)', cheek: '뺨', chest: '상자 (sea-chest: 선원 짐 상자)', coat: '외투',
  considered: '여겨지는 (consider: ~로 여기다)', considering: '곰곰이 생각하는', conversations: '대화', conversation: '대화', cried: '외쳤다 (cry: 외치다)',
  daisy: '데이지 꽃', daughters: '딸들', dirty: '더러운', eclipses: '가리다, 압도하다', emotion: '감정', entering: '들어서는',
  false: '잘못된 (a false position: 어색한 처지)', families: '가정들, 집안들', feelings: '감정, 기분', fixed: '고정된, 확고한', fortune: '재산, 부',
  gentlemen: '신사들', grace: '은총 (the year of grace: 서기 ~년)', heavy: '묵직한, 무거운', impatiently: '참지 못하고, 조급하게', inn: '여관',
  invitation: '초대, (말을 계속하라는) 신호', island: '섬', keeping: '남기는 (keep back: 숨기다, 빼놓다)', kept: '운영했다 (keep an inn: 여관을 하다)',
  lady: '부인, 숙녀 (his lady: 그의 아내)', let: '세놓은 (is let: 세입자가 들다)', lifted: '파낸, 들어 올린', livid: '납빛의, 창백한',
  lodging: '숙소 (take up lodging: 묵기 시작하다)', lover: '연인', machine: '기계', mention: '언급하다', minds: '마음, 생각', nails: '손톱',
  neighbourhood: '동네, 이웃 (영국식 철자)', objection: '반대, 이의', observing: '관찰하는', particularly: '특히', particulars: '자세한 내용',
  peeped: '슬쩍 들여다보았다', perfect: '완벽한', picking: '따는, 줍는', pictures: '그림', pigtail: '땋은 머리', pink: '분홍색',
  placed: '두었을 (place: 두다)', pleasure: '즐거움', plodding: '터벅터벅 걷는', position: '처지, 위치', possession: '소유 (in possession of: ~을 가진)',
  precise: '정확한, 꼼꼼한', predominates: '압도하다, 우세하다', property: '재산, 소유물 (rightful property: 정당한 몫)', rabbit: '토끼',
  ragged: '거친, 너덜너덜한', reasoning: '추리, 추론', remarkable: '놀라운, 주목할 만한', replied: '대답했다', returned: '되받아 말했다',
  rightful: '정당한, 마땅한', roof: '지붕 (under our roof: 우리 집에)', sabre: '군도, 칼 (sabre cut: 칼자국)', scarred: '흉터투성이의',
  seaman: '선원, 뱃사람', seldom: '좀처럼 ~않는', sex: '성별 (the whole of her sex: 모든 여성)', shall: '~할 것이다 (I shall be late: 늦겠어)',
  shoulder: '어깨', single: '독신의, 미혼의', sister: '언니, 누나, 여동생', sleepy: '졸린', soiled: '더러워진, 때 묻은', squire: '지주, 시골 신사',
  strong: '튼튼한, 강한', stupid: '멍한, 둔한', suddenly: '갑자기', surrounding: '주변의, 이웃의', tall: '키가 큰', tarry: '타르가 묻은',
  tired: '지친, 싫증 난 (tired of: ~에 질린)', treasure: '보물', trouble: '수고, 귀찮음', truth: '진리, 사실', twice: '두 번',
  universally: '보편적으로, 누구나', views: '생각, 견해', whether: '~인지 아닌지', wife: '아내', woman: "여자 (the woman: '그 여자')",
  worth: '~할 가치가 있는', yesterday: '어제 (as if it were yesterday: 어제 일처럼)', remember: '기억하다', told: '말했다 (tell의 과거)',
  taken: '차지한, 얻은 (take의 과거분사)', dear: '여보, 사랑하는 (My dear: 호칭)', want: '원하다; 필요 (in want of: ~이 필요한)',
  close: '가까이 (close by: 바로 옆을)', itself: '그 자신 (say to itself: 혼잣말하다)', way: '방식 (out of the way: 이상한)', nor: '~도 아니다',
  however: '아무리 ~해도, 그러나', enough: '충분한', still: '아직, 여전히', beginning: '시작하는', impatient: '참을성 없는',
};

/** 낱말 뜻 (복수형·과거형·-ing 는 기본형으로도 찾아본다) */
export function gloss(word: string): { w: string; m: string } | null {
  const w = word.toLowerCase().replace(/[’']s$/, '').replace(/[^a-z-]/g, '');
  if (!w) return null;
  if (GL[w]) return { w, m: GL[w] };
  for (const [suf, add] of [['ies', 'y'], ['es', ''], ['s', ''], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e'], ['ly', '']] as const) {
    if (w.endsWith(suf)) {
      const b = w.slice(0, -suf.length) + add;
      if (GL[b]) return { w: b, m: GL[b] };
    }
  }
  return null;
}

/** 문장을 낱말과 나머지로 쪼갠다 (낱말만 누를 수 있게) */
export function tokenize(s: string): { t: string; word: boolean }[] {
  return s.split(/([A-Za-z]+(?:['’][a-z]+)?)/).filter(Boolean).map((t) => ({ t, word: /^[A-Za-z]/.test(t) }));
}
