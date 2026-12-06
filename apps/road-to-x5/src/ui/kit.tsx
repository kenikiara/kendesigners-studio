import { type ReactNode } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, GAP, R } from './theme';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[s.scroll, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}

export function H2({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={s.h2row}>
      <Text style={s.h2}>{children}</Text>
      {right}
    </View>
  );
}

export function T({ children, muted, style, size, bold, color }: {
  children: ReactNode; muted?: boolean; style?: object; size?: number; bold?: boolean; color?: string;
}) {
  return (
    <Text style={[{ color: color ?? (muted ? C.muted : C.text), fontSize: size ?? 15, fontWeight: bold ? '700' : '400' }, style]}>
      {children}
    </Text>
  );
}

export function Btn({ title, onPress, kind = 'primary', small, disabled, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'gold'; small?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const bg = kind === 'primary' ? C.accent : kind === 'danger' ? C.red : kind === 'gold' ? C.gold : 'transparent';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1, paddingVertical: small ? 8 : 14 },
        kind === 'ghost' && { borderWidth: 1, borderColor: C.border },
        style,
      ]}
    >
      <Text style={{ color: kind === 'gold' ? '#1a1300' : C.text, fontWeight: '700', fontSize: small ? 13 : 15 }}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, flex, ...props }: { label: string; flex?: number } & TextInputProps) {
  return (
    <View style={{ marginBottom: GAP, flex }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={C.faint} style={[s.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }]} {...props} />
    </View>
  );
}

export function Segment<V extends string>({ label, value, options, onChange }: {
  label?: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void;
}) {
  return (
    <View style={{ marginBottom: GAP }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.segment}>
        {options.map((o) => (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, value === o.value && s.segActive]}>
            <Text style={{ color: value === o.value ? C.text : C.muted, fontWeight: '600', fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Bar({ value, color = C.accent, height = 8 }: { value: number; color?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={{ height, borderRadius: height, backgroundColor: C.cardAlt, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: GAP }, style]}>{children}</View>;
}

export function ListItem({ title, subtitle, right, rightColor, onPress, thumb }: {
  title: string; subtitle?: string; right?: string; rightColor?: string; onPress?: () => void; thumb?: string | null;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.item, pressed && { opacity: 0.7 }]}>
      {thumb ? <Image source={{ uri: thumb }} style={s.thumb} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={{ color: C.muted, fontSize: 13, marginTop: 2 }} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right ? <Text style={{ color: rightColor ?? C.text, fontWeight: '700', fontSize: 15 }}>{right}</Text> : null}
    </Pressable>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <Text style={{ color: C.faint, textAlign: 'center', paddingVertical: 18 }}>{children}</Text>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: 16, paddingBottom: 48, gap: GAP },
  card: { backgroundColor: C.card, borderRadius: R, padding: 16, borderWidth: 1, borderColor: C.border },
  h1: { color: C.text, fontSize: 26, fontWeight: '800' },
  h2row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  h2: { color: C.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  btn: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  label: { color: C.muted, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: { backgroundColor: C.cardAlt, color: C.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, borderWidth: 1, borderColor: C.border },
  segment: { flexDirection: 'row', backgroundColor: C.cardAlt, borderRadius: 10, padding: 3 },
  segItem: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 8 },
  segActive: { backgroundColor: C.accent },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  thumb: { width: 44, height: 44, borderRadius: 8, backgroundColor: C.cardAlt },
});
