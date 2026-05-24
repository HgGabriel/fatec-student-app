import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  isBiometricAvailable,
  authenticate,
  isEnabled,
  setEnabled,
  isOffered,
  setOffered,
} from '../biometric';
import { getUserId } from '../userSession';

// Mock dependencies
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

jest.mock('../userSession', () => ({
  getUserId: jest.fn(),
}));

const mockLocalAuthentication = LocalAuthentication as jest.Mocked<typeof LocalAuthentication>;
const mockGetUserId = getUserId as jest.Mock;
const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('Biometric Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUserId.mockResolvedValue('user-123');
  });

  describe('isBiometricAvailable', () => {
    it('should return true if hardware is present and user is enrolled', async () => {
      mockLocalAuthentication.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuthentication.isEnrolledAsync.mockResolvedValue(true);

      const result = await isBiometricAvailable();
      expect(result).toBe(true);
      expect(mockLocalAuthentication.hasHardwareAsync).toHaveBeenCalled();
      expect(mockLocalAuthentication.isEnrolledAsync).toHaveBeenCalled();
    });

    it('should return false if hardware is missing', async () => {
      mockLocalAuthentication.hasHardwareAsync.mockResolvedValue(false);
      mockLocalAuthentication.isEnrolledAsync.mockResolvedValue(true);

      const result = await isBiometricAvailable();
      expect(result).toBe(false);
    });

    it('should return false if user is not enrolled', async () => {
      mockLocalAuthentication.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuthentication.isEnrolledAsync.mockResolvedValue(false);

      const result = await isBiometricAvailable();
      expect(result).toBe(false);
    });
  });

  describe('authenticate', () => {
    it('should return success true when authentication succeeds', async () => {
      mockLocalAuthentication.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuthentication.isEnrolledAsync.mockResolvedValue(true);
      mockLocalAuthentication.authenticateAsync.mockResolvedValue({
        success: true,
      } as any);

      const result = await authenticate('Test reason');
      expect(result).toEqual({ success: true, error: undefined });
      expect(mockLocalAuthentication.authenticateAsync).toHaveBeenCalledWith({
        promptMessage: 'Test reason',
        fallbackLabel: 'Usar Senha',
        disableDeviceFallback: false,
      });
    });

    it('should return success false and error code when authentication fails', async () => {
      mockLocalAuthentication.hasHardwareAsync.mockResolvedValue(true);
      mockLocalAuthentication.isEnrolledAsync.mockResolvedValue(true);
      mockLocalAuthentication.authenticateAsync.mockResolvedValue({
        success: false,
        error: 'user_cancel',
      } as any);

      const result = await authenticate('Test reason');
      expect(result).toEqual({ success: false, error: 'user_cancel' });
    });

    it('should return success false if biometrics is not available', async () => {
      mockLocalAuthentication.hasHardwareAsync.mockResolvedValue(false);

      const result = await authenticate('Test reason');
      expect(result).toEqual({ success: false, error: 'not_available' });
      expect(mockLocalAuthentication.authenticateAsync).not.toHaveBeenCalled();
    });
  });

  describe('isEnabled and setEnabled', () => {
    it('should retrieve preference with user-prefixed key', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('1');

      const result = await isEnabled();
      expect(result).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@biometric_enabled:user-123');
    });

    it('should save preference with user-prefixed key', async () => {
      await setEnabled(true);
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@biometric_enabled:user-123', '1');

      await setEnabled(false);
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@biometric_enabled:user-123', '0');
    });

    it('should fallback and migrate legacy non-prefixed key if prefixed key is missing', async () => {
      // First get on prefixed key returns null
      mockAsyncStorage.getItem
        .mockResolvedValueOnce(null) // for '@biometric_enabled:user-123'
        .mockResolvedValueOnce('1'); // fallback lookup for '@biometric_enabled'

      const result = await isEnabled();
      expect(result).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@biometric_enabled:user-123');
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@biometric_enabled');
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@biometric_enabled:user-123', '1');
    });
  });

  describe('isOffered and setOffered', () => {
    it('should retrieve preference with user-prefixed key', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('1');

      const result = await isOffered();
      expect(result).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@biometric_offered:user-123');
    });

    it('should save preference with user-prefixed key', async () => {
      await setOffered(true);
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@biometric_offered:user-123', '1');
    });

    it('should fallback and migrate legacy non-prefixed key if prefixed key is missing', async () => {
      mockAsyncStorage.getItem
        .mockResolvedValueOnce(null) // prefixed
        .mockResolvedValueOnce('1'); // legacy non-prefixed

      const result = await isOffered();
      expect(result).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@biometric_offered:user-123');
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@biometric_offered');
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@biometric_offered:user-123', '1');
    });
  });
});
