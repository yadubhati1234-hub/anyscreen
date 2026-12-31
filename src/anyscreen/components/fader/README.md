# Fader

A tall block that is pushed up and down from anywhere on it, filled with one flat colour.

**Use it for** light, volume, a mix or a speed: anything from nothing to full that is set by eye, alone or a few side by side.
**Not for** an exact number (Ruler picker, Stepper), or in a list that scrolls the same way as the fader moves.

```tsx
<Fader label="Volume" icon="volume" value={volume} onChange={setVolume} style={{ width: 110, height: 300 }} />
```

## What makes it feel right

- It takes hold where you touch and moves by what the finger moves. The level never jumps to the finger.
- What is printed is drawn twice and cut by the surface, so letters change colour exactly where it reaches them. The
  surface follows on a loose spring (0.52 s, ratio 0.26), tilts by up to 11 degrees, and by up to 6 as the phone turns.
- Past an end the whole thing gets up to 7% longer that way and 6% narrower. A throw carries on for 0.16 seconds.
- A tap sends the level there, and the surface sloshes as it arrives. The short bar on it, which shows where to take hold, lies on the surface and tilts along.

## Changing it

- It has no size of its own: give it one in `style`. `step` makes it tick at each step. Without it, it moves in hundredths and is silent.
- `children` is called twice, with the colour for each side. Position it absolutely, and don't put anything to press in it. `printed` says how far it reaches up from the empty end, so that the short bar fades there and never crosses it.
- The track is the theme's `well` and the fill its `gloss` (`slab` on a black page). `color` puts in your own.

## Accessibility

Adjustable: VoiceOver and TalkBack move it by `step`, or by a tenth, and read out `format(value)`. A slim one still takes a 44 point finger.
With reduced motion it follows the finger, and doesn't swing or coast.
