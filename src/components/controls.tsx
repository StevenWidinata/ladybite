import type { Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, fonts } from '@/theme/tokens';

import { T } from './text';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** `main` is for the one decision on the screen. */
  kind?: 'main' | 'quiet' | 'ink' | 'pale';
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
        pressed && { transform: [{ translateY: 1 }] },
        style,
      ]}
    >
      {kind === 'main' ? (
        <T kind="display" size={23} color={colors.white} numberOfLines={1}>{label}</T>
      ) : (
        <T
          kind="strong"
          color={kind === 'ink' ? colors.white : colors.ink}
          style={[{ textAlign: 'center' }, kind === 'quiet' && s.underline]}
        >
          {label}
        </T>
      )}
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
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.step,
        (hovered || pressed) && { backgroundColor: colors.line },
      ]}
    >
      <Svg width={18} height={18} viewBox="0 0 18 18" aria-hidden>
        <Path d={direction > 0 ? 'M9 2v14M2 9h14' : 'M2 9h14'} stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
  return (
    <View role="group" accessibilityLabel={name} style={s.stepper}>
      {side(-1)}
      <T kind="bold" aria-live="polite" style={s.stepValue}>{value}</T>
      {side(1)}
    </View>
  );
}

type CheckProps = { label: string; note?: string; checked: boolean; onPress: () => void; accessibilityLabel?: string };

export function Check({ label, note, checked, onPress, accessibilityLabel }: CheckProps) {
  return (
    <Pressable role="checkbox" aria-checked={checked} accessibilityLabel={accessibilityLabel} onPress={onPress} style={s.check}>
      <View style={s.checkBox}>
        {checked && (
          <Svg width={32} height={32} viewBox="0 0 24 24" style={s.checkMark} aria-hidden>
            <Path
              fill={colors.red}
              d="M3.500 13.200C6 15 7.600 17.300 9 20.300 11.600 13.300 15.400 7.300 21.500 2.600 15 6 11.300 10.300 8.900 15.200 7.600 13.600 6 12.500 3.500 13.200Z"
            />
          </Svg>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <T kind="strong">{label}</T>
        {note && <T kind="small">{note}</T>}
      </View>
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; ref?: Ref<TextInputInstance> };

export function Field({ label, error, style, ...input }: FieldProps) {
  return (
    <View style={[{ gap: 4 }, style]}>
      <T kind="strong" size={15} aria-hidden>{label}</T>
      <TextInput accessibilityLabel={label} autoComplete="off" placeholderTextColor={colors.muted} style={[s.input, !!error && { borderColor: colors.red }]} {...input} />
      {!!error && <T role="alert" size={15} color={colors.redDark}>{error}</T>}
    </View>
  );
}

const s = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 14, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  main: { minHeight: 56, backgroundColor: colors.red },
  quiet: { paddingHorizontal: 10 },
  ink: { backgroundColor: colors.ink, paddingHorizontal: 18 },
  pale: { backgroundColor: colors.soft, minHeight: 52 },
  underline: { textDecorationLine: 'underline' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  step: { width: 44, height: 44, borderRadius: 3, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 46, paddingHorizontal: 6, textAlign: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 5 },
  checkBox: { width: 26, height: 26, borderWidth: 2, borderColor: colors.ink, borderRadius: 3 },
  checkMark: { position: 'absolute', left: -2, bottom: -1 },
  input: {
    height: 48, borderWidth: 2, borderColor: colors.ink, borderRadius: 3, paddingHorizontal: 10,
    backgroundColor: colors.white, color: colors.ink, fontFamily: fonts.body, fontSize: 16,
  },
});

const hover = StyleSheet.create({
  main: { backgroundColor: colors.redDark },
  quiet: { backgroundColor: colors.soft },
  ink: { backgroundColor: '#3b302a' },
  pale: { backgroundColor: colors.line },
});
