import * as Location from 'expo-location';

export const ACTIVITY_TYPES = {
  STILL: 'STILL',
  WALKING: 'WALKING',
  RUNNING: 'RUNNING',
  IN_VEHICLE: 'IN_VEHICLE',
};

export const INITIAL_LOCATION_STATE = {
  latitude: null,
  longitude: null,
  speedMps: 0,
  accuracy: null,
  activity: ACTIVITY_TYPES.STILL,
  accelVariance: 0,
  permissionGranted: null,
};

export function computeVariance(values) {
  if (!Array.isArray(values) || values.length < 2) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  return values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
}

export function classifyActivity(speedMps = 0, accelVariance = 0) {
  const safeSpeed = typeof speedMps === 'number' && speedMps > 0 ? speedMps : 0;

  if (safeSpeed >= 5.5) return ACTIVITY_TYPES.IN_VEHICLE;
  if (safeSpeed >= 2.2 || accelVariance >= 0.35) return ACTIVITY_TYPES.RUNNING;
  if (safeSpeed >= 0.5 || accelVariance >= 0.04) return ACTIVITY_TYPES.WALKING;
  return ACTIVITY_TYPES.STILL;
}

export function deriveActivityFromBuffer(accelBuffer, magnitudeFn, speedMps = 0) {
  if (!Array.isArray(accelBuffer) || accelBuffer.length === 0) {
    return { activity: classifyActivity(speedMps, 0), accelVariance: 0 };
  }
  const magnitudes = accelBuffer.map((item) => {
    if (typeof item === 'number') return item;
    const sample = item?.x !== undefined ? item : item?.data || item?.reading || { x: 0, y: 0, z: 0 };
    return magnitudeFn(sample);
  });
  const accelVariance = computeVariance(magnitudes);
  return {
    activity: classifyActivity(speedMps, accelVariance),
    accelVariance,
  };
}

export async function startLocationTracking({
  onUpdate,
  onPermissionChange,
  timeInterval = 3000,
  distanceInterval = 3,
}) {
  const { status } = await Location.requestForegroundPermissionsAsync();
  const granted = status === 'granted';
  if (onPermissionChange) onPermissionChange(granted);

  if (!granted) {
    return () => {};
  }

  let active = true;
  let subscription = null;

  try {
    subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval,
        distanceInterval,
      },
      (loc) => {
        if (!active) return;
        const rawSpeed = loc?.coords?.speed;
        const speedMps = typeof rawSpeed === 'number' && rawSpeed > 0 ? rawSpeed : 0;
        if (onUpdate) {
          onUpdate({
            latitude: loc?.coords?.latitude ?? null,
            longitude: loc?.coords?.longitude ?? null,
            speedMps,
            accuracy: loc?.coords?.accuracy ?? null,
          });
        }
      }
    );
  } catch (_) {
    return () => {};
  }

  return () => {
    active = false;
    if (subscription) {
      subscription.remove();
    }
  };
}