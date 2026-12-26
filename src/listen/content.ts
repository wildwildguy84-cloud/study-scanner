/**
 * 듣기 학습 콘텐츠 (첫 버전).
 * 영어 원문: 저작권이 끝난 고전의 첫머리 (Project Gutenberg 판 기준, 앱에는 출처 이름을 상표처럼 쓰지 않는다)
 *  - Jane Austen(1817 사망), Lewis Carroll(1898), Arthur Conan Doyle(1930), R. L. Stevenson(1894)
 *    → 한국(1962년 이전 사망)·미국 모두 공유
 * 한국어 번역과 단어 뜻은 외울래가 직접 쓴 것 (기존 출판 번역본을 쓰지 않는다)
 * 웹 시안(이동 중 듣기 시안)의 내용을 옮겨 왔다.
 */
export type Episode = {
  key: string; // 'pp:0'
  title: string;
  scene: string;
  s: string[]; // 영어 문장
  ko: string[]; // 문장마다 한국어 번역 (같은 개수)
  quiz?: { q: string; o: string[]; a: number }; // 내가 찍은 책에는 없다
  hook?: string; // 다음 화 예고
};
export type Book = { id: string; title: string; ko: string; by: string; level: string; color: string; eps: Episode[] };

const PP_S = [
  'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.',
  'However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered the rightful property of some one or other of their daughters.',
  '"My dear Mr. Bennet," said his lady to him one day, "have you heard that Netherfield Park is let at last?"',
  'Mr. Bennet replied that he had not.',
  '"But it is," returned she; "for Mrs. Long has just been here, and she told me all about it."',
  'Mr. Bennet made no answer.',
  '"Do you not want to know who has taken it?" cried his wife impatiently.',
  '"You want to tell me, and I have no objection to hearing it."',
  'This was invitation enough.',
];
const PP_K = [
  '재산이 넉넉한 독신 남자라면 틀림없이 아내가 필요하리라는 것은 누구나 인정하는 진리다.',
  '그런 남자가 처음 어느 동네에 들어설 때 그의 마음이나 생각이 어떤지는 거의 알려져 있지 않더라도, 이 진리는 이웃 가정들의 머릿속에 너무도 단단히 박혀 있어서, 그는 곧 그 집 딸들 가운데 누군가의 정당한 몫으로 여겨진다.',
  '"여보, 베넷 씨." 어느 날 부인이 남편에게 말했다. "네더필드 파크에 드디어 세입자가 들었다는 얘기 들으셨어요?"',
  '베넷 씨는 못 들었다고 대답했다.',
  '"그런데 들었대요." 부인이 다시 말했다. "방금 롱 부인이 와서 다 얘기해 줬거든요."',
  '베넷 씨는 아무 대답도 하지 않았다.',
  '"누가 들어왔는지 알고 싶지 않으세요?" 부인이 참지 못하고 외쳤다.',
  '"당신이 말하고 싶어 하니, 들어 줄 생각은 있소."',
  '그 정도면 충분한 초대였다.',
];
const AL_S = [
  'Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, "and what is the use of a book," thought Alice "without pictures or conversations?"',
  'So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.',
  'There was nothing so very remarkable in that; nor did Alice think it so very much out of the way to hear the Rabbit say to itself, "Oh dear! Oh dear! I shall be late!"',
];
const AL_K = [
  '앨리스는 둑 위에서 언니 옆에 앉아 할 일도 없이 있는 게 몹시 지루해지기 시작했다. 한두 번 언니가 읽는 책을 슬쩍 들여다보았지만 그림도 대화도 없었다. "그림도 대화도 없는 책이 무슨 소용이람?" 앨리스는 생각했다.',
  '그래서 앨리스는 (더운 날씨 탓에 몹시 졸리고 멍했기에 할 수 있는 만큼) 데이지 화환을 만드는 즐거움이 일어나서 데이지를 따는 수고만큼 값어치가 있을지 곰곰이 따져 보고 있었다. 그때 갑자기 분홍 눈의 흰 토끼 한 마리가 바로 옆을 뛰어 지나갔다.',
  '그게 아주 놀라운 일은 아니었다. 토끼가 "아이고, 아이고! 늦겠어!" 하고 혼잣말하는 걸 듣고도 앨리스는 그다지 이상하다고 생각하지 않았다.',
];
const HO_S = [
  'To Sherlock Holmes she is always the woman.',
  'I have seldom heard him mention her under any other name.',
  'In his eyes she eclipses and predominates the whole of her sex.',
  'It was not that he felt any emotion akin to love for Irene Adler.',
  'All emotions, and that one particularly, were abhorrent to his cold, precise but admirably balanced mind.',
  'He was, I take it, the most perfect reasoning and observing machine that the world has seen, but as a lover he would have placed himself in a false position.',
];
const HO_K = [
  "셜록 홈스에게 그녀는 언제나 '그 여자'다.",
  '나는 그가 그녀를 다른 이름으로 부르는 것을 거의 들어 본 적이 없다.',
  '그의 눈에 그녀는 모든 여성을 압도하고 가린다.',
  '그렇다고 그가 아이린 애들러에게 사랑 비슷한 감정을 느낀 것은 아니었다.',
  '모든 감정, 특히 그런 감정은 차갑고 정확하면서도 놀랍도록 균형 잡힌 그의 정신에는 몹시 싫은 것이었다.',
  '내가 보기에 그는 세상이 본 가장 완벽한 추리와 관찰의 기계였지만, 연인이 되었다면 스스로를 어울리지 않는 자리에 두었을 것이다.',
];
const TR_S = [
  'Squire Trelawney, Dr. Livesey, and the rest of these gentlemen having asked me to write down the whole particulars about Treasure Island, from the beginning to the end, keeping nothing back but the bearings of the island, and that only because there is still treasure not yet lifted, I take up my pen in the year of grace 17__ and go back to the time when my father kept the Admiral Benbow inn and the brown old seaman with the sabre cut first took up his lodging under our roof.',
  'I remember him as if it were yesterday, as he came plodding to the inn door, his sea-chest following behind him in a hand-barrow; a tall, strong, heavy, nut-brown man, his tarry pigtail falling over the shoulder of his soiled blue coat, his hands ragged and scarred, with black, broken nails, and the sabre cut across one cheek, a dirty, livid white.',
];
const TR_K = [
  '트렐로니 지주와 리브지 박사, 그 밖의 신사분들이 보물섬에 관한 일을 처음부터 끝까지 빠짐없이 적어 달라고 했다. 아직 파내지 않은 보물이 남아 있으니 섬의 위치만은 빼고 말이다. 그래서 나는 17XX년에 펜을 들어, 아버지가 애드미럴 벤보 여관을 꾸리던 시절, 칼자국이 있는 갈색 피부의 늙은 뱃사람이 처음 우리 집에 묵게 된 때로 돌아간다.',
  '그가 어제 일처럼 기억난다. 그는 손수레에 실린 선원 상자를 뒤에 끌고 터벅터벅 여관 문으로 걸어왔다. 키 크고 튼튼하고 묵직한 밤색 피부의 사내였다. 타르 묻은 땋은 머리가 때 묻은 파란 외투 어깨 위로 늘어졌고, 손은 거칠고 흉터투성이에 손톱은 검고 부러져 있었으며, 한쪽 뺨을 가로지른 칼자국은 지저분한 납빛으로 하얬다.',
];

