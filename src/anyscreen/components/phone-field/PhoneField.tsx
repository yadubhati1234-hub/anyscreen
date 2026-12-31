import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, type StyleProp, StyleSheet, Text, TextInput, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, play, Press, Roll, roomFor, spring, springs, tabular, type, useInsets, useTheme } from '../../foundation';
import { BottomSheet, SheetScrollView } from '../bottom-sheet';
import { countries as ALL, type Country } from './countries';
import { Field } from '../../foundation/kit';
import { complete, read, rest, write } from './number';

export type PhoneFieldProps = {
  label?: string;
  /** The country, as two letters. */
  country: string;
  /** Digits only, without the code. */
  value: string;
  /** `full` is the number to store and to dial, such as "+4791234567". */
  onChange: (value: { country: string; digits: string; full: string; complete: boolean }) => void;
  countries?: readonly Country[];
  /** At the top of the list: where most of your people live. */
  first?: readonly string[];
  /** What is wrong with it. Stands under the line. */
  error?: string | null;
  words?: { choose: string; close: string; search?: string; none?: string };
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const ENGLISH = { choose: 'Choose a country', close: 'Close', search: 'Search countries', none: 'No country by that name' };
const DRAW = spring(0.5, 0.9);

/** A phone number that writes itself in the way of its country. The digits still missing are there already, in a faint tone. */
export function PhoneField({ label = 'Phone number', country, value, onChange, countries = ALL, first = [], error, words = ENGLISH, haptics = true, style }: PhoneFieldProps) {
  const theme = useTheme();
  const insets = useInsets();
  const { height } = useWindowDimensions();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [open, setOpen] = useState(false);
  const [wanted, setWanted] = useState('');
  const [abroad, setAbroad] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [width, setWidth] = useState(0);
  const now = countries.find((c) => c.iso === country) ?? countries[0];
  const done = complete(value, now);
  const shown = abroad ?? write(value, now.shape);
  // As large as the longest number of this country allows.
  const size = Math.min(34, (width - 8) / (now.shape.length * 0.62));

  const tell = (c: Country, digits: string) => onChange({ country: c.iso, digits, full: digits ? `+${c.code}${digits}` : '', complete: complete(digits, c) });
  const typed = (text: string) => {
    // Someone who starts with a plus gives the country as well. It stays as typed until that is clear.
    if (/^\s*(\+|00)/.test(text)) {
      const got = read(text, now, countries);
      if (!got.digits) {
        setAbroad(text);
        return;
      }
      setAbroad(null);
      if (haptics && got.country !== now) play('notch');
      tell(got.country, got.digits);
      return;
    }
    setAbroad(null);
    let { digits } = read(text, now, countries);
    // The space before the cursor went, but it is the digit before it that was meant.
    if (digits === value && text.length < shown.length) digits = digits.slice(0, -1);
    tell(now, digits);
  };

  const was = useRef(done);
  useEffect(() => {
    if (done && !was.current && haptics) play('confirm');
    was.current = done;
  }, [done, haptics]);
  const drawn = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    drawn.value = withSpring(done ? 1 : value.length / (now.shape.split('#').length - 1), done ? DRAW : springs.track);
  }, [done, value.length, now, drawn]);
  const line = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0, Math.min(1, drawn.value)) }], opacity: drawn.value > 0.002 ? 1 : 0 }));

  const order = [...countries.filter((c) => first.includes(c.iso)), ...countries.filter((c) => !first.includes(c.iso))];
  const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ask = plain(wanted.trim().replace(/^\+/, ''));
  const found = ask ? order.filter((c) => plain(c.name).split(' ').some((w) => w.startsWith(ask)) || plain(c.name).startsWith(ask) || c.code.startsWith(ask)) : order;
  const face = { fontSize: size, lineHeight: size * 1.3, letterSpacing: -size * 0.02, fontWeight: '600' as const };
  return (
    <View style={style}>
      <Text style={[type.small, { color: theme.quiet }]}>{label}</Text>
      <Press accessibilityLabel={`${now.name}, +${now.code}`} accessibilityHint={words.choose} onPress={() => { setWanted(''); setOpen(true); }} style={[styles.country, { backgroundColor: theme.well }]}>
        <Text style={[type.label, { color: theme.ink }]}>{now.name}</Text>
        <Roll text={`+${now.code}`} value={Number(now.code)} size={17} color={theme.quiet} style={{ width: roomFor(`+${now.code}`, 17) }} />
        <Icon name="chevron-down" size={14} color={theme.quiet} />
      </Press>
      <Pressable accessible={false} tabIndex={-1} onPress={() => field.current?.focus()} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.row}>
        {width ? (
          <View style={[styles.number, { height: face.lineHeight }]}>
            <Text aria-hidden pointerEvents="none" allowFontScaling={false} numberOfLines={1} style={[face, tabular, styles.over]}>
              <Text style={styles.clear}>{shown}</Text>
              <Text style={{ color: theme.faint }}>{abroad === null ? rest(value, now.shape) : ''}</Text>
            </Text>
            <TextInput
              ref={field}
              accessibilityLabel={label}
              accessibilityHint={`+${now.code}`}
              value={shown}
              onChangeText={typed}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false);
                setAbroad(null);
              }}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              allowFontScaling={false}
              cursorColor={theme.slab}
              selectionColor={theme.slab}
              style={[face, tabular, styles.input, { color: theme.ink, lineHeight: undefined }, WEB]}
            />
          </View>
        ) : null}
      </Pressable>
      <View style={[styles.line, { backgroundColor: focused ? theme.faint : theme.line }]}>
        <Animated.View style={[styles.ink, { backgroundColor: error ? theme.bad : done ? theme.slab : theme.ink }, line]} />
      </View>
      {error ? <Text accessibilityRole="alert" style={[type.small, styles.error, { color: theme.bad }]}>{error}</Text> : null}
      <BottomSheet open={open} onClose={() => setOpen(false)} label={words.choose} stops={[0.6, 0.92]} header={<Field label={words.search ?? 'Search countries'} icon="search" value={wanted} onChangeText={setWanted} autoCorrect={false} style={styles.search} />}>
        <SheetScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: height }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          {found.length ? null : <Text style={[type.body, styles.none, { color: theme.quiet }]}>{words.none ?? 'No country by that name'}</Text>}
          {found.map((c, i) => (
            <Press
              key={c.iso}
              row={LIT}
              accessibilityRole="button"
              accessibilityLabel={`${c.name}, +${c.code}`}
              accessibilityState={{ selected: c.iso === now.iso }}
              onPress={() => {
                if (haptics) play('tick');
                setOpen(false);
                tell(c, read(value, c, countries).digits);
              }}
              style={[styles.choice, { borderColor: theme.line, borderBottomWidth: !ask && first.length && i === first.length - 1 ? 1 : 0 }]}
            >
              <Text style={[type.label, styles.name, { color: theme.ink }]}>{c.name}</Text>
              <Text style={[type.body, tabular, { color: theme.quiet }]}>+{c.code}</Text>
              <View style={styles.tick}>{c.iso === now.iso ? <Icon name="check" size={20} weight={2.4} color={theme.tint} /> : null}</View>
            </Press>
          ))}
        </SheetScrollView>
      </BottomSheet>
    </View>
  );
}

const LIT = { left: 10, right: 10, top: 2, bottom: 2, borderRadius: 14 };
const WEB = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

const styles = StyleSheet.create({
  country: { alignSelf: 'flex-start', height: 44, borderRadius: 22, paddingHorizontal: 16, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { paddingTop: 16, paddingBottom: 10 },
  number: { justifyContent: 'center' },
  over: { position: 'absolute', left: 0, top: 0 },
  clear: { color: 'transparent' },
  input: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, padding: 0, borderWidth: 0, backgroundColor: 'transparent', textAlignVertical: 'center' },
  line: { height: 2 },
  ink: { flex: 1, transformOrigin: 'left' },
  choice: { height: 56, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1 },
  tick: { width: 20 },
  search: { paddingHorizontal: 20, paddingBottom: 10 },
  none: { textAlign: 'center', paddingVertical: 40 },
  error: { marginTop: 8 },
});
