import { apiRequest } from './api';

export function startEventEscalation(eventId) {
  return apiRequest(`/emergencies/${eventId}/process-escalation`, 'POST');
}

export function scheduleEventEscalation(eventId, delaySeconds = 60) {
  return apiRequest(`/emergencies/${eventId}/schedule-escalation`, 'POST', {
    delaySeconds,
  });
}

export function submitContactResponse(eventId, { contactId, action, remarks = '' }) {
  return apiRequest(`/emergencies/${eventId}/responses`, 'POST', {
    contactId,
    action,
    remarks,
  });
}

export function getEventEscalationStatus(eventId) {
  return apiRequest(`/emergencies/${eventId}/status`, 'GET');
}