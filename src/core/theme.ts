/**
 * 다꾸(다이어리 꾸미기) 테마 3종. 저장된 테마 값(blue/white/dark)은 그대로 두고 모양만 바꿨다.
 *  blue  → 핑크 다이어리 (기본)
 *  white → 하늘 다이어리
 *  dark  → 밤 다이어리
 */
import type { ImageSourcePropType } from 'react-native';

export type ThemeId = 'blue' | 'white' | 'dark';

export type Theme = {
  id: ThemeId;
  dark: boolean;
  bg: string;
  sf: string;
  sf2: string;
  tx: string;
  tx2: string;
  tx3: string;
  ln: string;
  ln2: string;
  ac: string;
  acI: string;
  acS: string;
  acL: string;
  gd: string;
  gdS: string;
  gdL: string;
  bd: string;
  bdS: string;
  bdL: string;
  hero: string;
  heroI: string;
  heroS: string;
  /** 모눈 속지 */
  grid: ImageSourcePropType;
  /** 메모지 색 4가지 (돌아가며 씀) */
  memo: [string, string, string, string];
  /** 큰 버튼 라벨 테이프 */
  label: ImageSourcePropType;
  labelTx: string;
  /** 보조 버튼 라벨 테이프 */
  label2: ImageSourcePropType;
  label2Tx: string;
  /** 형광펜·테이프 위 글자 색 */
  ink: string;
};

const IMG = {
  grid: require('../../assets/diary/grid.png'),
  gridDark: require('../../assets/diary/grid_dark.png'),
  pink: require('../../assets/diary/label_pink.png'),
  sky: require('../../assets/diary/label_sky.png'),
  ink: require('../../assets/diary/label_ink.png'),
  paper: require('../../assets/diary/label_paper.png'),
};

const pink: Theme = {
  id: 'blue',
  dark: false,
  bg: '#FFFCF6',
  sf: '#FFFFFF',
  sf2: '#FFF7F2',
  tx: '#3B3036',
  tx2: '#7A6870',
  tx3: '#A8979E',
  ln: '#EEE2E5',
  ln2: '#DCCBD0',
  ac: '#C2456B',
  acI: '#FFFFFF',
  acS: '#FFE6EC',
  acL: '#F2B3C4',
  gd: '#2E8A5E',
  gdS: '#E0F3E8',
  gdL: '#A6D9BD',
  bd: '#D9573D',
  bdS: '#FFE9E2',
  bdL: '#F3B6A6',
  hero: '#FFDEE4',
  heroI: '#3B3036',
  heroS: '#8A5A68',
  grid: IMG.grid,
  memo: ['#FFDEE4', '#FFF0C4', '#D6EEE2', '#DAE8FC'],
  label: IMG.pink,
  labelTx: '#4E1E2D',
  label2: IMG.ink,
  label2Tx: '#FFFFFF',
  ink: '#3B3036',
};

const sky: Theme = {
  ...pink,
  id: 'white',
  bg: '#FBFDFF',
  sf2: '#F3F8FE',
  tx: '#2F3542',
  tx2: '#66708A',
  tx3: '#98A1B5',
  ln: '#E0E8F3',
  ln2: '#C9D5E6',
  ac: '#3E78C2',
  acS: '#E3EEFC',
  acL: '#AFC9EE',
  hero: '#DAE8FC',
  heroI: '#2F3542',
  heroS: '#5E6E80',
  memo: ['#DAE8FC', '#FFF0C4', '#E6E0F7', '#D6EEE2'],
  label: IMG.sky,
  labelTx: '#18345A',
  ink: '#2F3542',
};

const night: Theme = {
  id: 'dark',
  dark: true,
  bg: '#24222C',
  sf: '#2F2C38',
  sf2: '#2A2732',
  tx: '#F4EEF1',
  tx2: '#B9AEB4',
  tx3: '#8A8088',
  ln: '#3D3946',
  ln2: '#514B5C',
  ac: '#F08FAE',
  acI: '#2A1820',
  acS: 'rgba(240,143,174,0.14)',
  acL: 'rgba(240,143,174,0.42)',
  gd: '#7FD6A6',
  gdS: 'rgba(127,214,166,0.12)',
  gdL: 'rgba(127,214,166,0.35)',
  bd: '#FF8F7A',
  bdS: 'rgba(255,143,122,0.12)',
  bdL: 'rgba(255,143,122,0.35)',
  hero: '#4A3A48',
  heroI: '#F4EEF1',
  heroS: '#D2B7C3',
  grid: IMG.gridDark,
  memo: ['#4A3A48', '#4A4536', '#36463F', '#37404F'],
  label: IMG.pink,
  labelTx: '#4E1E2D',
  label2: IMG.paper,
  label2Tx: '#3B3036',
  ink: '#F4EEF1',
};

export const THEMES: Record<ThemeId, Theme> = { blue: pink, white: sky, dark: night };

export const THEME_LIST: { id: ThemeId; name: string; desc: string; swatch: string[] }[] = [
  { id: 'blue', name: '핑크 다이어리', desc: '모눈 속지 · 핑크 마테 · 기본값', swatch: ['#FFFCF6', '#FFDEE4', '#C2456B'] },
  { id: 'white', name: '하늘 다이어리', desc: '모눈 속지 · 하늘색 메모지', swatch: ['#FBFDFF', '#DAE8FC', '#3E78C2'] },
  { id: 'dark', name: '밤 다이어리', desc: '어두운 속지 · 밤에 보기 편해요', swatch: ['#24222C', '#4A3A48', '#F08FAE'] },
];

export const MONO = 'monospace';
/** 손글씨 글꼴 (App.tsx 에서 불러옴). 못 불러오면 기본 글꼴로 보인다. */
export const PEN = 'NanumPen';
export const HAND = 'GaeguBold';
