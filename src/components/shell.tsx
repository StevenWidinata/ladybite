import { Redirect, useFocusEffect, usePathname, useRouter, type Href } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SHOP } from '@/features/evening/evening';
import { retryShop, useAccount, useEvening } from '@/features/evening/use-evening';
import { colors, radius } from '@/theme/tokens';
import { useRoomy, useWide } from '@/theme/use-wide';

import { ClosingTime } from './closing-time';
import { Icon, type IconName } from './icon';
import { KumHead, type Face } from './kum';
import { Note } from './layout';
import { T } from './text';
import { Toast } from './toast';

export type Role = 'pemilik' | 'staf' | 'pembeli';
/** The owner can also stand in for staff. */
export const mayOpen = (mine: Role, role: Role) => mine === role || (mine === 'pemilik' && role === 'staf');
const openTo: Record<Role, string> = { pemilik: 'pemilik', staf: 'staf dan pemilik', pembeli: 'pembeli' };

type Tab = {
  href: Href & string;
  label: string;
  icon: IconName;
  also?: string[];
  /** On phones this page hides behind the tab with this address. */
  phoneUnder?: string;
  phoneLabel?: string;
};

const tabs: Record<Role, Tab[]> = {
  pemilik: [
    { href: '/pemilik', label: 'Malam ini', icon: 'tonight', also: ['/pemilik/ubah', '/pemilik/tolak'] },
    { href: '/pemilik/catatan', label: 'Catatan', icon: 'notes' },
    { href: '/pemilik/dampak', label: 'Dampak', icon: 'impact' },
    { href: '/pemilik/aturan', label: 'Aturan', phoneLabel: 'Toko', icon: 'shop' },
    { href: '/pemilik/roti', label: 'Roti', icon: 'bread', phoneUnder: '/pemilik/aturan' },
  ],
  staf: [
    { href: '/staf', label: 'Hitung', icon: 'camera' },
    { href: '/staf/ambil', label: 'Pengambilan', icon: 'ticket' },
  ],
  pembeli: [
    { href: '/pembeli', label: 'Roti murah', icon: 'bread' },
    { href: '/pembeli/pesanan', label: 'Pesanan', icon: 'bag' },
  ],
};

type Props = {
  role?: Role;
  /** The heading of the screen. With a face, that character says it. */
  title: string;
  /** Only when a character has something to say: the AI's answer, a problem, a good ending. */
  face?: Face;
  /** The decision. Always in reach at the bottom. */
  actions?: ReactNode;
  /** Extra context that only a wide screen has room for. */
  side?: ReactNode;
  children?: ReactNode;
};

export function Shell({ role, title, face, actions, side, children }: Props) {
  const wide = useWide();
  const roomy = useRoomy();
  const insets = useSafeAreaInsets();
  const { account } = useAccount();
  // Buyers choose bread, the shop works against the clock. So they do not look the same.
  const warm = role !== 'pemilik' && role !== 'staf';

  // Only for convenience. The server refuses the other roles anyway.
  if (account && role && !mayOpen(account.role, role)) return <WrongRole mine={account.role} role={role} />;

  const heading = face ? (
    <View style={s.speech}>
      <KumHead face={face} />
      <T kind="heading" role="heading" aria-level={1} style={{ flex: 1 }}>{title}</T>
    </View>
  ) : <T kind={warm ? 'brand' : 'title'} role="heading" aria-level={1}>{title}</T>;

  return (
    <View style={[s.app, warm && { backgroundColor: colors.cream }, wide && { flexDirection: 'row' }]}>
      {wide ? <SideMenu role={role} /> : (
        <View style={[s.top, { paddingTop: insets.top + 10 }]}>{!role && <Brand />}<ClosingTime /><RoleSwitch role={role} /></View>
      )}
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.page, wide && s.desk, wide && roomy && !!side && s.deskRoomy]}>
            <View role="main" style={[s.work, wide && roomy && !!side && { flex: 1 }]}>
              <DemoNotice role={role} />
              {heading}
              <ConnectionNotice />
              <OfferNotice role={role} />
              {children}
            </View>
            {wide && side && <View style={[s.work, roomy && { width: 340 }]}>{side}</View>}
          </ScrollView>
          <Toast />
        </View>
        {actions && <View style={s.bar}><View style={[s.actions, wide && s.deskActions]}>{actions}</View></View>}
      </View>
      {!wide && role && <TabBar role={role} bottom={insets.bottom} />}
    </View>
  );
}

