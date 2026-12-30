import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { breadGroups, breadName, breads, guessBread, searchBreads, similarBreads, type BreadIcon } from '@/features/evening/breads';
import { rupiah } from '@/features/evening/evening';
import { colors, radius } from '@/theme/tokens';

import { Button, Field } from './controls';
import { Picture } from './picture';
import { T } from './text';

type Props = {
  name: string;
  description: string;
  price: string;
  /** The drawing the owner tapped, or null to follow Pak Kum's guess. */
  picked: BreadIcon | null;
  onPick: (icon: BreadIcon | null) => void;
};

/** Shows the new bread as buyers will see it, with Pak Kum's guess and a search for another drawing. */
export function BreadPicker({ name, description, price, picked, onPick }: Props) {
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const guess = guessBread(name, description);
  const shown = picked ?? guess?.icon ?? 'polos';
  const found = searchBreads(query).slice(0, 8);
  const amount = Number(price.replace(/\D/g, ''));
  const tiles = (label: string, icons: BreadIcon[]) => <Tiles label={label} icons={icons} selected={shown} onPick={onPick} />;

  return (
    <View style={s.box}>
      <T kind="strong" role="heading" aria-level={3}>Begini pembeli melihatnya</T>
      <View style={s.preview}>
        <Picture name={shown} width={72} />
        <View style={{ flex: 1 }}>
          <T kind="strong">{name.trim() || 'Nama roti'}</T>
          {!!description.trim() && <T kind="small">{description.trim()}</T>}
          {amount > 0 && <T kind="strong">{rupiah(amount)}</T>}
        </View>
      </View>

      <View aria-live="polite">
        {picked ? (
          <View style={{ gap: 2 }}>
            <T kind="small">Kamu memilih gambar {breadName(picked)}.</T>
            {guess && guess.icon !== picked && (
              <Button kind="quiet" label={`Pakai tebakan Pak Kum: ${breadName(guess.icon)}`} onPress={() => onPick(null)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
            )}
          </View>
        ) : guess ? (
          <View style={s.words}>
            <T kind="small">Pak Kum mengenali:</T>
            {guess.words.map((w) => <T key={w} kind="label" style={s.word}>{w}</T>)}
          </View>
        ) : (
          <T kind="small">
            {name.trim()
              ? 'Pak Kum belum kenal nama ini. Tulis deskripsinya, atau cari gambarnya di bawah.'
              : 'Tulis nama dan deskripsi, Pak Kum akan menebak gambarnya.'}
          </T>
        )}
      </View>

      <T kind="label">Bukan ini? Yang mirip:</T>
      {tiles('Gambar yang mirip', similarBreads(shown))}

      <Field label="Cari gambar" value={query} onChangeText={setQuery} placeholder="keju, pandan, kayu manis…" maxLength={30} />
      {!!query.trim() && (found.length
        ? tiles('Hasil pencarian', found)
        : <T kind="small">Belum ketemu. Coba kata lain, atau lihat semua gambar.</T>)}

      <Button kind="quiet" label={all ? 'Tutup daftar gambar' : `Lihat semua ${breads.length} gambar`} onPress={() => setAll(!all)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
      {all && breadGroups.map((group) => (
        <View key={group} style={{ gap: 6 }}>
          <T kind="label">{group}</T>
          {tiles(group, breads.filter((b) => b.group === group).map((b) => b.id))}
        </View>
      ))}
    </View>
  );
}

type TilesProps = { label: string; icons: BreadIcon[]; selected: BreadIcon; onPick: (icon: BreadIcon) => void };

function Tiles({ label, icons, selected, onPick }: TilesProps) {
  return (
    <View role="radiogroup" accessibilityLabel={label} style={s.tiles}>
      {icons.map((icon) => {
        const on = icon === selected;
        return (
          <Pressable
            key={icon}
            role="radio"
            aria-checked={on}
            accessibilityLabel={breadName(icon)}
            onPress={() => onPick(icon)}
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
              s.tile,
              (hovered || pressed) && { backgroundColor: colors.line },
              on && s.tileOn,
            ]}
          >
            <Picture name={icon} width={52} />
            <T kind="small" color={colors.ink} style={{ textAlign: 'center', fontSize: 13, lineHeight: 16 }}>{breadName(icon)}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  box: { gap: 12 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.page, borderRadius: radius.control, padding: 12 },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  word: { backgroundColor: colors.leafSoft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: {
    flexGrow: 1, flexBasis: 80, maxWidth: 110, minHeight: 80, paddingVertical: 6, borderRadius: radius.control, borderWidth: 2, borderColor: 'transparent',
    alignItems: 'center', justifyContent: 'center', gap: 2,
  },
  tileOn: { backgroundColor: colors.leafSoft, borderColor: colors.leaf },
});
