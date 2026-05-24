import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAuthToken } from './api';
import { removeUserId } from './userSession';

// Storage key for JWT token
const TOKEN_KEY = '@appfatec:token';

/**
 * Store JWT token in AsyncStorage
 * @param token JWT token string
 */
export const storeToken = async (token: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    // Also set token in API client
    setAuthToken(token);
  } catch (error) {
    console.error('Error storing token:', error);
    throw new Error('Failed to store authentication token');
  }
};

/**
 * Retrieve JWT token from AsyncStorage
 * @returns JWT token string or null if not found
 */
export const getToken = async (): Promise<string | null> => {
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    return token;
  } catch (error) {
    console.error('Error retrieving token:', error);
    return null;
  }
};

/**
 * Remove JWT token from AsyncStorage (logout)
 */
export const removeToken = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
    // Also remove token from API client
    setAuthToken(null);
    // Also clear user session data
    await removeUserId();
  } catch (error) {
    console.error('Error removing token:', error);
    throw new Error('Failed to remove authentication token');
  }
};

/**
 * Check if user is authenticated by verifying token existence in AsyncStorage.
 *
 * ⚠️ NÃO valida o token com o servidor — apenas verifica se existe um valor
 * armazenado. Um token expirado ou revogado retorna `true` aqui.
 * Para validação real, chame uma rota autenticada (ex.: `fetchStudentData()`)
 * e trate o 401 de resposta.
 *
 * @returns true if a token string is stored, false otherwise
 */
export const isAuthenticated = async (): Promise<boolean> => {
  try {
    const token = await getToken();
    return token !== null && token.length > 0;
  } catch (error) {
    console.error('Error checking authentication:', error);
    return false;
  }
};

/**
 * Initialize authentication by loading stored token
 * Should be called on app startup
 */
export const initializeAuth = async (): Promise<void> => {
  try {
    const token = await getToken();
    if (token) {
      setAuthToken(token);
    }
  } catch (error) {
    console.error('Error initializing auth:', error);
  }
};
