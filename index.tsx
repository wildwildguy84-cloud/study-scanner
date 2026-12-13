/**
 * 앱 시작점. 어떤 오류가 나도 앱이 꺼지지 않고 오류 내용을 화면에 보여 준다.
 */
import { Component, type ReactNode } from 'react';
import { ScrollView, Text } from 'react-native';
import { registerRootComponent } from 'expo';

function ErrorScreen({ title, error }: { title: string; error: unknown }) {
  const e = error as any;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#FFF7ED' }} contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
      <Text selectable style={{ fontSize: 18, fontWeight: '700', color: '#B91C1C', marginBottom: 12 }}>
        {title}
      </Text>
      <Text selectable style={{ fontSize: 13, color: '#1F2937' }}>
        {String(e?.message ?? e)}
        {'\n\n'}
        {String(e?.stack ?? '')}
      </Text>
    </ScrollView>
  );
}

class Boundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error) return <ErrorScreen title="화면 오류 (이 화면을 캡처해 주세요)" error={this.state.error} />;
    return this.props.children;
  }
}

let Root: () => ReactNode;
try {
  // App 을 불러오는 중 오류(모듈 누락 등)도 잡기 위해 require 로 늦게 불러온다
  const App = require('./App').default;
  Root = () => (
    <Boundary>
      <App />
    </Boundary>
  );
} catch (error) {
  Root = () => <ErrorScreen title="시작 오류 (이 화면을 캡처해 주세요)" error={error} />;
}

registerRootComponent(Root);
