import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import * as Application from 'expo-application';

const TOKEN_KEY = 'earnbyapps_auth_token';
const DEVICE_ID_KEY = 'earnbyapps_device_id';

/**
 * Retrieve hardware-based device ID or fallback to persistent SecureStore UUID
 */
export async function getHardwareDeviceId(): Promise<string> {
  try {
    if (Platform.OS === 'android') {
      const androidId = Application.getAndroidId();
      if (androidId) return androidId;
    } else if (Platform.OS === 'ios') {
      const iosId = await Application.getIosIdForVendorAsync();
      if (iosId) return iosId;
    }
  } catch (err) {
    console.warn('Failed to retrieve native hardware ID, falling back to secure store UUID:', err);
  }

  // Fallback to secure stored UUID
  try {
    let savedId = Platform.OS === 'web' 
      ? localStorage.getItem(DEVICE_ID_KEY) 
      : await SecureStore.getItemAsync(DEVICE_ID_KEY);
      
    if (!savedId) {
      savedId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      if (Platform.OS === 'web') {
        localStorage.setItem(DEVICE_ID_KEY, savedId);
      } else {
        await SecureStore.setItemAsync(DEVICE_ID_KEY, savedId);
      }
    }
    return savedId;
  } catch (storeErr) {
    console.error('Failed to get/set fallback device ID:', storeErr);
    return 'fallback-device-id';
  }
}

import Constants from 'expo-constants';

// Automatically determine base URL depending on platform for local dev
const getBaseUrl = () => {
  let url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) {
    url = 'http://localhost:3000/api/mobile';
  }
  
  if (Platform.OS === 'android' || Platform.OS === 'ios') {
    if (url.includes('localhost') || url.includes('127.0.0.1')) {
      const hostUri = Constants.expoConfig?.hostUri;
      const host = hostUri ? hostUri.split(':')[0] : null;
      if (host) {
        return url.replace('localhost', host).replace('127.0.0.1', host);
      }
      if (Platform.OS === 'android') {
        return url.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2');
      }
    }
  }
  
  return url;
};

export const API_BASE_URL = getBaseUrl();

/**
 * Save JWT token securely
 */
export async function saveToken(token: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    }
  } catch (error) {
    console.error('Error saving auth token:', error);
  }
}

/**
 * Retrieve securely stored JWT token
 */
export async function getToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return localStorage.getItem(TOKEN_KEY);
    } else {
      return await SecureStore.getItemAsync(TOKEN_KEY);
    }
  } catch (error) {
    console.error('Error retrieving auth token:', error);
    return null;
  }
}

/**
 * Remove stored JWT token
 */
export async function deleteToken(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem(TOKEN_KEY);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch (error) {
    console.error('Error deleting auth token:', error);
  }
}

/**
 * Generic API request wrapper
 */
export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const token = await getToken();
  console.log(`[API REQUEST LOG] Endpoint: ${endpoint} | Retrieved token: "${token ? (token.substring(0, 15) + '...') : 'null'}"`);
  
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
    console.log(`[API REQUEST LOG] Added Authorization Header: "Bearer ${token.substring(0, 15)}..."`);
  } else {
    console.log(`[API REQUEST LOG] No token found, Authorization header NOT set`);
  }

  const url = `${API_BASE_URL}${endpoint}`;
  console.log(`[API REQUEST LOG] URL: "${url}" | Method: "${options.method || 'GET'}"`);
  
  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const rawText = await response.text();
    console.log(`[API RESPONSE LOG] Status: ${response.status} | Body: "${rawText.substring(0, 500)}"`);

    let data: any = {};
    try {
      data = JSON.parse(rawText);
    } catch (parseErr) {}
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP Error ${response.status}`);
    }

    return data;
  } catch (error: any) {
    console.log(`API Error on ${endpoint}:`, error);
    throw error;
  }
}
