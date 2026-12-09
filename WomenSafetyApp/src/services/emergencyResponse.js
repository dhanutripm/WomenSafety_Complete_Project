
import * as Location from 'expo-location';
import { apiRequest } from './api';
import { startEventEscalation } from './escalationApi';

export function buildGoogleMapsUrl(coords) {
  if (
    coords &&
    typeof coords.latitude === 'number' &&
    typeof coords.longitude === 'number'
  ) {
    return `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`;
  }
  return null;
}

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
    if (permission.status !== 'granted') return null;

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
  } catch (_) {
    return null;
  }
}

export async function createSOSEvent({
  triggerType = 'MANUAL',
  message = 'Emergency SOS alert',
  location = null,
  riskScore = null,
  activity = null,
  reasons = [],
  autoSend = undefined,
}) {
  const coords = await getBestLocation(location);
  const mapsUrl = buildGoogleMapsUrl(coords);

  const shouldAutoSend =
    typeof autoSend === 'boolean'
      ? autoSend
      : triggerType === 'AUTO_DETECTION';

  const fullMessage = mapsUrl
    ? `${message} | Live Location: ${mapsUrl}`
    : message;

  const payload = {
    message: fullMessage,
    triggerType,
    location: coords,
    ...(mapsUrl ? { mapsUrl } : {}),
    autoDispatch: false,
    ...(typeof riskScore === 'number' ? { riskScore } : {}),
    ...(activity ? { activity } : {}),
    ...(Array.isArray(reasons) && reasons.length > 0 ? { reasons } : {}),
    timestamp: new Date().toISOString(),
  };

  const eventResponse = await apiRequest('/sos', 'POST', payload);

  const eventId =
    eventResponse?.eventId ||
    eventResponse?.event?._id ||
    eventResponse?._id;

  let escalationResult = { started: false };

  // Keep existing escalation for manual SOS only.
  if (eventId && !shouldAutoSend) {
    try {
      const data = await startEventEscalation(eventId);
      escalationResult = { started: true, eventId, data };
    } catch (err) {
      escalationResult = {
        started: false,
        eventId,
        reason: err.message,
      };
    }
  }

  return {
    eventId,
    mapsUrl,
    event: eventResponse,
    escalation: escalationResult,
    notification: {
      sent: false,
      opened: false,
      mode: 'MANUAL_COMPOSER',
      reason: shouldAutoSend
        ? 'WAITING_FOR_USER_TO_OPEN_SMS'
        : 'EXISTING_MANUAL_FLOW',
      recipientCount: 0,
    },
    smsDetails: {
      triggerType,
      message,
      location: coords,
      mapsUrl,
      riskScore,
      activity,
    },
  };
}

export async function triggerAutomaticSOS({
  latitude,
  longitude,
  mapsUrl = null,
  message = 'EMERGENCY ALERT! Sudden motion/impact detected.',
  activity = 'MOTION_IMPACT_STILLNESS',
  riskScore = 0.95,
  reasons = [
    'Accelerometer spike + gyroscope rotation followed by stillness',
  ],
}) {
  const resolvedLocation =
    typeof latitude === 'number' && typeof longitude === 'number'
      ? { latitude, longitude }
      : null;

  return createSOSEvent({
    triggerType: 'AUTO_DETECTION',
    message,
    location: resolvedLocation,
    riskScore,
    activity,
    reasons,
    autoSend: true,
  });
}
