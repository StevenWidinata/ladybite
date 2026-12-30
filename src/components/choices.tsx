import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme/tokens';

import { T } from './text';

type Props<K extends string> = {
  label: string;
  options: Record<K, string>;
  onSelect: (key: K) => void;
  /** With a selection these are radio buttons, without one they act at once. */
  selected?: K;
};

export function Choices<K extends string>({ label, options, onSelect, selected }: Props<K>) {
  return (
    <View role={selected ? 'radiogroup' : 'group'} accessibilityLabel={label} style={s.grid}>
      {(Object.keys(options) as K[]).map((key) => {
        const on = key === selected;
        return (
          <Pressable
            key={key}
            role={selected ? 'radio' : 'button'}
            aria-checked={selected ? on : undefined}
            onPress={() => onSelect(key)}
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
              s.option,
              (hovered || pressed) && { backgroundColor: colors.soft },
              on && s.on,
            ]}
          >
            <T kind="strong" color={on ? colors.leafDark : colors.ink} style={{ textAlign: 'center' }}>{options[key]}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    flexBasis: '45%', flexGrow: 1, minHeight: 52, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.control,
    borderWidth: 2, borderColor: colors.softDark, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center',
  },
  on: { backgroundColor: colors.leafSoft, borderColor: colors.leaf },
});
