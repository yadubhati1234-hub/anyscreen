# Text field

A line of large type with a line under it that is as long as what you have written, and folds into a tick when it is right.

**Use it for** a name, an address, a password, a note: anything typed into a form.
**Not for** a code from a text message (`CodeInput`), an amount (`AmountPad`), a message (`Composer`) or searching (`SearchBar`).

```tsx
<TextField
  label="Email"
  value={email}
  onChangeText={setEmail}
  error={left && !isEmail(email) ? 'There is no @ in it yet' : null}
  valid={isEmail(email)}
  keyboardType="email-address"
/>
```

Everything a `TextInput` takes goes through, and `ref` is the input, so Return can call `next.current?.focus()`.

## What makes it feel right

- The label and the text are the same type. Empty, the label stands exactly where the text will be, then shrinks to 15 points
  and moves up as one piece. It never fades.
- The ink line starts where the finger came down and runs to the start of the text. From there it is as long as the text.
- When `valid` turns true the line closes up towards its end, lifts off at 24 points long, which is all the ink a tick needs, and
  folds at the corner. Line and tick are the same two bars. The hairline goes too, so a finished form is only type.
- An error doubles the line from 2 to 4 points, turns it red and shakes the text once. The message comes up from
  below and pushes the hint out.
- The eye turns the dots into letters one by one from the end, and back the same way. It can be pressed again halfway.
- `maxLength` says nothing until the last fifth, then counts what is left.

## Changing it

- Check a field when it is left, clear the error on the first change, and set `valid` as they type.
- One line is always kept for the hint, so an error doesn't push the form down. A longer message makes room for itself.
- Room for the tick is kept too, so text scrolls a little before the edge.
- `suffix` stands right behind the text. Begin it with a space for units: `" kg"`.
- Sizes are in `SIZES` in `TextField.tsx`, the shape of the tick in `fold.ts`.
- `look="box"` puts it on a ground of its own, for forms with several fields. There `checking` shows that your check is
  still running, and `clearable` gives a key that empties it.

## Accessibility

The label names the input, and the hint or error is its description. An error is read out when it appears. Type grows with
the phone's setting up to 1.4. With reduced motion nothing shakes and letters swap at once. Set `words` for the eye.
