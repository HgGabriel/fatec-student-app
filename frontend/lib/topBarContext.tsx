import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  useSharedValue,
  useAnimatedScrollHandler,
  type SharedValue,
} from 'react-native-reanimated';
import { useIsFocused } from 'expo-router/react-navigation';

export interface TopBarConfig {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  collapsible?: boolean;
  /**
   * Set to true for screens that are pushed on top of the tab stack (perfil,
   * calendario, notificacoes, disciplina/[id]). TopBar reads this to decide
   * whether to show a back button — without calling usePathname(), which would
   * require a stable navigation context during theme-change re-renders.
   */
  isNested?: boolean;
}

interface TopBarContextValue {
  config: TopBarConfig;
  setConfig: (next: TopBarConfig) => void;
  scrollY: SharedValue<number>;
}

const DEFAULT_CONFIG: TopBarConfig = { title: '', collapsible: true };

const TopBarContext = createContext<TopBarContextValue | null>(null);

export function TopBarProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<TopBarConfig>(DEFAULT_CONFIG);
  const scrollY = useSharedValue(0);

  const value = useMemo<TopBarContextValue>(
    () => ({ config, setConfig, scrollY }),
    [config, scrollY]
  );

  return <TopBarContext.Provider value={value}>{children}</TopBarContext.Provider>;
}

function useTopBarContext(): TopBarContextValue {
  const ctx = useContext(TopBarContext);
  if (!ctx) {
    throw new Error('useTopBar* hooks must be used inside <TopBarProvider>');
  }
  return ctx;
}

/**
 * Publishes the top bar configuration for the current screen.
 * Each screen calls this once; the latest call wins on route change.
 * Also resets scroll-driven collapse so a freshly mounted screen
 * starts with the bar fully expanded.
 *
 * If passing `actions` (a ReactNode), wrap it in `useMemo` so the
 * reference is stable across renders — otherwise this effect re-fires
 * every render.
 */
export function useTopBar(config: TopBarConfig) {
  const { setConfig, scrollY } = useTopBarContext();
  const { title, subtitle, actions, collapsible, isNested } = config;
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused) {
      scrollY.value = 0;
      setConfig({ title, subtitle, actions, collapsible, isNested });
    }
  }, [isFocused, title, subtitle, actions, collapsible, isNested, setConfig, scrollY]);
}

/**
 * Returns the raw shared scroll value.
 * Prefer `useTopBarScrollHandler` for connecting to scroll containers.
 */
export function useTopBarScroll(): SharedValue<number> {
  return useTopBarContext().scrollY;
}

/**
 * Returns a worklet-based scroll handler that feeds the top bar shared value
 * **on the UI thread** — no JS bridge crossing on every scroll frame.
 *
 * Use with `Animated.ScrollView` (from `react-native-reanimated`):
 *   ```tsx
 *   const scrollHandler = useTopBarScrollHandler();
 *   <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} />
 *   ```
 *
 * For `FlashList`, pass `renderScrollComponent`:
 *   ```tsx
 *   <FlashList
 *     renderScrollComponent={(props) => <Animated.ScrollView {...props} />}
 *     onScroll={scrollHandler}
 *     scrollEventThrottle={16}
 *   />
 *   ```
 */
export function useTopBarScrollHandler() {
  const { scrollY } = useTopBarContext();
  return useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });
}

/**
 * Returns a plain JS callback that updates the top bar scroll position.
 * Use this with FlashList instead of `useTopBarScrollHandler`, because
 * Reanimated worklet handlers are not callable via `.call()` on web
 * (FlashList's RecyclerView does `onScroll.call(this, e)` internally).
 */
export function useTopBarScrollCallback() {
  const { scrollY } = useTopBarContext();
  return useCallback(
    (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      scrollY.value = e.nativeEvent.contentOffset.y;
    },
    [scrollY]
  );
}

export function useTopBarState(): TopBarContextValue {
  return useTopBarContext();
}
