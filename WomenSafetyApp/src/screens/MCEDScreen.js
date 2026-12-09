
import React, { useState } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  Button,
  Platform,
  Alert,
} from 'react-native';

import { useAutoEmergencySensors } from '../services/useAutoEmergencySensors';

import {
  triggerAutomaticSOS,
  prepareEmergencySMS,
  openPreparedEmergencySMS,
} from '../services/emergencyResponse';

export default function MCEDScreen() {
  const [autoMonitoring, setAutoMonitoring] = useState(true);
  const [statusText, setStatusText] = useState(
    'Enable motion sensors to start automatic monitoring.'
  );
  const [preparedSMS, setPreparedSMS] = useState(null);
  const [smsOpening, setSmsOpening] = useState(false);

  const handleSendSMS = async () => {
    if (!preparedSMS || smsOpening) return;

    try {
      setSmsOpening(true);
      setStatusText('Opening emergency SMS composer...');

      const result = await openPreparedEmergencySMS(preparedSMS);

      if (result.opened) {
        setStatusText(
          `SMS composer opened for ${result.recipientCount} contact(s). Review the message and tap Send.`
        );
      } else {
        setStatusText(
          `Could not open SMS composer: ${result.reason || 'Unknown error'}`
        );
      }
    } catch (error) {
      setStatusText(
        `SMS Error: ${error?.message || String(error)}`
      );
    } finally {
      setSmsOpening(false);
    }
  };

  const { requestSensorPermission } = useAutoEmergencySensors({
    enabled: autoMonitoring,

    onStatusChange: setStatusText,

    onEmergencyDetected: async ({
      latitude,
      longitude,
      magnitude,
      gyro,
    }) => {
      try {
        setPreparedSMS(null);

        setStatusText('Possible emergency detected. Recording SOS...');

        const res = await triggerAutomaticSOS({
          latitude,
          longitude,
          message:
            'EMERGENCY ALERT! Sudden motion/impact followed by stillness detected.',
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

        setStatusText(
          `Automatic SOS event recorded. Event ID: ${
            res?.eventId || 'Recorded'
          }. Emergency SMS is ready.`
        );

        if (prepared.recipientCount === 0) {
          setStatusText(
            'SOS recorded, but no emergency contacts were found. Please add emergency contacts.'
          );
        }
      } catch (error) {
        setStatusText(
          `SOS Error: ${error?.message || String(error)}`
        );
      }
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Automatic Motion & Fall Detection
      </Text>

      <Text style={styles.description}>
        SafeHer uses your phone's motion sensors to look for a possible
        impact followed by stillness.
      </Text>

      <View style={styles.permissionBox}>
        <Button
          title="Enable Motion Sensors"
          onPress={requestSensorPermission}
          color="#2563EB"
        />
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>Auto-Monitoring</Text>
        <Switch
          value={autoMonitoring}
          onValueChange={setAutoMonitoring}
        />
      </View>

      <View style={styles.statusBox}>
        <Text style={styles.statusTitle}>
          Monitoring status
        </Text>

        <Text style={styles.status}>
          {statusText}
        </Text>
      </View>

      {preparedSMS && preparedSMS.recipientCount > 0 && (
        <View style={styles.smsBox}>
          <Text style={styles.smsTitle}>
            Emergency SMS ready
          </Text>

          <Text style={styles.smsDescription}>
            Your SOS event and location have been recorded. Tap below
            to open your messaging app with your emergency contacts
            and alert message.
          </Text>

          <Button
            title={
              smsOpening
                ? 'Opening SMS...'
                : 'Send Emergency SMS'
            }
            onPress={handleSendSMS}
            disabled={smsOpening}
            color="#DC2626"
          />
        </View>
      )}

      <Text style={styles.note}>
        {Platform.OS === 'web'
          ? 'Keep this page open while monitoring. Android Chrome may require you to tap Send Emergency SMS before opening the messaging app.'
          : 'Keep the app open while monitoring. Review the SMS and tap Send to notify your contacts.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#172554',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 22,
    marginBottom: 24,
  },
  permissionBox: {
    marginBottom: 24,
    borderRadius: 10,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  statusBox: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E3A8A',
    marginBottom: 8,
  },
  status: {
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 21,
  },
  smsBox: {
    padding: 16,
    marginTop: 18,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
  },
  smsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 8,
  },
  smsDescription: {
    fontSize: 14,
    color: '#7F1D1D',
    lineHeight: 21,
    marginBottom: 14,
  },
  note: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 18,
    lineHeight: 18,
  },
});
