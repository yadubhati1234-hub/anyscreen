import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Image, type ImageSourcePropType, StyleSheet, Text, type TextInput, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Button, type ButtonProps } from '../../components/button';
import { CodeInput } from '../../components/code-input';
import { TextField } from '../../components/text-field';
import { Press, Room, progress, spring, type, useBack, useInsets, useRoom, useTheme } from '../../foundation';
import { Address } from './Address';
import { Foot } from './Foot';
import { Keys } from './Keys';
import { type Answer, useSignIn } from './useSignIn';
import { english, type Words } from './words';

export type SignInProps = {
  /** Two short lines read best: "Back on\nthe wall". */
  title: string;
  /** Across the top of the screen, for example a photo of the place. */
  picture?: ImageSourcePropType;
  /** Mails a code. Answer with nothing when it went out, or with what to tell the person. */
  sendCode: (email: string) => Answer;
  /** Checks a code. Answer with nothing when it is right, or with what to tell the person. */
  checkCode: (email: string, code: string) => Answer;
  /** They are in, and have seen it. */
  onDone: () => void;
  /** Other ways in, such as Apple and Google. Bring the marks yourself, as those companies hand them out. */
  others?: { label: string; icon?: ButtonProps['icon']; onPress: () => unknown }[];
  codeLength?: number;
  /** Seconds before a new code can be asked for. */
  wait?: number;
  words?: Partial<Words>;
};

/** An address, the code from the mail, and in. The parts of the first question become the second one. */
export function SignIn({ title, picture, sendCode, checkCode, onDone, others = [], codeLength = 6, wait = 30, words: own }: SignInProps) {
  const theme = useTheme();
  const insets = useInsets();
  const { width: screen, height, fontScale } = useRoom();
  const words = { ...english, ...own };
  const { step, ...form } = useSignIn({ sendCode, checkCode, onDone, wait, words });
  const field = useRef<ComponentRef<typeof TextInput>>(null);

  const width = Math.min(screen, 480) - 48;
  const large = Math.min(40, width / 8);
  const tall = picture ? Math.round(height * 0.36) : 0;
  const head = large * 1.04 * title.split('\n').length;
  const [top, setTop] = useState(0);

  const asking = step === 'email';
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withSpring(asking ? 0 : 1, TURN);
  }, [asking, turn]);
  // The keys stay for a moment after going back, so that they are seen to turn into the button again.
  const [keyed, setKeyed] = useState(false);
  if (!asking && !keyed) setKeyed(true);
  useEffect(() => {
    if (!asking) return;
    const id = setTimeout(setKeyed, 260, false);
    return () => clearTimeout(id);
  }, [asking]);

  const back = () => {
    form.back();
    field.current?.focus();
  };
  useBack(step === 'code', back);

  // The first question is out of the way before the address arrives where it stood.
  const titled = useAnimatedStyle(() => ({
    opacity: 1 - progress(turn.value, 0, 0.45),
    transform: [{ translateY: -large * 0.9 * turn.value }],
  }));
  // Gone at once: from the first frame the address is drawn by `Address`, and it must not be seen twice.
  const typed = useAnimatedStyle(() => ({ opacity: 1 - progress(turn.value, 0, 0.02) }));
  const below = useAnimatedStyle(() => ({ opacity: 1 - progress(turn.value, 0, 0.4), transform: [{ translateY: 24 * turn.value }] }));
  const second = useAnimatedStyle(() => ({ opacity: progress(turn.value, 0.55, 1) }));

  return (
    <Room ground={theme.ground}>
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.screen, { paddingTop: picture ? 0 : insets.top + 24, paddingBottom: insets.bottom + 12 }]}
    >
      {picture ? <Image source={picture} fadeDuration={0} resizeMode="cover" style={[styles.picture, { width: screen, height: tall }]} /> : null}
      <View style={{ width }}>
        <Animated.View aria-hidden={!asking} style={titled}>
          <Text accessibilityRole="header" allowFontScaling={false} style={[styles.title, { color: theme.ink, fontSize: large, lineHeight: large * 1.04 }]}>
            {title}
          </Text>
        </Animated.View>

        <Animated.View
          aria-hidden={!asking}
          pointerEvents={asking ? 'auto' : 'none'}
          onLayout={(e) => setTop(e.nativeEvent.layout.y)}
          style={[styles.field, typed]}
        >
          <TextField
            ref={field}
            size="small"
            label={words.email}
            value={form.email}
            onChangeText={form.typeEmail}
            onBlur={form.leaveEmail}
            onSubmitEditing={form.submitEmail}
            error={form.error}
            hint={form.hint ?? words.promise}
            valid={form.valid}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="username"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="send"
            submitBehavior="submit"
          />
        </Animated.View>

        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <Address
            address={form.address}
            turn={turn}
            // The label of a `TextField` is 21 points high, and grows with the phone's setting.
            fieldTop={top + 21 * Math.min(1.4, fontScale)}
            width={width}
            height={head + 26}
            open={step === 'code'}
            label={words.change(form.address)}
            onPress={back}
          />
        </View>
        <Animated.View aria-hidden={asking} pointerEvents={step === 'code' ? 'auto' : 'none'} style={[styles.sent, { top: head + 38 }, second]}>
          <Text style={[type.body, styles.grow, { color: theme.quiet }]}>{words.sent}</Text>
          {step === 'done' ? null : (
            <Press hitSlop={14} onPress={back}>
              <Text style={[type.label, { color: theme.ink }]}>{words.wrongAddress}</Text>
            </Press>
          )}
        </Animated.View>

        <Keys
          turn={turn}
          width={width}
          count={codeLength}
          button={<Button wide label={words.send} onPress={form.submitEmail} />}
          keys={
            keyed ? (
              <CodeInput
                label={words.code}
                length={codeLength}
                value={form.code}
                onChange={form.typeCode}
                onComplete={form.submitCode}
                wrongLabel={form.note.text}
                autoFocus
              />
            ) : null
          }
        />
        <Animated.View aria-hidden={asking} pointerEvents={asking ? 'none' : 'auto'} style={[styles.foot, second]}>
          <Foot note={form.note} left={form.left} done={step === 'done'} words={words} onResend={form.resend} />
        </Animated.View>
      </View>

      <Animated.View aria-hidden={!asking} pointerEvents={asking ? 'auto' : 'none'} style={[styles.others, { width }, below]}>
        {others.length ? (
          <View style={styles.or}>
            <View style={[styles.rule, { backgroundColor: theme.line }]} />
            <Text style={[type.small, { color: theme.quiet }]}>{words.or}</Text>
            <View style={[styles.rule, { backgroundColor: theme.line }]} />
          </View>
        ) : null}
        <View style={styles.row}>
          {others.map((one) => (
            <View key={one.label} style={styles.grow}>
              <Button wide kind="quiet" {...one} />
            </View>
          ))}
        </View>
      </Animated.View>
    </ScrollView>
    </Room>
  );
}

/** Slower than a sheet: the address has to be read as the same one on its way up. */
const TURN = spring(0.62, 0.94);

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingHorizontal: 24, alignItems: 'center' },
  picture: { marginBottom: 24 },
  title: { fontWeight: '700', letterSpacing: -1.3, marginLeft: -1 },
  field: { marginTop: 26, marginBottom: 22 },
  sent: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', gap: 16 },
  grow: { flex: 1 },
  foot: { marginTop: 22 },
  others: { gap: 18, marginTop: 'auto', paddingTop: 20 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rule: { flex: 1, height: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', gap: 10 },
});
