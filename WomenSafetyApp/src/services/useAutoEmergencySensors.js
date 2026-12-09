
import { useCallback, useEffect, useRef, useState } from 'react';

const IMPACT_G_THRESHOLD = 1.35;
const GYRO_RAD_THRESHOLD = 1.2;
const ROTATION_MEMORY_MS = 1000;
const STILLNESS_WINDOW_MS = 2000;
const GRAVITY = 9.80665;

export function useAutoEmergencySensors({
  enabled = true,
  onEmergencyDetected,
  onStatusChange,
}) {
  const [permissionGranted, setPermissionGranted] = useState(false);

  const lastHighGyroAt = useRef(0);
  const peakGyro = useRef(0);
  const peakAccel = useRef(0);
  const lastSpikeAt = useRef(0);
  const cooldownUntil = useRef(0);
  const lastUiTick = useRef(0);
  const latestGyroVal = useRef(0);
  const gyroSupported = useRef(false);
  const callbackRef = useRef(onEmergencyDetected);
  const statusRef = useRef(onStatusChange);

  useEffect(() => {
    callbackRef.current = onEmergencyDetected;
    statusRef.current = onStatusChange;
  }, [onEmergencyDetected, onStatusChange]);

  // Call this function from a button press.
  // iPhones require motion permission to be requested from a user gesture.
  const requestSensorPermission = useCallback(async () => {
    try {
      if (typeof window === 'undefined' || !window.DeviceMotionEvent) {
        statusRef.current?.(
          'Motion sensors are not supported by this browser. Try Chrome on your phone.'
        );
        return;
      }

      const MotionEvent = window.DeviceMotionEvent;

      if (typeof MotionEvent.requestPermission === 'function') {
        const permission = await MotionEvent.requestPermission();

        if (permission !== 'granted') {
          statusRef.current?.('Motion sensor permission was not granted.');
          return;
        }
      }

      setPermissionGranted(true);
      statusRef.current?.('Motion permission granted. Starting mobile sensor monitoring...');
    } catch (error) {
      statusRef.current?.(
        `Could not enable motion sensors: ${error?.message || String(error)}`
      );
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      statusRef.current?.('Auto-monitoring paused.');
      return;
    }

    if (!permissionGranted) {
      statusRef.current?.('Tap Enable Motion Sensors to start MCED.');
      return;
    }

    if (typeof window === 'undefined') return;

    let isMounted = true;
    let hasReceivedMotion = false;

    const handleMotion = async (event) => {
      if (!isMounted) return;

      const acceleration = event.accelerationIncludingGravity;

      if (
        !acceleration ||
        acceleration.x == null ||
        acceleration.y == null ||
        acceleration.z == null
      ) {
        return;
      }

      hasReceivedMotion = true;

      const now = Date.now();
      if (now < cooldownUntil.current) return;

      // Browser motion values are in m/s². Convert to g.
      const x = acceleration.x / GRAVITY;
      const y = acceleration.y / GRAVITY;
      const z = acceleration.z / GRAVITY;
      const magnitude = Math.sqrt(x * x + y * y + z * z);

      const rotation = event.rotationRate;

      if (
        rotation &&
        rotation.alpha != null &&
        rotation.beta != null &&
        rotation.gamma != null
      ) {
        // Browser rotation values are degrees/second. Convert to radians/second.
        const toRadians = Math.PI / 180;
        const gyro = Math.sqrt(
          rotation.alpha ** 2 +
            rotation.beta ** 2 +
            rotation.gamma ** 2
        ) * toRadians;

        gyroSupported.current = true;
        latestGyroVal.current = gyro;

        if (gyro > GYRO_RAD_THRESHOLD) {
          lastHighGyroAt.current = now;
          peakGyro.current = Math.max(peakGyro.current, gyro);
        }
      }

      if (lastSpikeAt.current === 0 && now - lastUiTick.current > 500) {
        lastUiTick.current = now;
        statusRef.current?.(
          `Monitoring | Accel: ${magnitude.toFixed(2)}g | Gyro: ${latestGyroVal.current.toFixed(2)} rad/s`
        );
      }

      const hadRecentRotation =
        !gyroSupported.current ||
        now - lastHighGyroAt.current <= ROTATION_MEMORY_MS;

      if (
        magnitude > IMPACT_G_THRESHOLD &&
        hadRecentRotation &&
        lastSpikeAt.current === 0
      ) {
        lastSpikeAt.current = now;
        peakAccel.current = magnitude;
        statusRef.current?.(
          `Possible impact detected (${magnitude.toFixed(2)}g). Checking for stillness...`
        );
        return;
      }

      if (
        lastSpikeAt.current > 0 &&
        now - lastSpikeAt.current >= STILLNESS_WINDOW_MS
      ) {
        const isStill = Math.abs(magnitude - 1.0) < 0.35;
        const recordedAccel = peakAccel.current;
        const recordedGyro = peakGyro.current;

        lastSpikeAt.current = 0;
        peakAccel.current = 0;
        peakGyro.current = 0;

        if (!isStill) {
          statusRef.current?.('Movement continues. Impact check reset.');
          return;
        }

        cooldownUntil.current = now + 20000;
        statusRef.current?.('Stillness detected. Getting GPS location...');

        let latitude = null;
        let longitude = null;
        let mapsUrl = null;

        try {
          if ('geolocation' in navigator) {
            const position = await new Promise((resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0,
              });
            });

            latitude = position.coords.latitude;
            longitude = position.coords.longitude;
            mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
          }
        } catch (_) {
          // Continue the emergency callback even if GPS is unavailable.
        }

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
    };

    window.addEventListener('devicemotion', handleMotion);

    statusRef.current?.('Waiting for mobile motion sensor readings...');

    const supportCheck = setTimeout(() => {
      if (isMounted && !hasReceivedMotion) {
        statusRef.current?.(
          'No motion readings received. Check browser permissions and try on your phone.'
        );
      }
    }, 5000);

    return () => {
      isMounted = false;
      clearTimeout(supportCheck);
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [enabled, permissionGranted]);

  return { requestSensorPermission };
}
