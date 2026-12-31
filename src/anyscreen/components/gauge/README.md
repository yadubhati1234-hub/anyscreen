# Gauge

A round scale of fine ticks for one value that moves. The ticks rise where the value is, like grass that something runs through.

**Use it for** a speed test, a pressure, a load: one number that a person watches while it changes.
**Not for** progress towards an end. That is a progress bar.

```tsx
<Gauge label="Download" value={speed} marks={[0, 5, 10, 50, 100, 250, 500, 1000]} format={(v) => `${v} megabits per second`}>
  <Text>412</Text>
</Gauge>
```

## What makes it feel right

- The value has the weight of a needle: it takes about half a second and goes a hair too far.
- When it moves fast, the longest ticks run ahead of it, and when it stops they come back.
- The marks are at equal distances whatever they stand for. So 5 and 10 are as easy to read as 500 and 1000.

## Changing it

- `marks` are the scale. Between two of them it is even.
- `sweep` is how much of a circle it takes, `count` how fine the ticks are. Halve both for a small gauge.
- What stands in the middle is yours: `RollingNumber` with `live` while it runs.
- The length of the ticks is in `shape` in `Gauge.tsx`, how many of them rise in `ticksAt`.

## Accessibility

Read out as its label and `format(value)`. The numbers on the scale are not read one by one.
