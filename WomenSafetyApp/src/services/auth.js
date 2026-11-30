import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from './api';

export async function login(email, password) {
  const result = await apiRequest('/auth/login', 'POST', { email, password });
  await AsyncStorage.setItem('safeher_token', result.token);
  return result.user;
}
export async function register(name, email, phone, password) {
  const result = await apiRequest('/auth/register', 'POST', { name, email, phone, password });
  await AsyncStorage.setItem('safeher_token', result.token);
  return result.user;
}
export async function logout() {
  await AsyncStorage.removeItem('safeher_token');
}
