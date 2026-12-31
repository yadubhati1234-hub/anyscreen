# Ruler picker

A scale that slides under a pointer: a flat white band, or a satin rod.

**Use it for** one number with a lot of steps: a weight, a temperature, a price limit.
**Not for** a handful of choices (use the segmented control), a time or a date (use the wheel picker), or an exact long
number people know by heart (let them type it).

```tsx
<RulerPicker label="Weight" unit="kg" value={weight} onChange={setWeight} min={40} max={120} step={0.1} />
```

## The looks

- `band` is the default: flat, in the theme's `raised`, with the pointer in the theme's colour.
- `cylinder` is the same scale on a satin rod that gets deeper where it turns away.
- `color` puts in your own colour, and the scale turns black or white. `background` and `tickColor` replace the surface and the marks.
- `reading={false}` leaves the large number to you.

## What makes it feel right

- It follows the finger one point for one point, carries a throw on, and always lands on a tick.
- One small click per tick and a firmer one at every numbered tick, also while it coasts. The ends push back.
- Ticks grow as they come under the needle, and a number fades before the needle would cover it.
- Steps are counted, not added up, so 0.1 never turns into 0.30000000000000004. 10,000 steps cost the same as 50.
- A tap on a tick brings it under the needle. Towards the sides the ruler fades out, so no number is cut in half.

## Changing it

- Give it the full width of the screen. It is a ruler that runs off both sides, not a box.
- `height` is the ruler's own, 168 unless you say. Ticks, needle and numbers go along with it.
- `spacing` is the distance between ticks, `majorEvery` how many steps lie between two numbers.
- `onChange` fires on every tick, `onSettle` once at rest. When the unit changes, change `key` too.

## Accessibility

One adjustable element under `label`: VoiceOver and TalkBack move it a step at a time and read the value with its unit.
