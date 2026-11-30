import * as Location from 'expo-location';
import { apiRequest } from './api';
import { notifyEmergencyContacts } from './notifications';

export async function getBestLocation(existingLocation = null) {
  if (
    existingLocation &&
    typeof existingLocation.latitude === 'number' &&
    typeof existingLocation.longitude === 'number'
  ) {
    return {
      latitude: existingLocation.latitude,
      longitude: existingLocation.longitude,
    };
  }

  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      return null;
    }
    const pos = await Location.getCurrentPositionAsync({});
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
  } catch (_) {
    return null;
  }
}

export async function createSOSEvent({
  triggerType = 'MANUAL', // 'MANUAL' | 'AUTO_DETECTION'
  message = 'Emergency SOS alert',
  location = null,
  riskScore = null,
  activity = null,
  reasons = [],
}) {
  const coords = await getBestLocation(location);

  const payload = {
    message,
    triggerType,
    location: coords,
    ...(typeof riskScore === 'number' ? { riskScore } : {}),
    ...(activity ? { activity } : {}),
    ...(Array.isArray(reasons) && reasons.length > 0 ? { reasons } : {}),
    timestamp: new Date().toISOString(),
  };

  // 1. Record SOS event on backend
  const eventResponse = await apiRequest('/sos', 'POST', payload);

  // 2. Open SMS composer pre-filled with contacts and Google Maps location link
  let notificationResult = { sent: false, reason: 'SKIPPED', recipientCount: 0 };
  try {
    notificationResult = await notifyEmergencyContacts({
      triggerType,
      message,
      location: coords,
      riskScore,
      activity,
    });
  } catch (err) {
    notificationResult = { sent: false, reason: err.message, recipientCount: 0 };
  }

  return {
    event: eventResponse,
    notification: notificationResult,
  };
}