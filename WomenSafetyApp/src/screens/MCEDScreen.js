import React, { useState } from 'react';
import { View, Text, Switch, StyleSheet, Platform, ScrollView } from 'react-native';
import Button from '../components/Button';
import { colors } from '../theme';
import { useAutoEmergencySensors } from '../services/useAutoEmergencySensors';
import { triggerAutomaticSOS, prepareEmergencySMS, openPreparedEmergencySMS } from '../services/emergencyResponse';

export default function MCEDScreen() {
  const [autoMonitoring, setAutoMonitoring] = useState(true);
  const [statusText, setStatusText] = useState('Tap Enable Motion Sensors to start MCED.');
  const [preparedSMS, setPreparedSMS] = useState(null);
  const [smsOpening, setSmsOpening] = useState(false);

  const handleSendSMS = async () => {
    if (!preparedSMS || smsOpening) return;
    try {
      setSmsOpening(true);
      setStatusText('Opening emergency SMS composer...');
      const result = await openPreparedEmergencySMS(preparedSMS);
      setStatusText(result.opened
        ? `SMS composer opened for ${result.recipientCount} contact(s). Review the message and tap Send.`
        : `Could not open SMS composer: ${result.reason || 'Unknown error'}`);
    } catch (error) {
      setStatusText(`SMS Error: ${error?.message || String(error)}`);
    } finally { setSmsOpening(false); }
  };

  const { requestSensorPermission } = useAutoEmergencySensors({
    enabled: autoMonitoring,
    onStatusChange: setStatusText,
    onEmergencyDetected: async ({ latitude, longitude, magnitude, gyro }) => {
      try {
        setPreparedSMS(null);
        setStatusText('Possible emergency detected. Recording SOS...');
        const res = await triggerAutomaticSOS({
          latitude, longitude,
          message: 'EMERGENCY ALERT! Sudden motion/impact followed by stillness detected.',
          activity: 'MOTION_IMPACT_STILLNESS',
          riskScore: 0.95,
          reasons: [
            `Acceleration spike: ${magnitude.toFixed(2)}g`,
            `Gyroscope peak: ${gyro.toFixed(2)} rad/s`,
            'Followed by stillness',
          ],
        });
        const prepared = await prepareEmergencySMS(res.smsDetails);
        setPreparedSMS(prepared);
        setStatusText(prepared.recipientCount === 0
          ? 'SOS recorded, but no emergency contacts were found. Please add emergency contacts.'
          : `Automatic SOS event recorded. Event ID: ${res?.eventId || 'Recorded'}. Emergency SMS is ready.`);
      } catch (error) {
        setStatusText(`SOS Error: ${error?.message || String(error)}`);
      }
    },
  });

  return (
    <View style={styles.page}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
      >
      <Text style={styles.eyebrow}>SAFEHER</Text>
      <Text style={styles.title}>Automatic Motion &amp; Fall Detection</Text>
      <Text style={styles.description}>SafeHer uses your phone's motion sensors to look for a possible impact followed by stillness.</Text>

      <View style={styles.infoCard}>
        <Text style={styles.sparkle}>✦</Text>
        <Text style={styles.infoTitle}>Multisensor Contextual Emergency Detection</Text>
        <Text style={styles.infoText}>MCED monitors motion patterns to identify possible emergency situations and help initiate an SOS response.</Text>
      </View>

      <Button title="Enable Motion Sensors" onPress={requestSensorPermission} />

      <View style={styles.monitorCard}>
        <View style={styles.monitorCopy}>
          <Text style={styles.monitorTitle}>Automatic Monitoring</Text>
          <Text style={styles.monitorHint}>Turn motion monitoring on or off</Text>
        </View>
        <Switch
          value={autoMonitoring}
          onValueChange={setAutoMonitoring}
          trackColor={{ false: '#D8D2C5', true: colors.gold }}
          thumbColor={autoMonitoring ? '#009D91' : '#F5F5F5'}
        />
      </View>

      <View style={styles.statusCard}>
        <View style={styles.statusHeading}>
          <View style={styles.statusDot} />
          <Text style={styles.statusTitle}>Monitoring Status</Text>
        </View>
        <Text style={styles.status}>{statusText}</Text>
        {preparedSMS && preparedSMS.recipientCount > 0 && (
          <View style={styles.smsArea}>
            <Text style={styles.smsTitle}>Emergency SMS ready</Text>
            <Text style={styles.smsText}>Your SOS event and location have been recorded. Use the Send Emergency SMS button at the bottom of the screen.</Text>
          </View>
        )}
      </View>

      <View style={styles.note}>
        <Text style={styles.noteTitle}>Important</Text>
        <Text style={styles.noteText}>
          {Platform.OS === 'web'
            ? 'Keep this page open while monitoring. Android Chrome may require you to tap Send Emergency SMS before opening the messaging app.'
            : 'Keep the app open while monitoring. Review the SMS and tap Send to notify your contacts.'}
        </Text>
      </View>
      </ScrollView>
      {preparedSMS && preparedSMS.recipientCount > 0 && (
        <View style={styles.stickySmsBar}>
          <Text style={styles.stickySmsHint}>Emergency alert ready to send</Text>
          <Button
            title={smsOpening ? 'Opening SMS...' : 'Send Emergency SMS'}
            onPress={handleSendSMS}
            disabled={smsOpening}
            danger
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', backgroundColor: colors.pale },
  scroll: { flex: 1, width: '100%' },
  scrollContent: { padding: 22, paddingBottom: 36, flexGrow: 1 },
  eyebrow: { color: colors.mutedGold, fontSize: 11, fontWeight: '800', letterSpacing: 3, marginBottom: 10 },
  title: { fontSize: 24, fontWeight: '800', color: colors.navy, marginBottom: 10 },
  description: { fontSize: 13, color: colors.muted, lineHeight: 21, marginBottom: 22 },
  infoCard: { backgroundColor: colors.navy, borderWidth: 1, borderColor: colors.gold, borderRadius: 20, padding: 20, marginBottom: 18 },
  sparkle: { color: '#E7C45C', fontSize: 26, marginBottom: 8 },
  infoTitle: { color: colors.lavender, fontWeight: '800', fontSize: 15, marginBottom: 9 },
  infoText: { color: colors.pale, fontSize: 12, lineHeight: 20 },
  monitorCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 18, marginTop: 2, marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monitorCopy: { flex: 1 },
  monitorTitle: { color: colors.navy, fontSize: 15, fontWeight: '800' },
  monitorHint: { color: colors.muted, fontSize: 11, marginTop: 5 },
  statusCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 18, marginBottom: 18 },
  statusHeading: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  statusDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.green, marginRight: 10 },
  statusTitle: { color: colors.navy, fontSize: 14, fontWeight: '800' },
  status: { color: colors.muted, fontSize: 13, lineHeight: 21 },
  note: { backgroundColor: colors.lavender, borderRadius: 14, padding: 16 },
  noteTitle: { color: colors.navy, fontSize: 12, fontWeight: '800', marginBottom: 6 },
  noteText: { color: '#62563D', fontSize: 11, lineHeight: 18 },
  smsArea: { marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
  smsTitle: { color: colors.red, fontWeight: '800', fontSize: 14, marginBottom: 6 },
  smsText: { color: colors.muted, fontSize: 12, lineHeight: 19, marginBottom: 8 },
  stickySmsBar: {
    width: '100%',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'web' ? 12 : 18,
    backgroundColor: colors.pale,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  stickySmsHint: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 7,
  },
});
