import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getUserId } from './userSession';

const BIOMETRIC_ENABLED_KEY = '@biometric_enabled';
const BIOMETRIC_OFFERED_KEY = '@biometric_offered';

export interface BiometricAuthResult {
  success: boolean;
  error?: string;
}

/**
 * Gets a prefixed key for AsyncStorage using the current user's ID
 * to isolate biometric configurations on shared devices.
 */
const getPrefixedKey = async (baseKey: string): Promise<string> => {
  const userId = await getUserId();
  return userId ? `${baseKey}:${userId}` : baseKey;
};

/**
 * Checks if biometric authentication is available on the hardware and has enrolled credentials.
 */
export const isBiometricAvailable = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'web') return false;
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return hasHardware && isEnrolled;
  } catch (error) {
    console.error('Error checking biometric availability:', error);
    return false;
  }
};

/**
 * Triggers biometric authentication.
 */
export const authenticate = async (reason: string): Promise<BiometricAuthResult> => {
  try {
    if (Platform.OS === 'web') return { success: false, error: 'not_supported' };
    
    // Check availability first
    const available = await isBiometricAvailable();
    if (!available) return { success: false, error: 'not_available' };

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      fallbackLabel: 'Usar Senha',
      disableDeviceFallback: false,
    });

    return {
      success: result.success,
      error: result.error,
    };
  } catch (error: any) {
    console.error('Error performing biometric authentication:', error);
    return { success: false, error: error?.message || 'unknown' };
  }
};

/**
 * Gets if biometrics is enabled by the user.
 */
export const isEnabled = async (): Promise<boolean> => {
  try {
    const key = await getPrefixedKey(BIOMETRIC_ENABLED_KEY);
    const value = await AsyncStorage.getItem(key);
    // Support fallback to legacy non-prefixed key if prefixed key doesn't exist
    if (value === null && key !== BIOMETRIC_ENABLED_KEY) {
      const legacyValue = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
      if (legacyValue !== null) {
        // Migrate legacy key to prefixed key
        await AsyncStorage.setItem(key, legacyValue);
        return legacyValue === '1';
      }
    }
    return value === '1';
  } catch (error) {
    console.error('Error getting biometric preference:', error);
    return false;
  }
};

/**
 * Sets if biometrics is enabled by the user.
 */
export const setEnabled = async (enabled: boolean): Promise<void> => {
  try {
    const key = await getPrefixedKey(BIOMETRIC_ENABLED_KEY);
    await AsyncStorage.setItem(key, enabled ? '1' : '0');
  } catch (error) {
    console.error('Error setting biometric preference:', error);
  }
};

/**
 * Gets if biometric prompt was already offered to the user.
 */
export const isOffered = async (): Promise<boolean> => {
  try {
    const key = await getPrefixedKey(BIOMETRIC_OFFERED_KEY);
    const value = await AsyncStorage.getItem(key);
    // Support fallback to legacy non-prefixed key
    if (value === null && key !== BIOMETRIC_OFFERED_KEY) {
      const legacyValue = await AsyncStorage.getItem(BIOMETRIC_OFFERED_KEY);
      if (legacyValue !== null) {
        // Migrate
        await AsyncStorage.setItem(key, legacyValue);
        return legacyValue === '1';
      }
    }
    return value === '1';
  } catch (error) {
    console.error('Error getting biometric offered preference:', error);
    return false;
  }
};

/**
 * Sets if biometric prompt was already offered to the user.
 */
export const setOffered = async (offered: boolean): Promise<void> => {
  try {
    const key = await getPrefixedKey(BIOMETRIC_OFFERED_KEY);
    await AsyncStorage.setItem(key, offered ? '1' : '0');
  } catch (error) {
    console.error('Error setting biometric offered preference:', error);
  }
};
