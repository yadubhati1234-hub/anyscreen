# Slider

A bar with a round knob that is pushed from anywhere on it. The value stands still at the end of the line, where no finger covers it.

**Use it for** volume, brightness, bass, balance: any amount that is set by feel, one or several under each other.
**Not for** an exact number (`Stepper`, `RulerPicker`), a few named choices (`StepSlider`), or two ends (`RangeSlider`).

```tsx
<Slider label="Brightness" value={light} onChange={setLight} />

<Slider
  label="Balance"
  value={balance}
  onChange={setBalance}
  onSettle={save}
  min={-50}
  max={50}
  from={0}
  format={(v) => (v ? `${v < 0 ? 'L' : 'R'} ${Math.abs(v)}` : 'Middle')}
/>
```

## What makes it feel right

- It takes hold where you touch and moves by what the finger moves, so the knob never jumps to the finger.
- The bar is 6 points thick at rest and 12 in the hand, and the knob grows with it, so you feel that you have it.
- The value counts in digits of one width and keeps its place, so nothing shakes while you look at it.
- Within 12 points of the origin or an end the knob stays behind and holds on, never by more than 5, so the middle is easy to find.
- Past an end the bar gets up to 34 points longer that way, and up to 40% thinner.
- A tap on the bar sends the knob there. Under a mouse the bar is 8 points thick and the knob 7% larger, before anything is pressed.

## Changing it

- `from` is where the filled part begins: the middle for a balance, `min` unless you say.
- `step` makes it tick at every step. Without it, it moves in hundredths and is silent, apart from the origin and the ends.
- `bare` leaves out the line above, for a row that has its own words. Held, the value then shows in a bubble over the knob.
  `ends` puts a word under each end.
- The bar is grey, filled with the theme's `gloss` (`slab` on a black page). The knob is white in both themes. Sizes are at the bottom of `Slider.tsx`.

## Accessibility

Adjustable: VoiceOver and TalkBack move it by `step`, or by a tenth, and read out `format(value)`. A finger that goes up or
down over it scrolls the page. With reduced motion the bar and the knob change size at once.
