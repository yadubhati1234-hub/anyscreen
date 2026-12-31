# Switch

On and off: a bead in a milled slot, with a ridge in the middle that it has to be pushed over.

**Use it for** a setting that takes effect at once, and that is either on or off.
**Not for** agreeing to something in a form (use a checkbox), or for choosing between two named things (Segmented control).

```tsx
<Switch label="Night" value={night} onChange={setNight} />
<Switch label="Keep offline" value={kept} onChange={download} /> // download returns a promise
```

## What makes it feel right

- The slot is grey when it is off and fills with the theme's colour as the bead crosses. On and off differ in the slot and
  the side, so they can be told apart in greyscale.
- It follows the finger at first and slows down until the push is 70% of the way, where the bead is exactly on the ridge.
  There it clicks and drops down the other side in 0.2 seconds, ahead of the finger. Coming back takes the same 70%.
- In front of the ridge the front of the bead goes with the finger and the back stays behind, up to 26% longer.
- The light stays where it is while the bead turns under it.
- Under a mouse the bead already leans a little towards the other side.
- Pushed into the wall, it gets shorter. The front stops 4% of its width from the wall.
- While a promise is open it leans against the ridge, slides back a little and tries again, once a second. Kept, it goes
  over. Broken, it falls back with one haptic.

## Changing it

- `size` is the height, 34 by default, and everything else follows. The touch area is never less than 44 points high.
- If `value` doesn't change after `onChange`, the bead goes back, so what you see is always what the app says.
- `TOP` in `ridge.ts` sets how stiff it is. At 0.5 the ridge is gone, and above 0.8 it feels broken.
- The bead is white. Its colours are the `off` and `on` that `Switch.tsx` gives it, and the slot is a `Slab`.

## Accessibility

A `switch` with its label and state. A double tap turns it, and it is reported as busy while a promise is open.
With reduced motion it changes at once, and waits half turned.
