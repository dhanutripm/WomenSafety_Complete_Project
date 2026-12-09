import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, ScrollView } from 'react-native';
import Field from '../components/Field';
import Button from '../components/Button';
import { login, register } from '../services/auth';
import { colors } from '../theme';

export default function LoginScreen({ navigation }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email.trim() || !password) return Alert.alert('Missing details', 'Enter your email and password.');
    if (mode === 'register' && (!name.trim() || !phone.trim())) return Alert.alert('Missing details', 'Enter your name and phone number.');
    setBusy(true);
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register(name.trim(), email.trim(), phone.trim(), password);
      navigation.replace('Home');
    } catch (e) { Alert.alert('Unable to continue', e.message); }
    finally { setBusy(false); }
  }

  return <ScrollView contentContainerStyle={styles.page}>
    <Text style={styles.logo}>SafeHer</Text>
    <Text style={styles.tag}>Your safety. Your support. Always.</Text>
    <View style={styles.card}>
      <Text style={styles.heading}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</Text>
      {mode === 'register' && <>
        <Field label="Full name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
        <Field label="Phone number" value={phone} onChangeText={setPhone} placeholder="Phone number" keyboardType="phone-pad" />
      </>}
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry autoCapitalize="none" />
      <Button title={mode === 'login' ? 'Log in' : 'Create account'} onPress={submit} busy={busy} />
      <Text style={styles.switch} onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New to SafeHer? Create an account' : 'Already registered? Log in'}
      </Text>
    </View>
    <Text style={styles.note}>For emergency use, also contact local emergency services. This app is a support tool and does not replace them.</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', padding: 22, backgroundColor: colors.pale },
  logo: { fontSize: 40, fontWeight: '800', color: colors.navy, textAlign: 'center', letterSpacing: 0.5 },
  tag: { textAlign: 'center', color: colors.muted, marginBottom: 25, fontSize: 13 },
  card: { backgroundColor: colors.white, padding: 22, borderRadius: 20, elevation: 3, borderWidth: 1, borderColor: colors.border },
  heading: { fontSize: 23, color: colors.navy, fontWeight: '700', marginBottom: 18 },
  switch: { textAlign: 'center', color: colors.blue, marginTop: 14, fontWeight: '600' },
  note: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 22, lineHeight: 18 }
});
