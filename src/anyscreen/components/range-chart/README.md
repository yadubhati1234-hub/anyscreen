# Range chart

From the lowest to the highest of each day, as bars, with a line across them that can be pulled. What is above the line is lit, and a
bar that has nothing below it stands out.

**Use it for** tides, temperatures, blood sugar, prices per night: a low and a high for each of 5 to 31 days, and a limit that matters.
**Not for** one value a day. That is a bar chart.

```tsx
<RangeChart label="Low and high water" ranges={days} line={depth} onLine={setDepth} min={0} max={13.6} width={390} height={480} />
```

## What makes it feel right

- The line moves with the finger from wherever it is touched, so the hand never covers the line it is pulling.
- Each bar is cut exactly at the line, on every frame.
- When the line lets go of a bar, the bar takes a breath: it gets 30% wider with a short swing and takes the full colour, and that is the moment of the stronger haptic.
- It counts from where the line will come to rest, so the number never changes after the finger has left.

## Changing it

- `line` and `onLine` belong together. Count what is clear of it with `ranges.filter((r) => r.low >= line)`.
- `selected` and `onSelect` mark a day by a tap. Leave them out and taps do nothing.
- With 31 bars use `thickness={6}` and a `label` for every fifth.
- `BREATH` in `RangeChart.tsx` is how lively a freed bar is.

## Accessibility

One adjustable control. Swiping up or down moves the line by a step and reads how many are clear of it, and which ones, with `spoken`.
