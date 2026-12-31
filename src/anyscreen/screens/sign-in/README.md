# Sign in

An email address, the code from the mail, and in. One screen on which the parts of the first question become the second.

**Use it for** signing in and signing up without a password, when a code by mail or text is enough.
**Not for** an app that has passwords, or a sign-in that opens a browser.

```tsx
<SignIn
  title={'Back on\nthe wall'}
  sendCode={async (email) => (await api.sendCode(email)).problem}
  checkCode={async (email, code) => (await api.checkCode(email, code)).problem}
  onDone={() => router.replace('/')}
  others={[{ label: 'With Apple', icon: AppleMark, onPress: signInWithApple }]}
/>
```

Both functions answer with nothing when it worked, or with one line to show the person: "Not it. Two tries left". If they
throw, the screen says that there is no connection.

## What it is made of

`TextField`, `CodeInput` and `Button`. `useSignIn.ts` is everything that happens, `email.ts` checks and breaks an address,
`Address.tsx` is the flying headline, `Keys.tsx` the button that breaks into keys, `Foot.tsx` the line under the code.

## What makes it feel right

- The address lifts out of the field, breaks at the @ and becomes the headline. A typing mistake is why most codes never arrive,
  so it is shown large, once, at the moment it matters. Press it and it goes back into the field.
- The button breaks along five lines, and its pieces turn into the pale cells for the code. The right code melts
  them into one again, in the colour of the button.
- One value, `turn`, drives all of it, so going back halfway simply runs the other way.
- After four seconds it admits that the connection is slow. An answer nobody waits for any more is thrown away.
- Everything you need stands in the upper half, where the keyboard doesn't reach.

## Changing it

- `title` belongs to your app, in one or two short lines. `picture` is a photograph over the upper third; without one the page starts with the title.
- Every word is in `words.ts`. Pass your own through `words`.
- `codeLength` from 4 to 8, `wait` is the seconds before a new code.
- The marks of Apple and Google come from those companies. Pass them as `icon`; we don't draw them.
- `Address.tsx` repeats the type of a small `TextField` and `Keys.tsx` the size of a large `Button`. Change them together.

## Accessibility

Password managers are offered the address, and the phone suggests the code. What is out of sight is hidden from screen
readers, and why something was refused is read out. With reduced motion the second question is simply there.
