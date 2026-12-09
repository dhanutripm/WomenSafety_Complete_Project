
import React, { useState } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  Button,
  Platform,
} from 'react-native';

import { useAutoEmergencySensors } from '../services/useAutoEmergencySensors';
import { triggerAutomaticSOS } from '../services/emergencyResponse';

export default function MCEDScreen() {
  const [autoMonitoring, setAutoMonitoring] = useState(true);
  const [statusText, setStatusText] = useState(
    'Enable motion sensors to start automatic monitoring.'
  );

  const { requestSensorPermission } = useAutoEmergencySensors({
    enabled: autoMonitoring,

    onStatusChange: setStatusText,

    onEmergencyDetected: async ({
      latitude,
      longitude,
      mapsUrl,
      magnitude,
      gyro,
    }) => {
      try {
        const res = await triggerAutomaticSOS({
          latitude,
          longitude,
          mapsUrl,
          message: 'EMERGENCY ALERT! Sudden motion/impact followed by stillness detected.',
          activity: 'MOTION_IMPACT_STILLNESS',
          riskScore: 0.95,
          reasons: [
            `Acceleration spike: ${magnitude.toFixed(2)}g`,
            `Gyroscope peak: ${gyro.toFixed(2)} rad/s`,
            'Followed by stillness',
          ],
        });

        setStatusText(
          `Automatic SOS event recorded. Event ID: ${
            res?.eventId || 'Recorded'
          } | Location: ${res?.mapsUrl || 'Unavailable'}`
        );
      } catch (error) {
        setStatusText(`SOS Error: ${error?.message || String(error)}`);
      }
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Automatic Motion & Fall Detection</Text>

      <Text style={styles.description}>
        SafeHer uses your phone's motion sensors to look for a possible impact
        followed by stillness.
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
        <Text style={styles.statusTitle}>Monitoring status</Text>
        <Text style={styles.status}>{statusText}</Text>
      </View>

      <Text style={styles.note}>
        {Platform.OS === 'web'
          ? 'Keep this page open while monitoring. Browser sensor access and background monitoring depend on your phone and browser.'
          : 'Keep the app open while monitoring.'}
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
  note: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 18,
    lineHeight: 18,
  },
});
