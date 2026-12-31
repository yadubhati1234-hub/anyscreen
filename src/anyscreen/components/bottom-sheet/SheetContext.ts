import { createContext, useContext, useRef } from 'react';
import type { LayoutChangeEvent, ScrollViewProps } from 'react-native';
import type { PanGesture } from 'react-native-gesture-handler';
import { type SharedValue, useSharedValue } from 'react-native-reanimated';

/** What a sheet and the list inside it tell each other. All of it is used on the UI thread. */
export type SheetList = {
  /** This touch came down on the list, so what the finger does is shared between the two. */
  touched: SharedValue<boolean>;
  /** How far the list should be scrolled. */
  at: SharedValue<number>;
  /** How far it can be scrolled at all. */
  reach: SharedValue<number>;
  /** For how many more touches the list is put at `at`, instead of going where its own scrolling takes it. */
  led: SharedValue<number>;
  /** The speed the finger left the list with, in points per second, down is positive. */
  thrown: SharedValue<number>;
};

type Sheet = {
  pan: PanGesture;
  list: SheetList;
  /** How much of the sheet's lower end is covered by the footer and the home indicator. */
  foot: number;
};

export const SheetContext = createContext<Sheet | null>(null);

export function useSheet() {
  const sheet = useContext(SheetContext);
  if (!sheet) throw new Error('Anyscreen: put <SheetScrollView> inside a <BottomSheet>.');
  return sheet;
}

export function useSheetList(): SheetList {
  return {
    touched: useSharedValue(false),
    at: useSharedValue(0),
    reach: useSharedValue(0),
    led: useSharedValue(0),
    thrown: useSharedValue(0),
  };
}

/** Keeps `reach` up to date, and passes the events on. */
export function useReach({ reach }: SheetList, { onLayout, onContentSizeChange }: ScrollViewProps) {
  const size = useRef({ box: 0, content: 0 });
  const measure = (part: Partial<typeof size.current>) => {
    Object.assign(size.current, part);
    reach.value = Math.max(0, size.current.content - size.current.box);
  };
  return {
    onLayout: (e: LayoutChangeEvent) => {
      measure({ box: e.nativeEvent.layout.height });
      onLayout?.(e);
    },
    onContentSizeChange: (width: number, height: number) => {
      measure({ content: height });
      onContentSizeChange?.(width, height);
    },
  };
}