const Brand = () => <T kind="brand" style={s.brand}>Ladybite</T>;

/** Sends an account back to its own pages and says why. */
function WrongRole({ mine, role }: { mine: Role; role: Role }) {
  const evening = useEvening();
  useFocusEffect(useCallback(() => evening.say(`Halaman ini khusus ${openTo[role]}`), [evening, role]));
  return <Redirect href={`/${mine}`} />;
}

/** The demo looks like the real shop, but the shop never sees an order made here. */
function DemoNotice({ role }: { role?: Role }) {
  const router = useRouter();
  const path = usePathname();
  const { account, unreachable } = useAccount();
  if (!role || account) return null;
  return (
    <View style={s.demo}>
      <T kind="label" color={colors.amberText} style={{ flex: 1, paddingVertical: 8 }}>
        {unreachable ? 'Tidak tersambung, ini mode demo' : 'Demo, pesanan tidak sampai ke toko'}
      </T>
      {/* Only on the first page of a role. Leaving another page would lose what was filled in there. */}
      {path === `/${role}` && (
        <Pressable role="button" hitSlop={6} onPress={unreachable ? retryShop : () => router.replace('/masuk')} style={({ pressed }) => [{ paddingHorizontal: 16, paddingVertical: 8 }, pressed && { opacity: 0.6 }]}>
          <T kind="label" color={colors.leafDark}>{unreachable ? 'Coba lagi' : 'Masuk'}</T>
        </Pressable>
      )}
    </View>
  );
}

function ConnectionNotice() {
  const { offline } = useAccount();
  return (
    <View role="status" aria-live="polite" style={!offline && { display: 'none' }}>
      {offline && <Note tone="look" title="Sambungan terputus"><T>Yang terlihat di sini mungkin sudah berubah. Kami coba sambungkan lagi.</T></Note>}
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
      <Pressable role="link" onPress={() => router.replace('/pembeli')} style={({ pressed }) => pressed && { opacity: 0.7 }}>
        <Note tone="good" title="Ada roti murah baru">
          <T>{evening.offerAlert?.body}</T>
          <T kind="strong" color={colors.leafDark}>Lihat rotinya</T>
        </Note>
      </Pressable>
    </View>
  );
}

function useTabs(role: Role) {
  const path = usePathname();
  const wide = useWide();
  const evening = useEvening();
  return tabs[role].filter((t) => wide || !t.phoneUnder).map((tab) => {
    const current = tab.href === path || !!tab.also?.includes(path) || (tab.href === '/pembeli/pesanan' && path.startsWith(tab.href))
      || (!wide && tabs[role].some((t) => t.phoneUnder === tab.href && t.href === path));
    const waiting = current ? 0
      : tab.href === '/pemilik' ? evening.waitingForOwner
      : tab.href === '/pembeli' && evening.newOffer ? 1 : 0;
    return { ...tab, label: (!wide && tab.phoneLabel) || tab.label, current, waiting };
  });
}

type Item = ReturnType<typeof useTabs>[number];
type State = { hovered?: boolean; pressed: boolean };

const Waiting = ({ n }: { n: number }) => (n ? <View style={s.badge}><T kind="label" color={colors.white} style={{ fontSize: 12, lineHeight: 18 }}>{n}</T></View> : null);

