import { View } from 'react-native';
import { C } from './theme';

/**
 * Dependency-free column chart. Positive values go up from the zero line, negative go down.
 * Good enough for equity curves and daily P&L without pulling in an SVG library.
 */
export function MiniChart({ values, height = 120, mode = 'pnl' }: { values: number[]; height?: number; mode?: 'pnl' | 'level' }) {
  if (values.length === 0) return null;
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 1;
  const zeroY = (max / span) * height; // distance from top to the zero line
  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'stretch', gap: values.length > 40 ? 1 : 2 }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: zeroY, height: 1, backgroundColor: C.border }} />
      {values.map((v, i) => {
        const h = Math.max(1, (Math.abs(v) / span) * height);
        const up = v >= 0;
        const color = mode === 'level' ? (i > 0 && v < values[i - 1] ? C.red : C.accent) : up ? C.green : C.red;
        return (
          <View key={i} style={{ flex: 1 }}>
            <View style={{ position: 'absolute', left: 0, right: 0, top: up ? zeroY - h : zeroY, height: h, backgroundColor: color, borderRadius: 2 }} />
          </View>
        );
      })}
    </View>
  );
}
