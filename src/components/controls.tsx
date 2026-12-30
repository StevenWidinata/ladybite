import type { Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '@/theme/tokens';

import { Icon } from './icon';
import { T } from './text';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** `main` is the one step that moves the evening on. `danger` cannot be undone. */
  kind?: 'main' | 'pale' | 'quiet' | 'danger';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, kind = 'main', accessibilityLabel, style }: ButtonProps) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.button,
        s[kind],
        (hovered || pressed) && hover[kind],
        pressed && s.pressed,
        style,
      ]}
    >
      <T kind="strong" color={kind === 'main' || kind === 'danger' ? colors.white : kind === 'quiet' ? colors.leaf : colors.ink} style={{ textAlign: 'center' }}>
        {label}
      </T>
    </Pressable>
  );
}

type StepperProps = {
  /** Names the value for screen readers, for example "jumlah Donat". */
  name: string;
  value: string | number;
  onChange: (direction: 1 | -1) => void;
};

export function Stepper({ name, value, onChange }: StepperProps) {
  const side = (direction: 1 | -1) => (
    <Pressable
      role="button"
      accessibilityLabel={`${direction > 0 ? 'Tambah' : 'Kurangi'} ${name}`}
      onPress={() => onChange(direction)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.step, (hovered || pressed) && hover.pale, pressed && s.pressed]}
    >
      <Icon name={direction > 0 ? 'plus' : 'minus'} size={20} />
    </Pressable>
  );
  return (
    <View role="group" accessibilityLabel={name} style={s.stepper}>
      {side(-1)}
      <T kind="strong" aria-live="polite" style={s.stepValue}>{value}</T>
      {side(1)}
    </View>
  );
}

type CheckProps = { label: string; note?: string; checked: boolean; onPress: () => void; accessibilityLabel?: string };

export function Check({ label, note, checked, onPress, accessibilityLabel }: CheckProps) {
  return (
    <Pressable role="checkbox" aria-checked={checked} accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [s.check, pressed && { opacity: 0.6 }]}>
      <View style={[s.checkBox, checked && s.checkOn]}>{checked && <Icon name="check" size={18} color={colors.white} />}</View>
      <View style={{ flex: 1 }}>
        <T>{label}</T>
        {note && <T kind="small">{note}</T>}
      </View>
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; ref?: Ref<TextInputInstance> };

export function Field({ label, error, style, ...input }: FieldProps) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <T kind="label" aria-hidden>{label}</T>
      <TextInput accessibilityLabel={label} autoComplete="off" placeholderTextColor={colors.muted} style={[s.input, !!error && { borderColor: colors.red }]} {...input} />
      {!!error && <T role="alert" kind="label" color={colors.red}>{error}</T>}
    </View>
  );
}

const s = StyleSheet.create({
  button: { minHeight: 52, paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.97 }] },
  main: { backgroundColor: colors.leaf },
  pale: { backgroundColor: colors.soft },
  quiet: { paddingHorizontal: 12 },
  danger: { backgroundColor: colors.red },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  step: { width: 48, height: 48, borderRadius: radius.control, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 44, paddingHorizontal: 6, textAlign: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  checkBox: { width: 26, height: 26, borderWidth: 2, borderColor: colors.edge, borderRadius: 7, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.leaf, borderColor: colors.leaf },
  input: {
    height: 52, borderWidth: 1.5, borderColor: colors.edge, borderRadius: radius.control, paddingHorizontal: 14,
    backgroundColor: colors.white, color: colors.ink, fontFamily: fonts.body, fontSize: 17,
  },
});

const hover = StyleSheet.create({
  main: { backgroundColor: colors.leafDark },
  pale: { backgroundColor: colors.softDark },
  quiet: { backgroundColor: colors.soft },
  danger: { backgroundColor: '#8f1d17' },
});
