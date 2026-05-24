import { useState, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';

export interface UseNetworkStatusReturn {
  isConnected: boolean | null;
}

/**
 * Hook to track network connectivity status
 * @returns Object with isConnected status
 */
export const useNetworkStatus = (): UseNetworkStatusReturn => {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);

  useEffect(() => {
    // Fetch initial status
    NetInfo.fetch().then((state) => {
      setIsConnected(state.isConnected);
    });

    // Subscribe to network state changes
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return { isConnected };
};
