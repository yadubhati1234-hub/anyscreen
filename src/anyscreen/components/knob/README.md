# Knob

A small flat knob for a group of them. The value stands where the name was while it turns, and nowhere else.

**Use it for** a mixer, an amplifier, a synthesiser, a camera's settings: many values that are set by ear or by eye.
**Not for** one value that has a screen to itself (use Dial), or for a number people know exactly (use Stepper).

```tsx
<Knob
  label="Tone"
  value={tone}
  onChange={setTone}
  min={-50}
  max={50}
  from={0}
  format={(v) => (v > 0 ? `+${v}` : `${v}`)}
/>
```

## What makes it feel right

- Held at the rim it goes round with the finger. Held in the middle, or when the finger leaves in a straight line, up is more and
  down is less: 180 points for the whole scale. Changing from one to the other never makes it jump.
- Further out is finer. Round, because the same distance is a smaller angle; straight, because 70 points beside it halve what a point is worth.
- The letters of the name leave one after the other, 17 ms apart, and those of the value come up behind them. The value stays for 0.7 s.
- A flick carries on for 0.14 s of its speed. At either end it gives by up to 13 degrees and comes back.
- It is held at once, so it doesn't wait for a movement. The page scrolls from anywhere beside it, up to the edge of the circle.

## Changing it

- `from` is where the arc begins, such as the middle for a balance. A double tap goes back to `defaultValue`, or to `from`.
- Give `step` only when the steps matter. Then each one ticks. Without it, it moves in hundredths and is silent.
- `size` is 56 to 96 points, arc included. `align="left"` puts the name over the left edge, for a grid.
- It is white, and dark on a dark page. The ring round it and the line on it have the theme's colour. `SWEEP` and the straight way are in `turn.ts`.

## Accessibility

Adjustable: VoiceOver and TalkBack move it one step at a time, or a tenth when there are no steps, and read out `format(value)`.
