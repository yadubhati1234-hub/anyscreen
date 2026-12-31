import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import { BackHandler, type HostInstance, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaInsetsContext, SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeScope, useTheme } from './theme';
import { useKeys } from './useKeys';

type Layer = { node: ReactNode; modal: boolean; above: boolean };

/** What is drawn over the app, in the order it was opened. What has to stay `above` comes last. */
class Layers {
  private map = new Map<string, Layer>();
  private listeners = new Set<() => void>();
  list: [string, Layer][] = [];
  host: RefObject<HostInstance | null> = { current: null };

  set(id: string, layer: Layer | null) {
    if (layer) this.map.set(id, layer);
    else this.map.delete(id);
    this.list = [...this.map].sort(([, a], [, b]) => Number(a.above) - Number(b.above));
    this.listeners.forEach((l) => l());
  }
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
  read = () => this.list;
}

const LayersContext = createContext<Layers | null>(null);

/**
 * Wrap your app in this once: high up, but inside your navigation and your stores, because what is drawn over
 * the app can only read contexts from above this. It is where sheets, toasts and menus are drawn, and
 * it sets up touch handling and safe areas if nothing above has.
 */
export function AnyscreenRoot({ children }: { children: ReactNode }) {
  const layers = useMemo(() => new Layers(), []);
  const insets = useContext(SafeAreaInsetsContext);
  const app = (
    <LayersContext.Provider value={layers}>
      <Stage layers={layers}>{children}</Stage>
    </LayersContext.Provider>
  );
  return (
    <GestureHandlerRootView style={styles.fill}>
      {insets ? app : <SafeAreaProvider>{app}</SafeAreaProvider>}
    </GestureHandlerRootView>
  );
}

function Stage({ layers, children }: { layers: Layers; children: ReactNode }) {
  const host = useRef<HostInstance>(null);
  layers.host = host;
  const list = useSyncExternalStore(layers.subscribe, layers.read, layers.read);
  const top = list.findLastIndex(([, l]) => l.modal);
  const covered = top >= 0;
  return (
    <View ref={host} collapsable={false} style={styles.fill}>
      <View
        style={styles.fill}
        accessibilityElementsHidden={covered}
        importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {list.map(([id, l], i) => (
        <View
          key={id}
          pointerEvents="box-none"
          accessibilityViewIsModal={l.modal}
          importantForAccessibility={i < top ? 'no-hide-descendants' : 'auto'}
          style={StyleSheet.absoluteFill}
        >
          {l.node}
        </View>
      ))}
    </View>
  );
}

type OverlayProps = {
  /** Keeps screen readers inside the overlay. For sheets, menus and full-screen photos, not for toasts. */
  modal?: boolean;
  /** Stays over sheets that open later, such as a toast at the top with its Undo. */
  above?: boolean;
  children: ReactNode;
};

/** Draws its children over the whole app, wherever it is placed. Mount it to open, unmount it to close. */
export function Overlay({ modal = false, above = false, children }: OverlayProps) {
  const layers = useContext(LayersContext);
  const theme = useTheme();
  const id = useId();
  if (!layers) throw new Error('Anyscreen: wrap your app in <AnyscreenRoot> before using sheets, toasts or menus.');
  useLayoutEffect(() => {
    layers.set(id, { modal, above, node: <ThemeScope theme={theme}>{children}</ThemeScope> });
  });
  useLayoutEffect(() => () => layers.set(id, null), [layers, id]);
  return null;
}

export type Box = { x: number; y: number; width: number; height: number };

/** Measures a view in the coordinates an `Overlay` draws in, so something can grow out of it. */
export function useMeasure() {
  const layers = useContext(LayersContext);
  return useMemo(
    () => (ref: RefObject<HostInstance | null>, done: (box: Box) => void) => {
      const host = layers?.host.current;
      if (!host || !ref.current) return;
      const view = ref.current;
      host.measureInWindow((hx, hy) => {
        view.measureInWindow((x, y, width, height) => done({ x: x - hx, y: y - hy, width, height }));
      });
    },
    [layers],
  );
}

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };

export function useInsets() {
  return useContext(SafeAreaInsetsContext) ?? NONE;
}

/** Android's back button or gesture, and Escape in a browser, while `active`. What was opened last closes first. */
export function useBack(active: boolean, onBack: () => void) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    if (!active) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => sub.remove();
  }, [active]);
  useKeys(active, (key) => {
    if (key === 'Escape') onBack();
    return key === 'Escape';
  });
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
