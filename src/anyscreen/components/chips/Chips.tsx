import { useEffect, useRef, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';

import { mix, springs } from '../../foundation';
import { Chip, type ChipIcon, DRAIN, FLOOD } from './Chip';
import { type Drop, makeDrop } from './drop';
import { flow, type Place } from './flow';

export type { ChipIcon };

export type ChipOption<T extends string = string> = {
  value: T;
  label: string;
  icon?: ChipIcon;
  /** How many there are of it. */
  count?: number;
  disabled?: boolean;
};

export type ChipsProps<T extends string = string> = {
  /** Words, or objects when a chip has an icon or a count, or is called something else than its value. */
  options: readonly (T | ChipOption<T>)[];
  /** The values that are chosen. */
  selected: readonly T[];
  /** Called with all that are chosen now, in the order of `options`. */
  onChange: (selected: T[]) => void;
  /** More than one at a time. Without it a tap moves the choice, and a tap on the chosen one clears it. */
  multiple?: boolean;
  /** What they are for, for example "Ingredients". Read out by VoiceOver and TalkBack. */
  label: string;
  /** Goes on in new rows. Without it they stay on one row that scrolls. */
  wrap?: boolean;
  /** The margin of the page, so that a row that scrolls runs on to the edge of the screen. */
  bleed?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Words to choose from. Colour runs over a chip from the finger. */
export function Chips<T extends string>({
  options,
  selected,
  onChange,
  multiple = false,
  label,
  wrap = false,
  bleed = 0,
  haptics = true,
  style,
}: ChipsProps<T>) {
  const chips = options.map((option): ChipOption<T> => (typeof option === 'string' ? { value: option, label: option } : option));
  const [outer, setOuter] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const room = wrap ? outer : Infinity;

  const [drops] = useState(() => new Map<string, Drop>());
  const dropOf = (value: T) => {
    const drop = drops.get(value) ?? makeDrop(selected.includes(value));
    drops.set(value, drop);
    return drop;
  };

  const measured = room > 0 && chips.every(({ value }) => widths[value]);
  const laid = measured ? flow(chips.map(({ value }) => widths[value]), room, HEIGHT, GAP) : null;

  // All of them move on one spring, so that no two ever overlap on the way.
  const trip = useSharedValue<{ from: Place[]; to: Place[] }>({ from: [], to: [] });
  const gone = useSharedValue(1);
  const places = useDerivedValue(() => {
    const { from, to } = trip.value;
    const p = gone.value;
    return to.map((end, i) => ({ x: mix(from[i].x, end.x, p), y: mix(from[i].y, end.y, p), width: mix(from[i].width, end.width, p) }));
  });

  const names = chips.map(({ value }) => value).join('\n');
  const plan = laid ? JSON.stringify(laid.places) : '';
  const before = useRef({ names: '', plan: '' });
  useEffect(() => {
    if (!plan || (before.current.plan === plan && before.current.names === names)) return;
    const to: Place[] = JSON.parse(plan);
    const were = before.current.names.split('\n');
    const now = places.value;
    // One that is new starts where it belongs.
    const from = names.split('\n').map((name, i) => now[were.indexOf(name)] ?? to[i]);
    const first = before.current.plan === '';
    before.current = { names, plan };
    trip.value = { from: first ? to : from, to };
    gone.value = first ? 1 : 0;
    if (!first) gone.value = withSpring(1, springs.settle);
  }, [names, plan, places, trip, gone]);

  const picked = selected.join('\n');
  useEffect(() => {
    const on = picked.split('\n');
    for (const [value, { flood }] of drops) {
      const chosen = on.includes(value);
      flood.value = withSpring(chosen ? 1 : 0, chosen ? FLOOD : DRAIN);
    }
  }, [picked, drops]);

  const toggle = (value: T) => {
    const on = selected.includes(value);
    if (!multiple) {
      const old = chips.findIndex((chip) => selected.includes(chip.value));
      // What is in the other one runs out on the side of the new one.
      if (!on && old >= 0) {
        const towards = chips.findIndex((chip) => chip.value === value) > old;
        dropOf(chips[old].value).spot.value = { x: towards ? places.value[old].width : 0, y: HEIGHT / 2 };
      }
      onChange(on ? [] : [value]);
    } else onChange(chips.map((chip) => chip.value).filter((v) => (v === value ? !on : selected.includes(v))));
  };

  const all = (
    <View style={{ width: wrap ? undefined : laid?.width, height: laid?.height ?? HEIGHT }}>
      {chips.map(({ value, disabled = false, ...chip }, index) => (
        <Chip
          key={value}
          {...chip}
          disabled={disabled}
          chosen={selected.includes(value)}
          role={multiple ? 'checkbox' : 'radio'}
          drop={dropOf(value)}
          index={index}
          places={places}
          height={HEIGHT}
          room={room}
          haptics={haptics}
          onPress={() => toggle(value)}
          onWidth={(width) => setWidths((was) => (was[value] === width ? was : { ...was, [value]: width }))}
        />
      ))}
    </View>
  );

  return (
    <View
      accessibilityRole={multiple ? undefined : 'radiogroup'}
      role={multiple ? 'group' : undefined}
      accessibilityLabel={label}
      onLayout={(e) => setOuter(e.nativeEvent.layout.width)}
      style={style}
    >
      {wrap ? (
        all
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginHorizontal: -bleed }}
          contentContainerStyle={{ paddingHorizontal: bleed }}
        >
          {all}
        </ScrollView>
      )}
    </View>
  );
}

const HEIGHT = 40;
const GAP = 8;
