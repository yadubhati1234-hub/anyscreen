import { type ComponentRef, type ReactNode, type Ref, useEffect, useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { alpha, Icon, type IconName, play, Press, useTheme } from '..';
import { Arrive, fill, R, styles as s, T } from './kit';

/** A title, a line under it, and room for a key at the end. */
export function Head({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <View style={[s.between, { gap: 12, minHeight: 40 }]}>
      <View style={s.fill}>
        <T as="title" numberOfLines={1}>{title}</T>
        {sub ? <T as="small" tone="quiet" even>{sub}</T> : null}
      </View>
      {children}
    </View>
  );
}

/** One line to type in. What is wrong with it stands under it, and only once it is known. */
export function Field({ label, error, icon, end, field, style, ...rest }: TextInputProps & { label: string; error?: string | null; icon?: IconName; end?: ReactNode; field?: Ref<ComponentRef<typeof TextInput>> }) {
  const theme = useTheme();
  return (
    <View style={[{ gap: 6 }, style]}>
      <View style={[styles.field, { backgroundColor: fill(theme), borderColor: error ? theme.bad : 'transparent' }]}>
        {icon ? <Icon name={icon} size={18} weight={1.9} color={theme.quiet} /> : null}
        <TextInput ref={field} accessibilityLabel={label} placeholder={label} placeholderTextColor={theme.quiet} {...rest} style={[styles.input, rest.multiline && styles.lines, { color: theme.ink }]} />
        {end}
      </View>
      {error ? (
        <Arrive from={-3}>
          <T as="small" accessibilityRole="alert" tone="bad" style={{ paddingLeft: 2 }}>{error}</T>
        </Arrive>
      ) : null}
    </View>
  );
}

/** What has just been done, in words, with the way back beside it. `seconds` counts down and then calls `onGone`. */
export function Told({ children, tone = 'plain', action = 'Undo', onAction, seconds, onGone }: { children: string; tone?: 'plain' | 'good'; action?: string; onAction?: () => void; seconds?: number; onGone?: () => void }) {
  const theme = useTheme();
  const [left, setLeft] = useState(seconds ?? 0);
  useEffect(() => {
    if (!seconds) return;
    if (left <= 0) return onGone?.();
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left, seconds]);
  const paint = tone === 'good' ? theme.good : theme.ink;
  return (
    <Arrive style={[styles.told, { backgroundColor: tone === 'good' ? alpha(theme.good, theme.dark ? 0.16 : 0.09) : fill(theme) }]}>
      {tone === 'good' ? <Icon name="check" size={18} weight={2.25} color={paint} /> : null}
      <T accessibilityRole="alert" as="small" style={[s.fill, { color: paint, paddingVertical: 11 }]}>{children}</T>
      {onAction ? (
        <Press accessibilityLabel={action} onPress={() => { play('notch'); onAction(); }} style={styles.back}>
          <T as="small" even tone="tint" style={{ fontWeight: '500' }}>{action}{seconds ? ` ${left}` : ''}</T>
        </Press>
      ) : null}
    </Arrive>
  );
}

/** A sign in a soft circle, over the words of a finished or an empty state. */
export function Sign({ icon, tone = 'tint', size = 56 }: { icon: IconName; tone?: 'tint' | 'good' | 'bad' | 'quiet'; size?: number }) {
  const theme = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'quiet' ? fill(theme) : tone === 'tint' ? theme.wash : alpha(theme[tone], theme.dark ? 0.16 : 0.09) }}>
      <Icon name={icon} size={size * 0.42} weight={2} color={theme[tone]} />
    </View>
  );
}

/** A finished or an empty state: sign, words, and what can be done now. */
export function Ending({ icon, tone, title, children, detail }: { icon: IconName; tone?: 'tint' | 'good' | 'bad' | 'quiet'; title: string; detail?: string; children?: ReactNode }) {
  return (
    <Arrive style={{ alignItems: 'center', gap: 14, paddingTop: 8 }}>
      <Sign icon={icon} tone={tone} />
      <View style={{ alignItems: 'center', gap: 2 }}>
        <T as="title" accessibilityRole="alert" style={{ textAlign: 'center' }}>{title}</T>
        {detail ? <T as="small" even tone="quiet" style={{ textAlign: 'center' }}>{detail}</T> : null}
      </View>
      {children ? <View style={[s.row, { gap: 8, alignSelf: 'stretch', marginTop: 4 }]}>{children}</View> : null}
    </Arrive>
  );
}

/** A small choice that is on or off, such as a filter or a quick amount. */
export function Chip({ label, on, onPress, icon, disabled, says }: { label: string; on?: boolean; onPress: () => void; icon?: IconName; disabled?: boolean; says?: string }) {
  const theme = useTheme();
  return (
    <Press accessibilityLabel={says ?? label} accessibilityState={{ selected: on, disabled: !!disabled }} disabled={disabled} feel="tick" onPress={onPress} style={[styles.chip, { backgroundColor: on ? theme.wash : fill(theme), borderColor: on ? theme.tint : 'transparent', opacity: disabled ? 0.45 : 1 }]}>
      {icon ? <Icon name={icon} size={16} weight={1.9} color={on ? theme.tint : theme.ink} /> : null}
      <T as="small" even style={{ fontWeight: '500', color: on ? theme.tint : theme.ink }}>{label}</T>
    </Press>
  );
}

/** How far something is. */
export function Bar({ share, tone = 'slab', height = 6 }: { share: number; tone?: 'slab' | 'good' | 'bad' | 'faint'; height?: number }) {
  const theme = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: fill(theme), overflow: 'hidden' }}>
      <View style={{ height, borderRadius: height, width: `${Math.max(0, Math.min(1, share)) * 100}%`, backgroundColor: theme[tone] }} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: R.key, borderCurve: 'continuous', borderWidth: 1, paddingLeft: 13, paddingRight: 6 },
  lines: { height: 92, paddingTop: 12, paddingBottom: 12, lineHeight: 21, textAlignVertical: 'top' },
  input: { flex: 1, minWidth: 0, height: 44, fontSize: 15, letterSpacing: -0.12, outlineStyle: 'none' } as object,
  told: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderRadius: R.key, borderCurve: 'continuous', paddingLeft: 14, paddingRight: 2 },
  back: { height: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 12 },
  chip: { borderWidth: 1.5, height: 36, borderRadius: 18, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
