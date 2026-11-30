import { Accelerometer, Gyroscope } from 'expo-sensors';

// Accelerometer values are in g (1 g is about 9.8 m/s^2). At rest, magnitude is about 1.0.
// Gyroscope values are in rad/s (rotation speed). At rest, magnitude is about 0.
export function magnitude({ x = 0, y = 0, z = 0 }) {
  return Math.sqrt(x * x + y * y + z * z);
}

// Not every phone has both sensors, so check before using them.
export async function sensorsAvailable() {
  const [accel, gyro] = await Promise.all([
    Accelerometer.isAvailableAsync(),
    Gyroscope.isAvailableAsync()
  ]);
  return { accel, gyro };
}

// Starts both sensors. Returns a function that stops them.
// Each reading is passed to your callback as { x, y, z, t } where t is a timestamp in ms.
export function startSensors({ intervalMs = 200, onAccel, onGyro }) {
  Accelerometer.setUpdateInterval(intervalMs);
  Gyroscope.setUpdateInterval(intervalMs);

  const subscriptions = [
    Accelerometer.addListener(d => onAccel && onAccel({ ...d, t: Date.now() })),
    Gyroscope.addListener(d => onGyro && onGyro({ ...d, t: Date.now() }))
  ];

  return () => subscriptions.forEach(s => s.remove());
}

// Keeps only the most recent `max` readings. Module 4 will analyse this window.
export function pushReading(buffer, reading, max = 100) {
  buffer.push(reading);
  if (buffer.length > max) buffer.shift();
}