import { useEffect, useRef } from 'react';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import * as Location from 'expo-location';

const IMPACT_G_THRESHOLD = 1.35;
const GYRO_RAD_THRESHOLD = 1.2;
const ROTATION_MEMORY_MS = 1000;
const STILLNESS_WINDOW_MS = 2000;

export function useAutoEmergencySensors({
  enabled = true,
  onEmergencyDetected,
  onStatusChange,
}) {
  const lastHighGyroAt = useRef(0);
  const peakGyro = useRef(0);
  const peakAccel = useRef(0);
  const lastSpikeAt = useRef(0);
  const cooldownUntil = useRef(0);
  const lastUiTick = useRef(0);
  const latestGyroVal = useRef(0);
  const callbackRef = useRef(onEmergencyDetected);
  const statusRef = useRef(onStatusChange);

  useEffect(() => {
    callbackRef.current = onEmergencyDetected;
    statusRef.current = onStatusChange;
  }, [onEmergencyDetected, onStatusChange]);

  useEffect(() => {
    if (!enabled) {
      statusRef.current?.('Auto-monitoring paused');
      return;
    }

    let isMounted = true;
    let accelSub = null;
    let gyroSub = null;

    async function startSensors() {
      try {
        statusRef.current?.('Checking device sensors...');

        const accelAvail = await Accelerometer.isAvailableAsync();
        const gyroAvail = await Gyroscope.isAvailableAsync();

        if (!accelAvail) {
          statusRef.current?.('ERROR: Accelerometer unavailable on this device');
          return;
        }

        Accelerometer.setUpdateInterval(100);
        if (gyroAvail) {
          Gyroscope.setUpdateInterval(100);
          gyroSub = Gyroscope.addListener(({ x, y, z }) => {
            const g = Math.sqrt(x * x + y * y + z * z);
            latestGyroVal.current = g;
            if (g > GYRO_RAD_THRESHOLD) {
              lastHighGyroAt.current = Date.now();
              peakGyro.current = Math.max(peakGyro.current, g);
            }
          });
        }

        accelSub = Accelerometer.addListener(async ({ x, y, z }) => {
          const now = Date.now();
          if (!isMounted || now < cooldownUntil.current) return;

          const magnitude = Math.sqrt(x * x + y * y + z * z);

          if (lastSpikeAt.current === 0 && now - lastUiTick.current > 500) {
            lastUiTick.current = now;
            statusRef.current?.(
              `Live Accel: ${magnitude.toFixed(2)}g | Gyro: ${latestGyroVal.current.toFixed(2)}`
            );
          }

          const hadRecentRotation =
            !gyroAvail || now - lastHighGyroAt.current <= ROTATION_MEMORY_MS;

          if (magnitude > IMPACT_G_THRESHOLD && hadRecentRotation && lastSpikeAt.current === 0) {
            lastSpikeAt.current = now;
            peakAccel.current = magnitude;
            statusRef.current?.(
              `Impact detected (${magnitude.toFixed(2)}g)! Hold still for 2s...`
            );
            return;
          }

          if (lastSpikeAt.current > 0 && now - lastSpikeAt.current >= STILLNESS_WINDOW_MS) {
            const isStill = Math.abs(magnitude - 1.0) < 0.35;
            const recordedAccel = peakAccel.current;
            const recordedGyro = peakGyro.current;

            lastSpikeAt.current = 0;
            peakAccel.current = 0;
            peakGyro.current = 0;

            if (!isStill) {
              statusRef.current?.(`Still moving (${magnitude.toFixed(2)}g) — reset.`);
              return;
            }

            cooldownUntil.current = now + 20000;
            statusRef.current?.('Stillness confirmed! Fetching GPS & triggering SOS...');

            let latitude = null;
            let longitude = null;
            let mapsUrl = null;

            try {
              const perm = await Location.requestForegroundPermissionsAsync();
              if (perm.status === 'granted') {
                const pos = await Location.getCurrentPositionAsync({
                  accuracy: Location.Accuracy.Balanced,
                });
                latitude = pos.coords.latitude;
                longitude = pos.coords.longitude;
                mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
              }
            } catch (_) {}

            if (isMounted && typeof callbackRef.current === 'function') {
              await callbackRef.current({
                latitude,
                longitude,
                mapsUrl,
                magnitude: recordedAccel,
                gyro: recordedGyro,
              });
            }
          }
        });
      } catch (err) {
        statusRef.current?.(`Sensor startup error: ${err?.message || String(err)}`);
      }
    }

    startSensors();

    return () => {
      isMounted = false;
      if (accelSub) accelSub.remove();
      if (gyroSub) gyroSub.remove();
    };
  }, [enabled]);
}