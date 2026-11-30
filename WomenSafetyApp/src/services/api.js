
import AsyncStorage from '@react-native-async-storage/async-storage';

// Your Mac's current IP address
const API_BASE_URL = 'http://10.178.108.199:5000/api';

export async function apiRequest(
  path,
  method = 'GET',
  body = undefined
) {
  const token = await AsyncStorage.getItem('safeher_token');

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {})
    });
     } catch (error) {
  console.log('API NETWORK ERROR:', error);
  throw new Error(error.message || 'Network request failed');
} 
  

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed (${response.status})`
    );
  }

  return data;
}