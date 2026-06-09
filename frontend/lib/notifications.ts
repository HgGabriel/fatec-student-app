/**
 * Push Notifications Utility
 *
 * Handles Expo push notification registration and setup.
 * Requests user permission and registers the device token with the backend.
 *
 * @module lib/notifications
 */

import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { api } from './api';
import { isRunningInExpoGo } from 'expo';

// Conditional require for expo-notifications to prevent crash on Expo Go SDK 53+
let Notifications: any;

if (Platform.OS !== 'web' && !isRunningInExpoGo()) {
  Notifications = require('expo-notifications');
} else {
  Notifications = {
    AndroidImportance: {
      HIGH: 4,
    },
    getPermissionsAsync: async () => ({ status: 'denied' }),
    requestPermissionsAsync: async () => ({ status: 'denied' }),
    getExpoPushTokenAsync: async () => ({ data: null }),
    setNotificationChannelAsync: async () => {},
    setNotificationHandler: () => {},
    scheduleNotificationAsync: async () => null,
    addNotificationReceivedListener: () => ({ remove: () => {} }),
    addNotificationResponseReceivedListener: () => ({ remove: () => {} }),
  };
}

// Garante que notificações locais apareçam mesmo com o app em primeiro plano.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const PUSH_TOKEN_ID_KEY = '@appfatec:pushTokenId';

/**
 * Requests user permission and registers the device for push notifications.
 * Returns the Expo push token if successful, null otherwise.
 *
 * Non-blocking: permission denial or registration failure logs error but does not throw.
 * Safe to call multiple times — backend handles idempotent token registration.
 *
 * S9: Sets up Android notification channel for Android 8+.
 *
 * @async
 * @function registerForPushNotifications
 * @returns {Promise<string | null>} Expo push token or null on failure
 */
export async function registerForPushNotifications(): Promise<string | null> {
  try {
    // Skip on web platform
    if (Platform.OS === 'web') {
      console.log('Push notifications: running on web, skipping');
      return null;
    }

    // Check if device is physical (push notifications require real device)
    if (!Device.isDevice) {
      console.log('Push notifications: running on simulator/emulator, skipping');
      return null;
    }

    // S9: Create Android notification channel (required for Android 8+)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Padrão',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#B20000',
      });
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

    // S8: Get the token with projectId for EAS Build compatibility
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    console.log('Expo push token:', tokenResponse.data);

    return tokenResponse.data;
  } catch (err) {
    console.error('Error registering for push notifications:', err);
    return null;
  }
}

/**
 * Registers the push token with the backend API.
 * Called after successful registerForPushNotifications().
 *
 * B11: Persists the backend tokenId in AsyncStorage for use during logout.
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
    const response = await api.post('/api/notifications/register', {
      expoPushToken: token,
      deviceId,
    });
    console.log('Token registered with backend:', response.data);

    // B11: Persist tokenId for logout cleanup
    if (response.data?.token?.id) {
      await AsyncStorage.setItem(PUSH_TOKEN_ID_KEY, response.data.token.id);
    }
  } catch (err) {
    console.error('Error registering token with backend:', err);
    // Non-blocking: do not throw, allow app to continue
  }
}

/**
 * Retrieves the persisted push token ID from AsyncStorage.
 *
 * @async
 * @function getSavedPushTokenId
 * @returns {Promise<string | null>} Token ID or null
 */
export async function getSavedPushTokenId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PUSH_TOKEN_ID_KEY);
  } catch (err) {
    console.error('Error reading push token ID:', err);
    return null;
  }
}

/**
 * Unregisters the push token from the backend and clears local storage.
 * Called during logout.
 *
 * @async
 * @function deleteTokenFromBackend
 * @param {string} tokenId - Token ID from backend response
 * @returns {Promise<void>}
 */
export async function deleteTokenFromBackend(tokenId: string): Promise<void> {
  try {
    const response = await api.delete(`/api/notifications/register/${tokenId}`);
    console.log('Token deleted from backend:', response.data);
  } catch (err) {
    console.error('Error deleting token from backend:', err);
    // Non-blocking: do not throw, allow logout to proceed
  } finally {
    // Always clear local storage
    await AsyncStorage.removeItem(PUSH_TOKEN_ID_KEY);
  }
}

/**
 * Dispara uma notificação LOCAL informando que um plano de estudos ficou pronto.
 *
 * Usada pelo chat de IA após criar o plano. O `data` segue o mesmo formato das
 * notificações de plano vindas do n8n, então o toque é roteado para `/plano/[id]`
 * por `setupNotificationListeners`.
 *
 * Não-bloqueante: falhas (permissão negada, simulador, web) apenas logam.
 *
 * @async
 * @function presentStudyPlanNotification
 * @param {string} planId - ID do StudyPlan criado.
 * @param {string} subjectName - Nome da disciplina, para o corpo da notificação.
 */
export async function presentStudyPlanNotification(
  planId: string,
  subjectName: string
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Plano de estudos pronto 📚',
        body: `Seu plano de ${subjectName} está disponível.`,
        data: { type: 'study_plan', studyPlanId: planId, refId: planId },
      },
      trigger: null, // imediata
    });
  } catch (err) {
    console.error('Error presenting study plan notification:', err);
  }
}

/**
 * Sets up notification event listeners for when notifications are received.
 * Routes to appropriate screen based on notification type.
 *
 * Notification payload structure:
 * {
 *   type: 'activity' | 'message' | 'grade' | 'study_plan',
 *   refId: string (reference ID for context),
 *   studyPlanId?: string (when type === 'study_plan')
 * }
 *
 * B5: Returns cleanup function (not void) for useEffect compatibility.
 *
 * @function setupNotificationListeners
 * @param {Function} navigateToScreen - Navigation function to route to screens
 * @returns {() => void} Cleanup function to remove listeners
 */
export function setupNotificationListeners(
  navigateToScreen: (screen: string, params?: Record<string, any>) => void
): () => void {
  // Skip on web platform
  if (Platform.OS === 'web') {
    return () => {};
  }

  // Handle notification received while app is in foreground
  const foregroundSubscription = Notifications.addNotificationReceivedListener(
    (notification: any) => {
      console.log('Notification received (foreground):', notification);
      // Notification is shown automatically; data is in notification.request.content.data
    }
  );

  // Handle user interaction with notification (tap)
  const backgroundSubscription = Notifications.addNotificationResponseReceivedListener(
    (response: any) => {
      const { type, refId, studyPlanId } = response.notification.request.content.data;
      console.log('Notification tapped:', { type, refId, studyPlanId });

      // Route based on notification type
      if (type === 'activity') {
        navigateToScreen('calendario');
      } else if (type === 'message') {
        navigateToScreen('mensagens', { userId: refId });
      } else if (type === 'grade') {
        navigateToScreen('notas');
      } else if (type === 'study_plan') {
        navigateToScreen('plano/[id]', { id: studyPlanId ?? refId });
      }
    }
  );

  return () => {
    foregroundSubscription.remove();
    backgroundSubscription.remove();
  };
}
