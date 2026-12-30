import { Redirect, usePathname, useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SHOP } from '@/features/evening/evening';
import { useAccount, useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useRoomy, useWide } from '@/theme/use-wide';

import { Ink } from './ink';
import { T } from './text';
import { Toast } from './toast';

import buKum from '@assets/ui/bu-kum.png';
import dekKum from '@assets/ui/dek-kum.png';
import masKum from '@assets/ui/mas-kum.png';
import mbahKum from '@assets/ui/mbah-kum.png';
import pakKumCapek from '@assets/ui/pak-kum-capek.png';
import pakKumPanik from '@assets/ui/pak-kum-panik.png';
import pakKumSenang from '@assets/ui/pak-kum-senang.png';
import pakKum from '@assets/ui/pak-kum.png';

/** `ratio` is width / height of the trimmed picture. */
const faces = {
  pak: { source: pakKum, name: 'Pak Kum', ratio: 398 / 640, phone: 232 },
  capek: { source: pakKumCapek, name: 'Pak Kum yang lelah', ratio: 617 / 640, phone: 196 },
  panik: { source: pakKumPanik, name: 'Pak Kum yang panik', ratio: 559 / 640, phone: 204 },
  senang: { source: pakKumSenang, name: 'Pak Kum yang senang', ratio: 582 / 640, phone: 208 },
  bu: { source: buKum, name: 'Bu Kum', ratio: 485 / 640, phone: 214 },
  dek: { source: dekKum, name: 'Dek Kum', ratio: 415 / 640, phone: 226 },
  mas: { source: masKum, name: 'Mas Kum', ratio: 389 / 640, phone: 230 },
  mbah: { source: mbahKum, name: 'Mbah Kum yang tertidur', ratio: 640 / 585, phone: 172 },
} satisfies Record<string, { source: ImageSourcePropType; name: string; ratio: number; phone: number }>;

export type Face = keyof typeof faces;
export type Role = 'pemilik' | 'staf' | 'pembeli';
/** The owner can also stand in for staff. */
export const mayOpen = (mine: Role, role: Role) => mine === role || (mine === 'pemilik' && role === 'staf');
type Tab = {
  href: Href & string;
  label: string;
  also?: string[];
  /** Phones have room for five, so there this page hides behind the tab with this address. */
  phoneUnder?: string;
  phoneLabel?: string;
};

const tabs: Record<Role, Tab[]> = {
  pemilik: [
    { href: '/pemilik', label: 'Malam ini', also: ['/pemilik/ubah', '/pemilik/tolak'] },
    { href: '/pemilik/catatan', label: 'Catatan' },
    { href: '/pemilik/dampak', label: 'Dampak' },
    { href: '/pemilik/aturan', label: 'Aturan', phoneLabel: 'Toko' },
    { href: '/pemilik/roti', label: 'Roti', phoneUnder: '/pemilik/aturan' },
  ],
  staf: [
    { href: '/staf', label: 'Hitung' },
    { href: '/staf/ambil', label: 'Pengambilan' },
  ],
  pembeli: [
    { href: '/pembeli', label: 'Roti murah' },
    { href: '/pembeli/pesanan', label: 'Pesanan' },
  ],
};

type Props = {
  role?: Role;
  face: Face;
  /** What the character says. It is the heading of the screen. */
  say: string;
  /** Shorter yellow area on phones, for screens with a lot of work. */
  compact?: boolean;
  /** The decision. Stays in reach at the bottom on phones. */
  actions?: ReactNode;
  /** Extra context that only a wide screen has room for. */
  side?: ReactNode;
  children?: ReactNode;
};

export function Shell({ role, face, say, compact, actions, side, children }: Props) {
  const evening = useEvening();
  const wide = useWide();
  const roomy = useRoomy();
  const insets = useSafeAreaInsets();
  const { account } = useAccount();
  const picture = faces[face];

  // Only for convenience. The server refuses the other roles anyway.
  if (account && role && !mayOpen(account.role, role)) return <Redirect href={`/${account.role}`} />;

  const clock = (
    <T size={15}>
      <T kind="bold" size={15}>{evening.now}</T> {evening.closed ? 'toko tutup' : `${evening.minutesLeft} menit lagi tutup`}
    </T>
  );

  if (wide) {
    const height = Math.min(470, 330 / picture.ratio);
    return (
      <View style={s.wide}>
        <View style={s.wall}>
          {clock}
          <T kind="display" size={50} role="heading" aria-level={1} style={{ marginTop: 20 }}>{say}</T>
          <Image
            source={picture.source}
            alt={picture.name}
            resizeMode="contain"
            style={[s.wallFace, { width: height * picture.ratio, height, bottom: face === 'mbah' ? 0 : -26 }]}
          />
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.top}>
            <T kind="display" style={{ marginRight: 22 }}>Ladybite</T>
            <Nav role={role} />
            {roomy && <T color={colors.muted} style={{ marginLeft: 'auto' }}>{SHOP}</T>}
          </View>
          <ScrollView contentContainerStyle={[s.desk, roomy && s.deskRoomy]}>
            <View role="main" style={[s.work, roomy && { flex: 1 }]}>
              <ConnectionNotice />
              <OfferNotice role={role} />
              {children}
              {actions && <View style={s.actions}>{actions}</View>}
            </View>
            {side && <View style={[s.work, roomy && { width: 300 }]}>{side}</View>}
          </ScrollView>
          <Toast wide />
        </View>
      </View>
    );
  }

  const height = compact ? 196 : picture.phone;
  return (
    <View style={s.phone}>
      <View style={[s.header, { height: (compact ? 142 : 268) + insets.top, paddingTop: insets.top + 18 }, compact && s.clipped]}>
        <View style={s.speech}>
          {clock}
          <T kind="display" size={compact ? 27 : 33} role="heading" aria-level={1} style={{ marginTop: 10 }}>{say}</T>
        </View>
        <Image
          source={picture.source}
          alt={picture.name}
          resizeMode="contain"
          style={[
            s.headerFace,
            { width: height * picture.ratio, height },
            compact ? { top: insets.top + (face === 'dek' ? -34 : 12) } : { bottom: -7 },
          ]}
        />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.sheet}>
        <View role="main" style={s.work}><ConnectionNotice /><OfferNotice role={role} />{children}</View>
      </ScrollView>
      {actions && <View style={[s.actions, s.bar]}>{actions}</View>}
      <View style={{ paddingBottom: Math.max(insets.bottom, 8) }}><Nav role={role} /></View>
      <Toast />
    </View>
  );
}

