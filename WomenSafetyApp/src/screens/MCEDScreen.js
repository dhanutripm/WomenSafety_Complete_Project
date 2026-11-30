import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import Button from '../components/Button';
import CountdownModal from '../components/CountdownModal';
import { colors } from '../theme';
import { magnitude, sensorsAvailable, startSensors, pushReading } from '../services/sensors';
import {
  INITIAL_LOCATION_STATE,
  deriveActivityFromBuffer,
  startLocationTracking,
} from '../services/locationActivity';
import { INITIAL_RISK_STATE, evaluateRisk } from '../services/riskDetection';
import { createSOSEvent } from '../services/emergencyResponse';

const ZERO = { x: 0, y: 0, z: 0 };

function SensorCard({ title, unit, data, peak, available }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {available === false ? (
        <Text style={styles.warn}>This sensor is not available on this phone.</Text>
      ) : (
        <>
          <Text style={styles.axis}>X: {data.x.toFixed(2)}   Y: {data.y.toFixed(2)}   Z: {data.z.toFixed(2)}</Text>
          <Text style={styles.value}>{magnitude(data).toFixed(2)} {unit}</Text>
          <Text style={styles.peak}>Peak: {peak.toFixed(2)} {unit}</Text>
        </>
      )}
    </View>
  );
}

function LocationActivityCard({ locationState }) {
  const hasCoords = locationState.latitude !== null && locationState.longitude !== null;
  const speedKmh = (locationState.speedMps * 3.6).toFixed(1);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>GPS & Activity</Text>
      {locationState.permissionGranted === false ? (
        <Text style={styles.warn}>Location permission denied. Enable it in device settings.</Text>
      ) : (
        <>
          <Text style={styles.value}>{locationState.activity}</Text>
          <Text style={styles.axis}>
            Speed: {locationState.speedMps.toFixed(2)} m/s ({speedKmh} km/h)
          </Text>
          <Text style={styles.axis}>
            Coords: {hasCoords ? `${locationState.latitude.toFixed(5)}, ${locationState.longitude.toFixed(5)}` : 'Waiting for GPS fix...'}
          </Text>
          <Text style={styles.peak}>
            Variance: {locationState.accelVariance.toFixed(4)}
            {locationState.accuracy !== null ? `   Accuracy: ${Math.round(locationState.accuracy)} m` : ''}
          </Text>
        </>
      )}
    </View>
  );
}

function RiskCard({ riskState, onReset }) {
  const isHigh = riskState.level === 'HIGH' || riskState.level === 'CRITICAL';

  return (
    <View style={[styles.card, isHigh && styles.cardAlert]}>
      <Text style={styles.cardTitle}>Contextual Risk Score</Text>
      <Text style={[styles.value, isHigh && { color: colors.red }]}>
        {riskState.score} / 100 ({riskState.level})
      </Text>
      {riskState.reasons.length > 0 ? (
        riskState.reasons.map((reason, idx) => (
          <Text key={idx} style={styles.axis}>• {reason}</Text>
        ))
      ) : (
        <Text style={styles.axis}>Normal movement pattern.</Text>
      )}
      {riskState.triggered && (
        <>
          <Text style={styles.warn}>
            Critical risk triggered — emergency countdown active.
          </Text>
          <View style={{ marginTop: 10 }}>
            <Button title="Reset risk alert" onPress={onReset} />
          </View>
        </>
      )}
    </View>
  );
}

