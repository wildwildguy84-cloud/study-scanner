import { Text, View } from 'react-native';
import { stickerById } from '../data/samples';

/** 스티커 동그라미. 레어는 파란 테두리, 전설은 금색 테두리 + 반짝이 */
export function StickerView({ id, size = 52, locked }: { id: string; size?: number; locked?: boolean }) {
  if (id.startsWith('d:')) return <Text style={{ fontSize: size * 0.7 }}>{id.slice(2)}</Text>;
  const s = stickerById(id);
  if (!s) return null;
  const border = s.r === 'legend' ? { borderWidth: 3, borderColor: '#F59E0B', backgroundColor: '#FFFBEB' } : s.r === 'rare' ? { borderWidth: 3, borderColor: '#60A5FA', backgroundColor: '#EFF6FF' } : { borderWidth: 2, borderColor: '#E2E8F0', backgroundColor: '#FFFFFF' };
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', opacity: locked ? 0.35 : 1 }, border]}>
      <Text style={{ fontSize: size * 0.5 }}>{s.e}</Text>
      {s.r === 'legend' && !locked ? <Text style={{ position: 'absolute', right: -5, top: -7, fontSize: size * 0.26 }}>✨</Text> : null}
    </View>
  );
}
