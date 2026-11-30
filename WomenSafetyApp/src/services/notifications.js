import * as SMS from 'expo-sms';
import { apiRequest } from './api';

export async function fetchEmergencyContacts() {
  const data = await apiRequest('/contacts');
  const list = Array.isArray(data) ? data : (data.contacts || []);
  return list.filter((c) => c && typeof c.phone === 'string' && c.phone.trim().length > 0);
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
      ? 'SAFEHER AUTO-SOS ALERT: Unusual impact or movement detected!'
      : 'SAFEHER EMERGENCY SOS ALERT: I need immediate help!';

  const lines = [header, message];

  if (typeof riskScore === 'number') {
    lines.push(`Risk Score: ${riskScore}/100${activity ? ` (${activity})` : ''}`);
  }

  if (
    location &&
    typeof location.latitude === 'number' &&
    typeof location.longitude === 'number'
  ) {
    lines.push(
      `Live Location: https://maps.google.com/?q=${location.latitude},${location.longitude}`
    );
  } else {
    lines.push('Live Location: GPS unavailable');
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

  const smsAvailable = await SMS.isAvailableAsync();
  if (!smsAvailable) {
    return {
      sent: false,
      reason: 'SMS_UNAVAILABLE',
      recipientCount: recipients.length,
    };
  }

  const smsBody = formatEmergencySMS(alertDetails);
  const { result } = await SMS.sendSMSAsync(recipients, smsBody);

  return {
    sent: result === 'sent' || result === 'unknown',
    result,
    recipientCount: recipients.length,
  };
}