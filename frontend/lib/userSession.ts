/**
 * User Session Utility
 *
 * Manages persistent storage of user identity (userId) for use
 * across the app without requiring a full API call.
 *
 * The userId is stored at login from the LoginResponse and cleared on logout.
 *
 * @module lib/userSession
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEMO_MODE, DEMO_USER_ID } from './demo';

const USER_ID_KEY = '@appfatec:userId';

/**
 * Stores the user ID in AsyncStorage.
 * Called after successful login.
 *
 * @param id - User ID from login response
 */
export const storeUserId = async (id: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(USER_ID_KEY, id);
  } catch (error) {
    console.error('Error storing userId:', error);
  }
};

/**
 * Retrieves the stored user ID.
 *
 * @returns User ID string or null if not stored
 */
export const getUserId = async (): Promise<string | null> => {
  if (DEMO_MODE) return DEMO_USER_ID;
  try {
    return await AsyncStorage.getItem(USER_ID_KEY);
  } catch (error) {
    console.error('Error retrieving userId:', error);
    return null;
  }
};

/**
 * Removes the stored user ID.
 * Called during logout.
 */
export const removeUserId = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(USER_ID_KEY);
  } catch (error) {
    console.error('Error removing userId:', error);
  }
};
