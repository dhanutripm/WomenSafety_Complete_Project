import * as Location from 'expo-location';
import { apiRequest } from './api';
import { startEventEscalation } from './escalationApi';
import { notifyEmergencyContacts } from './notifications';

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
    if (permission.status !== 'granted') {
      return null;
    }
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
  triggerType = 'MANUAL', // 'MANUAL' | 'AUTO_DETECTION'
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
    typeof autoSend === 'boolean' ? autoSend : triggerType === 'AUTO_DETECTION';

  const fullMessage = mapsUrl
    ? `${message} | Live Location: ${mapsUrl}`
    : message;

  const payload = {
    message: fullMessage,
    triggerType,
    location: coords,
    ...(mapsUrl ? { mapsUrl } : {}),
    autoDispatch: shouldAutoSend,
    ...(typeof riskScore === 'number' ? { riskScore } : {}),
    ...(activity ? { activity } : {}),
    ...(Array.isArray(reasons) && reasons.length > 0 ? { reasons } : {}),
    timestamp: new Date().toISOString(),
  };

  // 1. Record SOS event on backend
  const eventResponse = await apiRequest('/sos', 'POST', payload);
  const eventId = eventResponse?.eventId || eventResponse?.event?._id || eventResponse?._id;

  // 2. Start backend escalation flow (SMS log + 30s-per-contact escalation)
  let escalationResult = { started: false };
  if (eventId) {
    try {
      const data = await startEventEscalation(eventId);
      escalationResult = { started: true, eventId, data };
    } catch (err) {
      escalationResult = { started: false, eventId, reason: err.message };
    }
  }

  // 3. Only open manual SMS composer if not running in automatic dispatch mode
  let notificationResult = {
    sent: shouldAutoSend,
    mode: shouldAutoSend ? 'AUTO_BACKEND_ESCALATION' : 'MANUAL_COMPOSER',
    reason: shouldAutoSend ? 'DISPATCHED_AUTOMATICALLY' : 'PENDING',
    recipientCount: 0,
  };

  if (!shouldAutoSend) {
    try {
      const composerRes = await notifyEmergencyContacts({
        triggerType,
        message: fullMessage,
        location: coords,
        mapsUrl,
        riskScore,
        activity,
      });
      notificationResult = {
        ...composerRes,
        mode: 'MANUAL_COMPOSER',
      };
    } catch (err) {
      notificationResult = {
        sent: false,
        mode: 'MANUAL_COMPOSER',
        reason: err.message,
        recipientCount: 0,
      };
    }
  }

  return {
    eventId,
    mapsUrl,
    event: eventResponse,
    escalation: escalationResult,
    notification: notificationResult,
  };
}

export async function triggerAutomaticSOS({
  latitude,
  longitude,
  mapsUrl = null,
  message = 'EMERGENCY ALERT! Sudden motion/impact detected.',
  activity = 'MOTION_IMPACT_STILLNESS',
  riskScore = 0.95,
  reasons = ['Accelerometer spike + gyroscope rotation followed by stillness'],
}) {
  const resolvedLocation =
    typeof latitude === 'number' && typeof longitude === 'number'
      ? { latitude, longitude }
      : null;

  return createSOSEvent({
    triggerType: 'AUTO_DETECTION',
    message,
    location: resolvedLocation || (mapsUrl ? undefined : null),
    riskScore,
    activity,
    reasons,
    autoSend: true,
  });
}