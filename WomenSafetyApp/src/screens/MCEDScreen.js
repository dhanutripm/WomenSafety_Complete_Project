import React, { useState } from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { useAutoEmergencySensors } from '../services/useAutoEmergencySensors';
import { triggerAutomaticSOS } from '../services/emergencyResponse';

export default function MCEDScreen() {
  const [autoMonitoring, setAutoMonitoring] = useState(true);
  const [statusText, setStatusText] = useState('Monitoring motion & stillness automatically...');

  useAutoEmergencySensors({
    enabled: autoMonitoring,
    onStatusChange: setStatusText,
    onEmergencyDetected: async ({ latitude, longitude, mapsUrl, magnitude, gyro }) => {
      try {
        const res = await triggerAutomaticSOS({
          latitude,
          longitude,
          mapsUrl,
          message: 'EMERGENCY ALERT! Sudden motion/impact + stillness detected.',
          activity: 'MOTION_IMPACT_STILLNESS',
          riskScore: 0.95,
          reasons: [
            `Acceleration spike: ${magnitude.toFixed(2)}g`,
            `Gyroscope peak: ${gyro.toFixed(2)} rad/s`,
            'Followed by stillness',
          ],
        });
        setStatusText(
          `SOS Sent Automatically! Event ID: ${res?.eventId || 'Recorded'} | Location: ${
            res?.mapsUrl || 'Attached'
          }`
        );
      } catch (err) {
        setStatusText(`SOS Error: ${err.message}`);
      }
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Automatic Motion & Fall Detection</Text>
      <View style={styles.row}>
        <Text style={styles.label}>Auto-Monitoring Active</Text>
        <Switch value={autoMonitoring} onValueChange={setAutoMonitoring} />
      </View>
      <View style={styles.statusBox}>
        <Text style={styles.status}>{statusText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  label: { fontSize: 16 },
  statusBox: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  status: { fontSize: 15, color: '#111827', fontWeight: '500' },
});