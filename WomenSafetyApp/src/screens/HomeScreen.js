import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Linking } from 'react-native';
import Button from '../components/Button';
import CountdownModal from '../components/CountdownModal';
import { colors } from '../theme';
import { logout } from '../services/auth';
import {
  createSOSEvent, getBestLocation, prepareEmergencySMS, openPreparedEmergencySMS,
} from '../services/emergencyResponse';

export default function HomeScreen({ navigation }) {
  const [busy, setBusy] = useState(false);
  const [countdownVisible, setCountdownVisible] = useState(false);
  const [preparedSMS, setPreparedSMS] = useState(null);
  const [preparing, setPreparing] = useState(false);

  async function openSOSCountdown() {
    if (busy || preparing) return;
    setPreparing(true);
    setPreparedSMS(null);
    try {
      const location = await getBestLocation();
      const prepared = await prepareEmergencySMS({
        triggerType: 'MANUAL',
        message: 'Emergency SOS alert (Manual trigger)',
        location,
      });
      setPreparedSMS({ ...prepared, location });
      setCountdownVisible(true);
    } catch (error) {
      Alert.alert('Preparation failed', error.message || 'Could not prepare emergency contacts.');
    } finally { setPreparing(false); }
  }

  function cancelSOSCountdown() {
    if (busy) return;
    setCountdownVisible(false);
    setPreparedSMS(null);
  }

  async function dispatchManualSOS() {
    if (busy || !preparedSMS) return;
    setBusy(true);
    const smsPromise = openPreparedEmergencySMS(preparedSMS);
    setCountdownVisible(false);
    try {
      await createSOSEvent({
        triggerType: 'MANUAL',
        message: 'Emergency SOS alert (Manual trigger)',
        location: preparedSMS.location,
      });
      let smsResult;
      try { smsResult = await smsPromise; }
      catch (error) { smsResult = { opened: false, reason: error.message || 'SMS_COMPOSER_FAILED' }; }
      if (smsResult.opened) {
        Alert.alert('SOS Recorded', `Your SOS was recorded. SMS composer opened for ${smsResult.recipientCount} contact(s). Review the message and tap Send.`);
      } else if (smsResult.reason === 'NO_CONTACTS') {
        Alert.alert('SOS Recorded', 'Your SOS was recorded, but no emergency contacts were found. Please add contacts.');
      } else {
        Alert.alert('SOS Recorded', `Your SOS was recorded, but the SMS composer could not open. Reason: ${smsResult.reason || 'Unknown error'}`);
      }
    } catch (error) {
      try { await smsPromise; } catch (_) {}
      Alert.alert('SOS could not be recorded', error.message || 'Please try again.');
    } finally { setBusy(false); setPreparedSMS(null); }
  }

  async function openNearbyPoliceStations() {
    const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=police+stations+near+me';
    try {
      await Linking.openURL(mapsUrl);
    } catch (error) {
      Alert.alert('Unable to open Google Maps', 'Please check that a browser or Google Maps is available on your device.');
    }
  }

  async function signOut() {
    await logout();
    navigation.replace('Login');
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.eyebrow}>SAFEHER</Text>
          <Text style={styles.welcome}>You are not alone.</Text>
        </View>
        <View style={styles.sparkle}><Text style={styles.sparkleText}>✦</Text></View>
      </View>

      <View style={styles.hero}>
        <Text style={styles.eyebrowGold}>YOUR SAFETY COMPANION</Text>
        <Text style={styles.heroTitle}>Stay aware.{"\n"}Stay protected.</Text>
        <Text style={styles.heroText}>Your personal safety tools, emergency support and trusted contacts are all in one place.</Text>
      </View>

      <View style={styles.sosCard}>
        <View style={styles.sosLabelRow}>
          <View style={styles.alertIcon}><Text style={styles.alertIconText}>!</Text></View>
          <Text style={styles.sosEyebrow}>EMERGENCY SUPPORT</Text>
        </View>
        <Text style={styles.sosTitle}>Need immediate help?</Text>
        <Text style={styles.sosText}>Activate SOS to prepare your emergency alert and location. You can review the message before sending it.</Text>
        <Button title={preparing ? 'Preparing SOS...' : 'SEND SOS'} danger onPress={openSOSCountdown} busy={busy || preparing} />
        <Text style={styles.sosFoot}>Emergency action • Your contacts and location</Text>
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.section}>Your Safety Tools</Text>
        <Text style={styles.explore}>EXPLORE</Text>
      </View>

      <View style={styles.tile}>
        <View style={styles.tileTop}><Text style={styles.tileIcon}>▦</Text><Text style={styles.tileNumber}>01</Text></View>
        <Text style={styles.tileTitle}>Safety Dashboard</Text>
        <Text style={styles.tileText}>View your safety overview, alert activity and emergency readiness.</Text>
        <Button title="Open dashboard" outline onPress={() => navigation.navigate('Dashboard')} />
      </View>

      <View style={styles.tile}>
        <View style={styles.tileTop}><Text style={styles.tileIcon}>♡</Text><Text style={styles.tileNumber}>02</Text></View>
        <Text style={styles.tileTitle}>Emergency Contacts</Text>
        <Text style={styles.tileText}>Keep your trusted people close when you need support.</Text>
        <Button title="Manage contacts" outline onPress={() => navigation.navigate('Contacts')} />
      </View>

      <View style={styles.tile}>
        <View style={styles.tileTop}><Text style={styles.tileIcon}>✧</Text><Text style={styles.tileNumber}>03</Text></View>
        <Text style={styles.tileTitle}>MCED Monitoring</Text>
        <Text style={styles.tileText}>Multisensor Contextual Emergency Detection for possible impact and fall events.</Text>
        <Button title="Open MCED" outline onPress={() => navigation.navigate('MCED')} />
      </View>

      <View style={styles.tile}>
        <View style={styles.tileTop}><Text style={styles.tileIcon}>⌖</Text><Text style={styles.tileNumber}>04</Text></View>
        <Text style={styles.tileTitle}>Nearby Police Stations</Text>
        <Text style={styles.tileText}>Find police stations around your current location using Google Maps.</Text>
        <Button title="Find nearby police stations" outline onPress={openNearbyPoliceStations} />
      </View>
      <Button title="Log out" outline onPress={signOut} />
      <CountdownModal
        visible={countdownVisible}
        seconds={10}
        title="Manual SOS Countdown"
        subtitle="Tap Send SOS Now to record your alert and open the SMS composer."
        sending={busy}
        onCancel={cancelSOSCountdown}
        onConfirm={dispatchManualSOS}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, width: '100%', maxWidth: 960, alignSelf: 'center', padding: 22, backgroundColor: colors.navy },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 },
  eyebrow: { color: colors.gold, fontSize: 12, fontWeight: '800', letterSpacing: 3, marginBottom: 8 },
  welcome: { color: colors.white, fontSize: 24, fontWeight: '800' },
  sparkle: { width: 52, height: 52, borderRadius: 15, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.charcoal, alignItems: 'center', justifyContent: 'center' },
  sparkleText: { color: colors.gold, fontSize: 28 },
  hero: { backgroundColor: colors.charcoal, borderWidth: 1, borderColor: '#6E5722', borderRadius: 24, padding: 25, marginBottom: 24 },
  eyebrowGold: { color: colors.gold, fontSize: 11, fontWeight: '800', letterSpacing: 2, marginBottom: 18 },
  heroTitle: { color: colors.white, fontSize: 30, lineHeight: 40, fontWeight: '800' },
  heroText: { color: '#D8D0BF', fontSize: 14, lineHeight: 22, marginTop: 12 },
  sosCard: { backgroundColor: colors.pale, borderWidth: 1.5, borderColor: colors.red, borderRadius: 22, padding: 22, marginBottom: 30 },
  sosLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  alertIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FCE5E7', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  alertIconText: { color: colors.red, fontSize: 23, fontWeight: '800' },
  sosEyebrow: { color: colors.red, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  sosTitle: { color: colors.navy, fontSize: 22, fontWeight: '800' },
  sosText: { color: colors.muted, fontSize: 13, lineHeight: 21, marginTop: 8, marginBottom: 12 },
  sosFoot: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 8, fontWeight: '600' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  section: { color: colors.white, fontSize: 20, fontWeight: '800' },
  explore: { color: colors.gold, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  tile: { backgroundColor: colors.pale, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 20, marginBottom: 14 },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  tileIcon: { color: colors.mutedGold, fontSize: 22, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.lavender, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5 },
  tileNumber: { color: colors.mutedGold, fontSize: 12, fontWeight: '800' },
  tileTitle: { color: colors.navy, fontSize: 19, fontWeight: '800' },
  tileText: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 6, marginBottom: 8 },
});