function ConnectionNotice() {
  const { offline } = useAccount();
  return (
    <View role="status" aria-live="polite" style={!offline && { display: 'none' }}>
      {offline && (
        <View style={{ backgroundColor: colors.soft, padding: 14, gap: 4 }}>
          <T kind="strong">Sambungan terputus</T>
          <T>Yang terlihat di sini mungkin sudah berubah. Kami coba sambungkan lagi.</T>
        </View>
      )}
    </View>
  );
}

/** Tells a buyer who is on another page that there is a new offer. */
function OfferNotice({ role }: { role?: Role }) {
  const evening = useEvening();
  const router = useRouter();
  const path = usePathname();
  if (role !== 'pembeli' || path === '/pembeli' || !evening.newOffer) return null;
  return (
    <View role="status" aria-live="polite">
      <Pressable
        role="link"
        onPress={() => router.replace('/pembeli')}
        style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [s.notice, (hovered || pressed) && { backgroundColor: colors.line }]}
      >
        <T kind="strong">Ada roti murah baru</T>
        <T>{evening.offerAlert?.body}</T>
        <T kind="strong" style={{ textDecorationLine: 'underline' }}>Lihat rotinya</T>
      </Pressable>
    </View>
  );
}

function Nav({ role }: { role?: Role }) {
  const path = usePathname();
  const router = useRouter();
  const wide = useWide();
  const tight = useWindowDimensions().width < 360;
  const evening = useEvening();
  const { account } = useAccount();
  if (!role) return null;
  const items: Tab[] = [...tabs[role].filter((t) => wide || !t.phoneUnder), { href: '/', label: account ? 'Akun' : wide ? 'Ganti peran' : 'Peran' }];
  return (
    <View role="navigation" accessibilityLabel="Menu" style={[s.nav, !wide && s.navPhone]}>
      {items.map((tab) => {
        const current = tab.href === path || !!tab.also?.includes(path) || (tab.href === '/pembeli/pesanan' && path.startsWith(tab.href))
          || (!wide && tabs[role].some((t) => t.phoneUnder === tab.href && t.href === path));
        const waiting = current ? 0
          : tab.href === '/pemilik' ? evening.waitingForOwner
          : tab.href === '/pembeli' && evening.newOffer ? 1 : 0;
        return (
          <Pressable
            key={tab.href}
            role="link"
            aria-current={current ? 'page' : undefined}
            onPress={() => router.replace(tab.href)}
            style={[s.tab, !wide && { paddingHorizontal: tight ? 3 : 6 }]}
          >
            {({ hovered }: { hovered?: boolean }) => (
              <>
                <T kind="strong" size={wide ? 16 : tight ? 14 : 15} color={hovered ? colors.red : colors.ink}>
                  {(!wide && tab.phoneLabel) || tab.label}{waiting ? ` (${waiting})` : ''}
                </T>
                {current && <Ink name="underline" color={colors.red} width={0} height={9} style={s.underline} />}
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wide: { flex: 1, flexDirection: 'row', backgroundColor: colors.white },
  wall: { width: 372, backgroundColor: colors.yellow, overflow: 'hidden', padding: 30 },
  wallFace: { position: 'absolute', alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 76, paddingHorizontal: 40 },
  desk: { gap: 32, paddingHorizontal: 40, paddingTop: 16, paddingBottom: 48, maxWidth: 1080 },
  deskRoomy: { flexDirection: 'row', alignItems: 'flex-start', gap: 48 },
  work: { gap: 26 },
  phone: { flex: 1, backgroundColor: colors.white },
  header: { backgroundColor: colors.yellow, paddingHorizontal: 20, zIndex: 1 },
  clipped: { overflow: 'hidden' },
  speech: { width: '55%', maxWidth: 320, zIndex: 1 },
  headerFace: { position: 'absolute', right: 4 },
  sheet: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, width: '100%', maxWidth: 600, alignSelf: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { paddingHorizontal: 20, paddingVertical: 8, width: '100%', maxWidth: 600, alignSelf: 'center' },
  notice: { backgroundColor: colors.pink, padding: 14, gap: 4 },
  nav: { flexDirection: 'row' },
  navPhone: { justifyContent: 'space-between', paddingHorizontal: 14, width: '100%', maxWidth: 600, alignSelf: 'center' },
  tab: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  underline: { position: 'absolute', left: 4, right: 4, bottom: 3, width: 'auto' },
});
