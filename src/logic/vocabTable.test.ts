/** node src/logic/vocabTable.test.ts */
import assert from 'node:assert/strict';
import { parseVocabTable } from './vocabTable.ts';
import type { OcrLine } from '../parser/parser.ts';

const L = (text: string, left: number, top: number, width = 300, height = 30): OcrLine => ({ text, frame: { left, top, width, height } });

// 사용자가 보낸 단어장 사진(12/25)의 위치를 대략 흉내 낸 줄
const page: OcrLine[] = [
  L('Mr. Putter & Tabby Walk the Dog Vocabulary List Chapter 1-2', 375, 270, 1050, 40),
  L('#', 355, 345, 20), L('Vocabulary & Definition', 475, 340, 360), L('Sample Sentences', 1060, 325, 270),
  L('Mr. Putte', 1495, 285, 160), L('#', 1480, 360, 20),
  L('nightmare (n.)', 640, 410, 200),
  L('a very upsetting or', 640, 510, 270), L('frightening dream', 640, 540, 190),
  L('- Watching horror movies gives me terrifying', 932, 395, 530), L('nightmares.', 950, 425, 120),
  L('- I always have nightmares if I sleep late.', 932, 460, 480),
  L("- I couldn't have a good sleep due to the", 932, 505, 530), L('nightmares.', 950, 540, 120),
  L('7', 345, 490, 15), L('13', 1485, 500, 30),
  L('yard (n.)', 635, 650, 120),
  L('an open area next to a', 630, 750, 280), L('house or other building', 630, 780, 250),
  L('- The house has a small yard at the back.', 932, 650, 460),
  L('- I had a barbecue party in my yard.', 932, 700, 400),
  L('- The yard was full of beautiful flowers.', 932, 745, 460),
  L('8', 335, 735, 15),
  L('creek (n.)', 625, 890, 130),
  L('a narrow area of water', 620, 985, 290), L('that flows into the land', 620, 1015, 290), L('from the sea', 620, 1045, 140),
  L('- The children played along the creek with their', 932, 890, 560), L('parents.', 950, 925, 90),
  L('- The creek may be full of fish.', 932, 970, 360),
  L('- I washed my face at the creek.', 932, 1020, 370),
  L('9', 318, 970, 15),
  L('http://hakmalyoung.tistory', 480, 1620, 90, 12),
  L('through (adv.)', 600, 1425, 210),
  L('from one end or side of', 595, 1555, 310), L('something to another', 595, 1590, 250),
  L('- She walked slowly through the woods.', 935, 1490, 510),
  L('- The bullet went through the apple.', 935, 1525, 460),
  L('- The dart went through the paper.', 935, 1560, 440),
  L('11', 260, 1515, 25),
  L('10', 285, 1235, 25),
  L('pudding (n.)', 615, 1150, 175),
  L('a soft, creamy, cooked', 610, 1235, 300), L('dessert that is made with', 610, 1265, 300), L('milk, flour, sugar, and', 610, 1300, 300), L('flavoring', 610, 1335, 110),
  L('- Would you like some caramel pudding for', 932, 1150, 570), L('dessert?', 950, 1185, 90),
  L('- I enjoy eating pudding after a meal.', 932, 1240, 450),
  L('- The pudding was very sweet and soft.', 932, 1295, 490),
];

const rows = parseVocabTable(page)!;
assert.ok(rows, '표로 인식');
assert.deepEqual(rows.map((r) => r.no), [7, 8, 9, 10, 11]);
assert.equal(rows[0].term, 'nightmare');
assert.equal(rows[0].pos, 'n.');
assert.equal(rows[0].mean, 'a very upsetting or frightening dream');
assert.deepEqual(rows[0].ex, ['Watching horror movies gives me terrifying nightmares.', 'I always have nightmares if I sleep late.', "I couldn't have a good sleep due to the nightmares."]);
assert.equal(rows[2].mean, 'a narrow area of water that flows into the land from the sea');
assert.equal(rows[2].ex[0], 'The children played along the creek with their parents.');
assert.equal(rows[3].term, 'pudding');
assert.equal(rows[3].ex.length, 3);
assert.equal(rows[4].term, 'through');
assert.equal(rows[4].pos, 'adv.');
assert.equal(rows[4].mean, 'from one end or side of something to another');
assert.ok(!rows.some((r) => r.ex.some((e) => e.includes('13'))), '옆 쪽 번호가 예문에 섞이지 않음');

// 표가 아닌 일반 단어장은 null
assert.equal(parseVocabTable([L('apple 사과', 10, 10), L('banana 바나나', 10, 50), L('cat 고양이', 10, 90), L('dog 개', 10, 130), L('egg 달걀', 10, 170), L('fish 물고기', 10, 210)]), null);
console.log('단어장 표 테스트 통과');
