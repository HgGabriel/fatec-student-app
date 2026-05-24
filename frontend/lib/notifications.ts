/**
 * Push Notifications Utility
 *
 * Handles Expo push notification registration and setup.
 * Requests user permission and registers the device token with the backend.
 *
 * @module lib/notifications
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { api } from './api';

/**
 * Requests user permission and registers the device for push notifications.
 * Returns the Expo push token if successful, null otherwise.
 *
 * Non-blocking: permission denial or registration failure logs error but does not throw.
 * Safe to call multiple times — backend handles idempotent token registration.
 *
 * @async
 * @function registerForPushNotifications
 * @returns {Promise<string | null>} Expo push token or null on failure
 */
export async function registerForPushNotifications(): Promise<string | null> {
  try {
    // Check if device is physical (push notifications require real device)
    if (!Device.isDevice) {
      console.log('Push notifications: running on simulator/emulator, skipping');
      return null;
    }

    // Request permission
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission denied');
      return null;
    }

    // Get the token
    const token = await Notifications.getExpoPushTokenAsync();
    console.log('Expo push token:', token.data);

    return token.data;
  } catch (err) {
    console.error('Error registering for push notifications:', err);
    return null;
  }
}

/**
 * Registers the push token with the backend API.
 * Called after successful registerForPushNotifications().
 *
 * @async
 * @function registerTokenWithBackend
 * @param {string} token - Expo push token
 * @param {string} [deviceId] - Optional device identifier
 * @returns {Promise<void>}
 */
export async function registerTokenWithBackend(
  token: string,
  deviceId?: string
): Promise<void> {
  try {
    const response = await api.post('/notifications/register', {
      expoPushToken: token,
      deviceId,
    });
    console.log('Token registered with backend:', response.data);
  } catch (err) {
    console.error('Error registering token with backend:', err);
    // Non-blocking: do not throw, allow app to continue
  }
}

/**
 * Unregisters the push token from the backend.
 * Called during logout.
 *
 * @async
 * @function deleteTokenFromBackend
 * @param {string} tokenId - Token ID from backend response
 * @returns {Promise<void>}
 */
export async function deleteTokenFromBackend(tokenId: string): Promise<void> {
  try {
    const response = await api.delete(`/notifications/register/${tokenId}`);
    console.log('Token deleted from backend:', response.data);
  } catch (err) {
    console.error('Error deleting token from backend:', err);
    // Non-blocking: do not throw, allow logout to proceed
  }
}

/**
 * Sets up notification event listeners for when notifications are received.
 * Routes to appropriate screen based on notification type.
 *
 * Notification payload structure:
 * {
 *   type: 'activity' | 'message' | 'grade',
 *   refId: string (reference ID for context)
 * }
 *
 * @function setupNotificationListeners
 * @param {Function} navigateToScreen - Navigation function to route to screens
 * @returns {void}
 */
export function setupNotificationListeners(
  navigateToScreen: (screen: string, params?: Record<string, any>) => void
): void {
  // Handle notification received while app is in foreground
  const foregroundSubscription = Notifications.addNotificationReceivedListener(
    (notification) => {
      console.log('Notification received (foreground):', notification);
      // Notification is shown automatically; data is in notification.request.content.data
    }
  );

  // Handle user interaction with notification (tap)
  const backgroundSubscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const { type, refId } = response.notification.request.content.data;
      console.log('Notification tapped:', { type, refId });

      // Route based on notification type
      if (type === 'activity') {
        navigateToScreen('calendario');
      } else if (type === 'message') {
        navigateToScreen('mensagens', { userId: refId });
      } else if (type === 'grade') {
        navigateToScreen('notas');
      }
    }
  );

  return () => {
    foregroundSubscription.remove();
    backgroundSubscription.remove();
  };
}
