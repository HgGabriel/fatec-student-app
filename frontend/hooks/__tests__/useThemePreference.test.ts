import { renderHook, act, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme as useRNColorScheme } from 'react-native';
import { useThemePreference } from '../useThemePreference';

// Mock nativewind's useColorScheme
const mockSetColorScheme = jest.fn();
jest.mock('nativewind', () => ({
  useColorScheme: () => ({
    setColorScheme: mockSetColorScheme,
  }),
}));

// Mock react-native's useColorScheme
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  default: jest.fn(() => 'light'),
}));

const mockRNColorScheme = useRNColorScheme as jest.Mock;
const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('useThemePreference Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRNColorScheme.mockReturnValue('light');
  });

  it('should initialize with loading: true and default to system theme', async () => {
    mockAsyncStorage.getItem.mockResolvedValue(null);

    const { result } = renderHook(() => useThemePreference());

    expect(result.current.loading).toBe(true);
    expect(result.current.themePreference).toBe('system');

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockSetColorScheme).toHaveBeenCalledWith('light');
  });

  it('should load theme preference from AsyncStorage', async () => {
    mockAsyncStorage.getItem.mockResolvedValue('dark');

    const { result } = renderHook(() => useThemePreference());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.themePreference).toBe('dark');
    expect(mockSetColorScheme).toHaveBeenCalledWith('dark');
  });

  it('should react to system theme changes when theme preference is system', async () => {
    mockAsyncStorage.getItem.mockResolvedValue('system');
    mockRNColorScheme.mockReturnValue('dark');

    const { result } = renderHook(() => useThemePreference());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.themePreference).toBe('system');
    expect(mockSetColorScheme).toHaveBeenCalledWith('dark');
  });

  it('should save theme preference to AsyncStorage and update state when setThemePreference is called', async () => {
    mockAsyncStorage.getItem.mockResolvedValue('light');

    const { result } = renderHook(() => useThemePreference());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.themePreference).toBe('light');

    await act(async () => {
      await result.current.setThemePreference('dark');
    });

    expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@color_scheme_pref', 'dark');
    expect(result.current.themePreference).toBe('dark');
    expect(mockSetColorScheme).toHaveBeenCalledWith('dark');
  });
});
