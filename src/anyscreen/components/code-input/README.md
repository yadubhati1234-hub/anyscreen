# Code input

The digits from a text message, in plain cells that melt into one bar when the code is right.

**Use it for** a short code of digits that arrives by text or e-mail, or a PIN that is checked at once.
**Not for** codes with letters, or anything longer than eight digits. Those are easier to check in one line of text.

```tsx
<CodeInput label="Code from the text message" value={code} onChange={setCode} onComplete={(code) => api.verify(code)} autoFocus />
```

`onComplete` answers `true` or `false`, now or as a promise. On `false`, or if it rejects, the field empties itself through
`onChange('')`; say why somewhere on the screen. After `true` it stays shut until you change `value`.

## What makes it feel right

- Corners flatten, edges meet in the middle, and notches fill from there, while the colour runs in. All cells
  are one path, because two rounded views can touch but never melt. `fuse.test.ts` holds it to that order.
- Digits stamp in from above and the cell gives 2.5 points. A wrong code shakes its head and the digits fall out from the last one.
- The caret is one object: a line that lies down to slip between two cells. A ring goes with it, so the next cell is never in doubt.
- Deleting while a code is being checked takes it back, and the answer is ignored.

## Changing it

- `color` is the bar the cells turn into, the theme's `slab` unless you say.
- `length` from 4 to 8. The cells share out the width of the parent.
- Leave the number keyboard's space free below it, or the button under it can't be reached.
- A code that your app puts into `value`, from a link or a message, is checked as if it had been typed.

## Accessibility

One ordinary text field to a screen reader, named by `label`, with the phone's own code suggestion and paste. The drawing is
hidden from it. `wrongLabel` is read out when the code was refused. With reduced motion digits simply come and go.
