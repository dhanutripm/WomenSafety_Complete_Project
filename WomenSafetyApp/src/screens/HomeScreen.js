
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import Button from '../components/Button';
import CountdownModal from '../components/CountdownModal';
import { colors } from '../theme';
import { logout } from '../services/auth';

import {
  createSOSEvent,
  getBestLocation,
  prepareEmergencySMS,
  openPreparedEmergencySMS,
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
      Alert.alert(
        'Preparation failed',
        error.message || 'Could not prepare emergency contacts.'
      );
    } finally {
      setPreparing(false);
    }
  }

  function cancelSOSCountdown() {
    if (busy) return;
    setCountdownVisible(false);
    setPreparedSMS(null);
  }

  async function dispatchManualSOS() {
    if (busy || !preparedSMS) return;

    setBusy(true);

    // Open SMS directly from the user's confirmation tap.
    const smsPromise = openPreparedEmergencySMS(preparedSMS);

    setCountdownVisible(false);

    try {
      const res = await createSOSEvent({
        triggerType: 'MANUAL',
        message: 'Emergency SOS alert (Manual trigger)',
        location: preparedSMS.location,
      });

      let smsResult;

      try {
        smsResult = await smsPromise;
      } catch (error) {
        smsResult = {
          opened: false,
          reason: error.message || 'SMS_COMPOSER_FAILED',
        };
      }

      if (smsResult.opened) {
        Alert.alert(
          'SOS Recorded',
          `Your SOS was recorded. SMS composer opened for ${smsResult.recipientCount} contact(s). Review the message and tap Send.`
        );
      } else if (smsResult.reason === 'NO_CONTACTS') {
        Alert.alert(
          'SOS Recorded',
          'Your SOS was recorded, but no emergency contacts were found. Please add contacts.'
        );
      } else {
        Alert.alert(
          'SOS Recorded',
          `Your SOS was recorded, but the SMS composer could not open. Reason: ${smsResult.reason || 'Unknown error'}`
        );
      }
    } catch (error) {
      try {
        await smsPromise;
      } catch (_) {}

      Alert.alert(
        'SOS could not be recorded',
        error.message || 'Please try again.'
      );
    } finally {
      setBusy(false);
      setPreparedSMS(null);
    }
  }

  async function signOut() {
    await logout();
    navigation.replace('Login');
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.brand}>SafeHer</Text>
      <Text style={styles.welcome}>You are not alone.</Text>

      <View style={styles.sosCard}>
        <Text style={styles.sosTitle}>Emergency assistance</Text>
        <Text style={styles.sosText}>
          Tap SOS when you need help. Your contacts and location are prepared
          before the 10-second countdown.
        </Text>

        <Button
          title={preparing ? 'Preparing SOS...' : 'SEND SOS'}
          danger
          onPress={openSOSCountdown}
          busy={busy || preparing}
        />
      </View>

      <Text style={styles.section}>Safety tools</Text>

      <View style={styles.tile}>
        <Text style={styles.tileTitle}>Safety dashboard</Text>
        <Text style={styles.tileText}>
          View alert statistics, past SOS logs, and recorded map locations.
        </Text>
        <Button
          title="Open dashboard"
          outline
          onPress={() => navigation.navigate('Dashboard')}
        />
      </View>

      <View style={styles.tile}>
        <Text style={styles.tileTitle}>Emergency contacts</Text>
        <Text style={styles.tileText}>
          Add and manage people you trust.
        </Text>
        <Button
          title="Manage contacts"
          outline
          onPress={() => navigation.navigate('Contacts')}
        />
      </View>

      <View style={styles.tile}>
        <Text style={styles.tileTitle}>MCED monitoring</Text>
        <Text style={styles.tileText}>
          Multisensor Contextual Emergency Detection. Sensor-based detection
          is a prototype and needs device testing and calibration.
        </Text>
        <Button
          title="Open MCED"
          outline
          onPress={() => navigation.navigate('MCED')}
        />
      </View>

      <View style={styles.tile}>
        <Text style={styles.tileTitle}>Nearby help</Text>
        <Text style={styles.tileText}>
          Use your phone's map application or local emergency services to
          find immediate assistance.
        </Text>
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
  page: {
    padding: 20,
    backgroundColor: colors.pale,
    flexGrow: 1,
  },
  brand: {
    fontSize: 30,
    color: colors.navy,
    fontWeight: '800',
  },
  welcome: {
    color: colors.muted,
    marginBottom: 18,
  },
  sosCard: {
    backgroundColor: '#FCEBED',
    borderRadius: 18,
    padding: 18,
    marginBottom: 22,
  },
  sosTitle: {
    color: colors.red,
    fontWeight: '800',
    fontSize: 20,
  },
  sosText: {
    color: colors.text,
    marginVertical: 9,
    lineHeight: 20,
  },
  section: {
    color: colors.navy,
    fontWeight: '800',
    fontSize: 19,
    marginBottom: 10,
  },
  tile: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  tileTitle: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: '700',
  },
  tileText: {
    color: colors.muted,
    marginTop: 5,
    lineHeight: 19,
  },
});