const ep = (key: string, title: string, scene: string, s: string[], ko: string[], from: number, to: number, quiz: Episode['quiz'], hook?: string): Episode => ({
  key,
  title,
  scene,
  s: s.slice(from, to),
  ko: ko.slice(from, to),
  quiz,
  hook,
});

export const BOOKS: Book[] = [
  {
    id: 'alice',
    title: "Alice's Adventures in Wonderland",
    ko: '이상한 나라의 앨리스',
    by: 'Lewis Carroll · 1865',
    level: '보통 · B1',
    color: '#DAE8FC',
    eps: [
      ep('alice:0', '1화 · 분홍 눈의 흰 토끼', '강둑의 오후', AL_S, AL_K, 0, 2, { q: '앨리스가 언니의 책을 시시하게 여긴 까닭은?', o: ['글씨가 너무 작아서', '그림도 대화도 없어서', '너무 두꺼워서'], a: 1 }, '다음 화 예고. 토끼는 혼잣말로 무슨 말을 할까요?'),
      ep('alice:1', '2화 · 늦겠어!', '토끼 굴 입구', AL_S, AL_K, 2, 3, { q: '토끼의 혼잣말을 들은 앨리스는?', o: ['깜짝 놀라 도망쳤다', '언니를 깨웠다', '별로 이상하다고 생각하지 않았다'], a: 2 }),
    ],
  },
  {
    id: 'holmes',
    title: 'A Scandal in Bohemia',
    ko: '셜록 홈스: 보헤미아 왕국의 스캔들',
    by: 'Arthur Conan Doyle · 1891',
    level: '어려움 · B2',
    color: '#E6E0F7',
    eps: [
      ep('holmes:0', '1화 · 그 여자', '베이커 가의 창', HO_S, HO_K, 0, 3, { q: "홈스가 '그 여자'라고만 부르는 사람은?", o: ['아이린 애들러', '허드슨 부인', '왓슨의 아내'], a: 0 }, '다음 화 예고. 홈스가 그녀에게 품은 감정은 무엇일까요?'),
      ep('holmes:1', '2화 · 추리하는 기계', '카메오 속 초상', HO_S, HO_K, 3, 6, { q: '홈스가 아이린 애들러에게 느낀 감정은?', o: ['첫눈에 반했다', '사랑은 아니었다', '두려움'], a: 1 }),
    ],
  },
  {
    id: 'pp',
    title: 'Pride and Prejudice',
    ko: '오만과 편견',
    by: 'Jane Austen · 1813',
    level: '어려움 · B2',
    color: '#FFDEE4',
    eps: [
      ep('pp:0', '1화 · 네더필드의 소문', '네더필드 파크', PP_S, PP_K, 0, 3, { q: '베넷 부인이 남편에게 전한 소식은?', o: ['딸이 결혼한다', '네더필드에 세입자가 들었다', '롱 부인이 이사 간다'], a: 1 }, '다음 화 예고. 네더필드에 들어온 사람은 과연 누구일까요?'),
      ep('pp:1', '2화 · 들어 줄 생각은 있소', '베넷 가의 거실', PP_S, PP_K, 3, 9, { q: '부인의 소식에 베넷 씨는 처음에 어떻게 했나요?', o: ['크게 기뻐했다', '아무 대답도 하지 않았다', '화를 냈다'], a: 1 }),
    ],
  },
  {
    id: 'treasure',
    title: 'Treasure Island',
    ko: '보물섬',
    by: 'Robert Louis Stevenson · 1883',
    level: '아주 어려움 · C1',
    color: '#D6EEE2',
    eps: [
      ep('treasure:0', '1화 · 애드미럴 벤보 여관', '바닷가 여관', TR_S, TR_K, 0, 1, { q: '이야기를 적는 사람이 빼놓겠다고 한 것은?', o: ['섬의 위치', '뱃사람의 이름', '여관 이름'], a: 0 }, '다음 화 예고. 칼자국 난 뱃사람이 여관 문 앞에 나타나요.'),
      ep('treasure:1', '2화 · 칼자국 뱃사람', '밤의 손님', TR_S, TR_K, 1, 2, { q: '뱃사람의 뺨에는 무엇이 있었나요?', o: ['문신', '안대', '칼자국'], a: 2 }),
    ],
  },
];

export const findEpisode = (key: string) => {
  const [id, n] = key.split(':');
  const b = BOOKS.find((x) => x.id === id);
  return b ? { book: b, ep: b.eps[Number(n)], index: Number(n) } : null;
};

/** 서가 작품 또는 내가 찍은 책('mine:<id>') */
export function findAny(key: string, mine?: Record<string, import('../core/types').MyText>): { book: Book; ep: Episode; index: number; mine?: import('../core/types').MyText } | null {
  if (key.startsWith('mine:')) {
    const m = mine?.[key.slice(5)];
    if (!m) return null;
    const ep: Episode = { key, title: m.title, scene: '', s: m.s, ko: m.ko.map((x) => x ?? '') };
    return { book: { id: key, title: '내가 찍은 책', ko: '내가 찍은 책', by: '', level: '-', color: '#F3E7D3', eps: [ep] }, ep, index: 0, mine: m };
  }
  return findEpisode(key);
}
