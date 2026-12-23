/**
 * 3종 테마 (미리보기 시제품의 색 토큰 그대로)
 */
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
};

const blue: Theme = {
  id: 'blue',
  dark: false,
  bg: '#F1F5F9',
  sf: '#FFFFFF',
  sf2: '#F8FAFC',
  tx: '#1E293B',
  tx2: '#64748B',
  tx3: '#94A3B8',
  ln: '#E2E8F0',
  ln2: '#CBD5E1',
  ac: '#2563EB',
  acI: '#FFFFFF',
  acS: '#EFF6FF',
  acL: '#BFDBFE',
  gd: '#047857',
  gdS: '#ECFDF5',
  gdL: '#A7F3D0',
  bd: '#DC2626',
  bdS: '#FEF2F2',
  bdL: '#FECACA',
  hero: '#1E293B',
  heroI: '#F8FAFC',
  heroS: '#CBD5E1',
};

const white: Theme = {
  ...blue,
  id: 'white',
  bg: '#EEF2F6',
  sf2: '#E7EDF4',
  tx: '#0F172A',
  tx2: '#475569',
  tx3: '#64748B',
  ln: '#D8E0EA',
  ln2: '#C3CEDB',
  ac: '#0F172A',
  acS: '#E2E8F0',
  acL: '#CBD5E1',
  gd: '#15803D',
  gdS: '#EFF8F2',
  gdL: '#BBE7C8',
  bd: '#B91C1C',
  bdS: '#FDF0F0',
  bdL: '#F3C6C6',
  hero: '#334155',
};

const dark: Theme = {
  id: 'dark',
  dark: true,
  bg: '#0F172A',
  sf: '#1E293B',
  sf2: '#172033',
  tx: '#F8FAFC',
  tx2: '#94A3B8',
  tx3: '#64748B',
  ln: '#293548',
  ln2: '#3B4A63',
  ac: '#8B5CF6',
  acI: '#FFFFFF',
  acS: 'rgba(139,92,246,0.14)',
  acL: 'rgba(139,92,246,0.42)',
  gd: '#34D399',
  gdS: 'rgba(52,211,153,0.12)',
  gdL: 'rgba(52,211,153,0.35)',
  bd: '#F87171',
  bdS: 'rgba(248,113,113,0.12)',
  bdL: 'rgba(248,113,113,0.35)',
  hero: '#241C3F',
  heroI: '#F5F3FF',
  heroS: '#C4B5FD',
};

export const THEMES: Record<ThemeId, Theme> = { blue, white, dark };

export const THEME_LIST: { id: ThemeId; name: string; desc: string; swatch: string[] }[] = [
  { id: 'blue', name: '스마트 블루', desc: '집중 · 신뢰 · 기본값', swatch: ['#F1F5F9', '#1E293B', '#2563EB'] },
  { id: 'white', name: '미니멀 화이트', desc: '정갈 · 그레이 레이어', swatch: ['#EEF2F6', '#334155', '#0F172A'] },
  { id: 'dark', name: '모던 다크', desc: '야간 · 집중', swatch: ['#0F172A', '#241C3F', '#8B5CF6'] },
];

export const MONO = 'monospace';
