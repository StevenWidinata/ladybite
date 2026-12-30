import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { accountErrors, PASSWORD_MIN, type AccountErrors, type AuthProblem } from '@/features/auth/auth';
import { authClient } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

import { Button, Check, Field } from './controls';
import { Shell } from './shell';
import { T } from './text';

const problems: Record<AuthProblem, string> = {
  wrong: 'Email atau kata sandinya tidak cocok.',
  taken: 'Email ini sudah punya akun. Coba masuk saja.',
  weak: 'Kata sandinya terlalu mudah ditebak. Coba yang lebih panjang.',
  confirm: 'Cek emailmu dan buka tautan di dalamnya, lalu masuk di sini.',
  limit: 'Terlalu sering dicoba. Tunggu beberapa menit, ya.',
  offline: 'Server tidak bisa dihubungi. Cek internetmu, lalu coba lagi.',
};

/** Signing in, or making a buyer account. */
export function AccountForm({ isNew }: { isNew?: boolean }) {
  const router = useRouter();
  const wide = useWide();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<AccountErrors>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const nameField = useRef<TextInputInstance>(null);
  const emailField = useRef<TextInputInstance>(null);
  const passwordField = useRef<TextInputInstance>(null);

  const submit = async () => {
    if (busy) return;
    const found = accountErrors({ ...(isNew && { name }), email, password });
    setErrors(found);
    setProblem('');
    const first = found.name ? nameField : found.email ? emailField : found.password ? passwordField : null;
    if (first) return first.current?.focus();
    if (!authClient) return setProblem('Akun belum bisa dipakai. Coba tanpa akun dulu, ya.');
    setBusy(true);
    try {
      const answer = isNew
        ? await authClient.signUp(name.trim(), email.trim(), password)
        : await authClient.signIn(email.trim(), password);
      if ('problem' in answer) return setProblem(problems[answer.problem]);
      router.replace(`/${answer.role}`);
    } catch {
      setProblem(problems.offline);
    } finally {
      setBusy(false);
    }
  };

  const action = isNew ? 'Buat akun' : 'Masuk';
  return (
    <Shell
      face={isNew ? 'dek' : 'bu'}
      say={isNew ? 'Kenalan dulu, yuk.' : 'Siapa yang datang?'}
      compact
      actions={
        <>
          <Button label={busy ? 'Sebentar…' : action} onPress={submit} style={wide ? { minWidth: 220 } : { flex: 1 }} />
          <Button kind="quiet" label="Kembali" onPress={() => router.replace('/')} />
        </>
      }
    >
      <View style={{ gap: 16, maxWidth: 440 }}>
        {!authClient && (
          <View style={{ backgroundColor: colors.soft, padding: 14, gap: 4 }}>
            <T kind="strong">Akun belum aktif</T>
            <T>Server akunnya belum terpasang, jadi yang kamu ketik di sini tidak dikirim atau disimpan. Kembali untuk mencoba tanpa akun.</T>
          </View>
        )}
        {isNew && (
          <Field
            ref={nameField} label="Nama" value={name} onChangeText={setName} error={errors.name}
            maxLength={40} autoComplete="name" returnKeyType="next" onSubmitEditing={() => emailField.current?.focus()}
          />
        )}
        <Field
          ref={emailField} label="Email" value={email} onChangeText={setEmail} error={errors.email}
          maxLength={254} autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect={false} spellCheck={false}
          returnKeyType="next" onSubmitEditing={() => passwordField.current?.focus()}
        />
        <View style={{ gap: 4 }}>
          <Field
            ref={passwordField} label="Kata sandi" value={password} onChangeText={setPassword} error={errors.password}
            maxLength={72} autoComplete={isNew ? 'new-password' : 'current-password'} secureTextEntry={!visible}
            autoCapitalize="none" autoCorrect={false} spellCheck={false} returnKeyType="go" onSubmitEditing={submit}
          />
          {isNew && !errors.password && <T kind="small">Minimal {PASSWORD_MIN} karakter</T>}
          <Check label="Lihat kata sandi" checked={visible} onPress={() => setVisible(!visible)} />
        </View>
        {!!problem && <T role="alert" kind="strong" color={colors.redDark}>{problem}</T>}
        <T color={colors.muted}>
          {isNew ? 'Akun ini untuk pembeli. Akun staf dan pemilik dibuatkan oleh toko.' : 'Staf dan pemilik memakai akun yang dibuatkan toko.'}
        </T>
        <Button
          kind="pale"
          label={isNew ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
          onPress={() => router.replace(isNew ? '/masuk' : '/daftar')}
          style={{ alignSelf: 'flex-start' }}
        />
      </View>
    </Shell>
  );
}