export default function MCEDScreen() {
  const [available, setAvailable] = useState({ accel: null, gyro: null });
  const [running, setRunning] = useState(false);
  const [accel, setAccel] = useState(ZERO);
  const [gyro, setGyro] = useState(ZERO);
  const [peak, setPeak] = useState({ accel: 0, gyro: 0 });
  const [samples, setSamples] = useState(0);
  const [locationState, setLocationState] = useState(INITIAL_LOCATION_STATE);
  const [riskState, setRiskState] = useState(INITIAL_RISK_STATE);
  const [countdownVisible, setCountdownVisible] = useState(false);
  const [sendingSOS, setSendingSOS] = useState(false);

  const stopRef = useRef(null);
  const stopLocationRef = useRef(null);
  const speedRef = useRef(0);
  const latestGyroMagRef = useRef(0);
  const riskRef = useRef(INITIAL_RISK_STATE);
  const locationRef = useRef(INITIAL_LOCATION_STATE);
  const countdownTriggeredRef = useRef(false);
  const buffer = useRef({ accel: [], gyro: [] });

  useEffect(() => {
    locationRef.current = locationState;
  }, [locationState]);

  useEffect(() => {
    sensorsAvailable().then(setAvailable).catch(() => setAvailable({ accel: false, gyro: false }));
    return () => {
      if (stopRef.current) stopRef.current();
      if (stopLocationRef.current) stopLocationRef.current();
    };
  }, []);

  function applyNextRisk(nextRisk) {
    riskRef.current = nextRisk;
    setRiskState(nextRisk);

    if (nextRisk.triggered && !countdownTriggeredRef.current) {
      countdownTriggeredRef.current = true;
      setCountdownVisible(true);
    }
  }

  function updateRisk(accelMag, activity, accelVariance, speedMps) {
    if (riskRef.current.triggered) return;

    const nextRisk = evaluateRisk(riskRef.current, {
      accelMagnitude: accelMag,
      gyroMagnitude: latestGyroMagRef.current,
      speedMps,
      activity,
      accelVariance,
    });
    applyNextRisk(nextRisk);
  }

  function resetRisk() {
    countdownTriggeredRef.current = false;
    setCountdownVisible(false);
    riskRef.current = INITIAL_RISK_STATE;
    setRiskState(INITIAL_RISK_STATE);
  }

  function cancelCountdown() {
    if (sendingSOS) return;
    resetRisk();
  }

  async function dispatchAutoSOS() {
    if (sendingSOS) return;
    setSendingSOS(true);
    try {
      const loc = locationRef.current;
      const risk = riskRef.current;
      const res = await createSOSEvent({
        triggerType: 'AUTO_DETECTION',
        message: `Auto-detected emergency (Risk ${risk.score}/100)`,
        location:
          loc.latitude !== null && loc.longitude !== null
            ? { latitude: loc.latitude, longitude: loc.longitude }
            : null,
        riskScore: risk.score,
        activity: loc.activity,
        reasons: risk.reasons,
      });
      setCountdownVisible(false);

      if (res.notification.reason === 'NO_CONTACTS') {
        Alert.alert(
          'Auto SOS recorded (No contacts)',
          'Emergency event was saved, but no contacts are saved yet. Add contacts to send SMS alerts.'
        );
      } else {
        Alert.alert(
          'Auto SOS & SMS Alert Ready',
          `Emergency recorded and SMS composer opened for ${res.notification.recipientCount} contact(s).`
        );
      }
    } catch (e) {
      setCountdownVisible(false);
      Alert.alert('Auto SOS failed', e.message);
    } finally {
      setSendingSOS(false);
    }
  }

  function simulateHardImpact() {
    const nextRisk = evaluateRisk(riskRef.current, {
      accelMagnitude: 3.4,
      gyroMagnitude: 5.2,
      speedMps: 0,
      activity: 'STILL',
      accelVariance: 0.005,
    });
    applyNextRisk(nextRisk);
  }

  async function start() {
    if (stopRef.current) stopRef.current();
    if (stopLocationRef.current) stopLocationRef.current();

    buffer.current = { accel: [], gyro: [] };
    speedRef.current = 0;
    latestGyroMagRef.current = 0;
    resetRisk();
    setPeak({ accel: 0, gyro: 0 });
    setSamples(0);
    setLocationState(INITIAL_LOCATION_STATE);

    stopRef.current = startSensors({
      intervalMs: 200,
      onAccel: (d) => {
        pushReading(buffer.current.accel, d);
        const accelMag = magnitude(d);
        setAccel(d);
        setSamples((n) => n + 1);
        setPeak((p) => ({ ...p, accel: Math.max(p.accel, accelMag) }));

        const { activity, accelVariance } = deriveActivityFromBuffer(
          buffer.current.accel,
          magnitude,
          speedRef.current
        );
        setLocationState((prev) => ({
          ...prev,
          activity,
          accelVariance,
        }));
        updateRisk(accelMag, activity, accelVariance, speedRef.current);
      },
      onGyro: (d) => {
        pushReading(buffer.current.gyro, d);
        const gyroMag = magnitude(d);
        latestGyroMagRef.current = gyroMag;
        setGyro(d);
        setPeak((p) => ({ ...p, gyro: Math.max(p.gyro, gyroMag) }));
      },
    });

    stopLocationRef.current = await startLocationTracking({
      onPermissionChange: (granted) => {
        setLocationState((prev) => ({ ...prev, permissionGranted: granted }));
      },
      onUpdate: ({ latitude, longitude, speedMps, accuracy }) => {
        speedRef.current = speedMps;
        const { activity, accelVariance } = deriveActivityFromBuffer(
          buffer.current.accel,
          magnitude,
          speedMps
        );
        setLocationState((prev) => ({
          ...prev,
          latitude,
          longitude,
          speedMps,
          accuracy,
          activity,
          accelVariance,
        }));
      },
    });

    setRunning(true);
  }

  function stop() {
    if (stopRef.current) stopRef.current();
    stopRef.current = null;
    if (stopLocationRef.current) stopLocationRef.current();
    stopLocationRef.current = null;
    setRunning(false);
  }

  const noSensors = available.accel === false && available.gyro === false;
  const countdownDetails = [
    `Risk Score: ${riskState.score} / 100 (${riskState.level})`,
    `Activity: ${locationState.activity}`,
    ...(riskState.reasons || []),
  ];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.heading}>Sensor monitoring</Text>
      <Text style={styles.description}>
        Live accelerometer, gyroscope, GPS activity, and contextual risk detection.
      </Text>

      <RiskCard riskState={riskState} onReset={resetRisk} />
      <SensorCard title="Accelerometer" unit="g" data={accel} peak={peak.accel} available={available.accel} />
      <SensorCard title="Gyroscope" unit="rad/s" data={gyro} peak={peak.gyro} available={available.gyro} />
      <LocationActivityCard locationState={locationState} />

      <Text style={styles.status}>
        {running ? `Monitoring... ${samples} readings` : 'Stopped'}
      </Text>

      {!running
        ? <Button title="Start monitoring" onPress={start} busy={false} />
        : <Button title="Stop monitoring" danger onPress={stop} />}

      {running && (
        <View style={{ marginTop: 10 }}>
          <Button title="Test: Simulate Impact + Stillness" onPress={simulateHardImpact} />
        </View>
      )}

      {noSensors && <Text style={styles.warn}>No motion sensors were found on this device.</Text>}
      <Text style={styles.foot}>
        Readings are only taken while this screen is open. Event history and dashboard analytics are added in Module 7.
      </Text>

      <CountdownModal
        visible={countdownVisible}
        seconds={10}
        title="Auto-Detection Alert"
        subtitle="Critical risk detected. SOS will be recorded and contacts notified if not cancelled."
        details={countdownDetails}
        sending={sendingSOS}
        onCancel={cancelCountdown}
        onConfirm={dispatchAutoSOS}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, backgroundColor: colors.pale, flexGrow: 1 },
  heading: { fontSize: 24, color: colors.navy, fontWeight: '800', marginBottom: 10 },
  description: { color: colors.muted, lineHeight: 21, marginBottom: 16 },
  card: { backgroundColor: colors.white, borderRadius: 15, padding: 18, marginBottom: 14 },
  cardAlert: { borderWidth: 2, borderColor: colors.red },
  cardTitle: { color: colors.muted, fontWeight: '600' },
  axis: { color: colors.text, marginTop: 8 },
  value: { color: colors.navy, fontWeight: '800', fontSize: 24, marginTop: 6 },
  peak: { color: colors.muted, marginTop: 4, fontSize: 12 },
  status: { color: colors.text, textAlign: 'center', marginVertical: 8 },
  warn: { color: colors.red, marginTop: 8, fontWeight: '600' },
  foot: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 18 },
});