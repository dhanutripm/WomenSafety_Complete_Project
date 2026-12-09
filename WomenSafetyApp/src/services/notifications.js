
import * as SMS from 'expo-sms';
import { apiRequest } from './api';
import { Linking, Platform } from 'react-native';

export async function fetchEmergencyContacts() {
  const data = await apiRequest('/contacts');
  const list = Array.isArray(data) ? data : (data.contacts || []);

  return list.filter(
    (c) =>
      c &&
      typeof c.phone === 'string' &&
      c.phone.trim().length > 0
  );
}

export function formatEmergencySMS({
  triggerType = 'MANUAL',
  message = 'Emergency SOS alert',
  location = null,
  riskScore = null,
  activity = null,
}) {
  const header =
    triggerType === 'AUTO_DETECTION'
      ? 'SAFEHER AUTO-SOS ALERT: Possible emergency detected!'
      : 'SAFEHER EMERGENCY SOS ALERT: I need immediate help!';

  const lines = [header, message];

  if (typeof riskScore === 'number') {
    lines.push(`Risk Score: ${riskScore}/100`);
  }

  if (activity) {
    lines.push(`Activity: ${activity}`);
  }

  if (
    location &&
    typeof location.latitude === 'number' &&
    typeof location.longitude === 'number'
  ) {
    lines.push(
      `My Location: https://maps.google.com/?q=${location.latitude},${location.longitude}`
    );
  } else {
    lines.push('My Location: GPS unavailable');
  }

  return lines.join('\n');
}

export async function notifyEmergencyContacts(alertDetails) {
  const contacts = await fetchEmergencyContacts();
  const recipients = contacts.map((c) => c.phone.trim());

  if (recipients.length === 0) {
    return {
      sent: false,
      reason: 'NO_CONTACTS',
      recipientCount: 0,
    };
  }

  const smsBody = formatEmergencySMS(alertDetails);

  if (Platform.OS === 'web') {
    const smsUrl =
      `sms:${recipients.join(',')}?body=${encodeURIComponent(smsBody)}`;

    await Linking.openURL(smsUrl);

    return {
      sent: false,
      opened: true,
      reason: 'SMS_COMPOSER_OPENED',
      recipientCount: recipients.length,
    };
  }

  const smsAvailable = await SMS.isAvailableAsync();

  if (!smsAvailable) {
    return {
      sent: false,
      reason: 'SMS_UNAVAILABLE',
      recipientCount: recipients.length,
    };
  }

  const { result } = await SMS.sendSMSAsync(recipients, smsBody);

  return {
    sent: false,
    opened: result !== 'unknown',
    result,
    recipientCount: recipients.length,
  };
}