function TabBar({ role, bottom }: { role: Role; bottom: number }) {
  const router = useRouter();
  return (
    <View role="navigation" accessibilityLabel="Menu" style={[s.tabs, { paddingBottom: Math.max(bottom, 6) }]}>
      {useTabs(role).map((tab: Item) => (
        <Pressable
          key={tab.href}
          role="link"
          accessibilityLabel={`${tab.label}${tab.waiting ? ` (${tab.waiting})` : ''}`}
          aria-current={tab.current ? 'page' : undefined}
          onPress={() => router.replace(tab.href)}
          style={s.tab}
        >
          {({ pressed }: State) => (
            <>
              <View style={[s.pill, tab.current && { backgroundColor: colors.leafSoft }, pressed && !tab.current && { backgroundColor: colors.soft }]}>
                <Icon name={tab.icon} color={tab.current ? colors.leafDark : colors.muted} />
                <View style={s.onPill}><Waiting n={tab.waiting} /></View>
              </View>
              <T kind="label" numberOfLines={1} color={tab.current ? colors.leafDark : colors.muted}>{tab.label}</T>
            </>
          )}
        </Pressable>
      ))}
    </View>
  );
}

function RoleSwitch({ role }: { role?: Role }) {
  const router = useRouter();
  const { account } = useAccount();
  if (!role) return null;
  return (
    <Pressable role="link" onPress={() => router.replace('/')} style={({ hovered, pressed }: State) => [s.switch, (hovered || pressed) && { backgroundColor: colors.softDark }]}>
      <Icon name="user" size={20} />
      <T kind="label">{account ? 'Akun' : 'Ganti peran'}</T>
    </Pressable>
  );
}

function SideMenu({ role }: { role?: Role }) {
  return (
    <View style={s.side}>
      <View style={{ gap: 2 }}>
        <Brand />
        <T kind="small">{SHOP}</T>
      </View>
      <View style={{ flexDirection: 'row' }}><ClosingTime /></View>
      {role && <SideTabs role={role} />}
      <View style={{ marginTop: 'auto', alignItems: 'flex-start' }}><RoleSwitch role={role} /></View>
    </View>
  );
}

function SideTabs({ role }: { role: Role }) {
  const router = useRouter();
  return (
    <View role="navigation" accessibilityLabel="Menu" style={{ gap: 4, marginHorizontal: -8 }}>
      {useTabs(role).map((tab: Item) => (
        <Pressable
          key={tab.href}
          role="link"
          accessibilityLabel={`${tab.label}${tab.waiting ? ` (${tab.waiting})` : ''}`}
          aria-current={tab.current ? 'page' : undefined}
          onPress={() => router.replace(tab.href)}
          style={({ hovered, pressed }: State) => [s.sideTab, (hovered || pressed) && { backgroundColor: colors.soft }, tab.current && { backgroundColor: colors.leafSoft }]}
        >
          <Icon name={tab.icon} size={22} color={tab.current ? colors.leafDark : colors.muted} />
          <T kind="strong" color={tab.current ? colors.leafDark : colors.ink} style={{ flex: 1 }}>{tab.label}</T>
          <Waiting n={tab.waiting} />
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.page },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingBottom: 8, minHeight: 60, width: '100%', maxWidth: 640, alignSelf: 'center' },
  brand: { fontSize: 26, lineHeight: 32 },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.control, backgroundColor: colors.soft },
  page: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, width: '100%', maxWidth: 640, alignSelf: 'center' },
  desk: { paddingHorizontal: 32, paddingTop: 32, paddingBottom: 48, gap: 32, maxWidth: 744 },
  deskRoomy: { flexDirection: 'row', alignItems: 'flex-start', gap: 40, maxWidth: 1084 },
  work: { gap: 24 },
  demo: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, borderRadius: radius.control, backgroundColor: colors.amberSoft },
  speech: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bar: { backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, width: '100%', maxWidth: 640, alignSelf: 'center' },
  deskActions: { paddingHorizontal: 32, maxWidth: 1084 },
  tabs: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line, paddingTop: 6, paddingHorizontal: 4 },
  tab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pill: { paddingHorizontal: 18, paddingVertical: 3, borderRadius: 15 },
  onPill: { position: 'absolute', right: 6, top: -4 },
  badge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: colors.amberText, alignItems: 'center' },
  side: { width: 248, backgroundColor: colors.white, borderRightWidth: 1, borderColor: colors.line, padding: 24, gap: 24 },
  sideTab: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, borderRadius: radius.control },
});
