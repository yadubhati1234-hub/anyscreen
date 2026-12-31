# Sparkline

A chart as small as a word. It stands in a sentence, a row or a button, and runs on when there is a new value.

**Use it for** the shape of what a number has done: beside a price, in a table, in the middle of a text.
**Not for** reading exact values. For that, open a [`scrub-chart`](https://anyscreen.dev/components/scrub-chart) in Pro when it is tapped.

```tsx
<Sparkline label="Pulse at rest, down from 63 to 54 this year" values={[63, 62, 60, 58, 54]} width={120} height={40} />
```

## What makes it feel right

- A new value doesn't redraw the line. The paper runs on under the pen by one place, and the scale adapts on the way (`pen.ts` finds out whether a list is the old one gone on).
- The dot is the pen. It rests on the newest value, or on the one that the text is about (`mark`).
- It takes 0.6 seconds and doesn't bounce, because paper doesn't.
- The line is 2.5 points thick at 24 points of height, which is about the weight of text around it. Make it 3 beside large text.
- `mark` on bars leaves that one strong and makes the others pale: the longest wait, the best day.
- Bars start at 0. A line starts at its lowest value, because it is there for the shape.

## Changing it

- With `onRead` a finger can slide over it. Change the number beside it, not the line, and keep the row from moving.
- `area` puts a breath of the colour under a line, for a chart that stands alone in a card.
- `base` draws a thin line across, for a goal or an average.
- Several of them below each other need the same `min` and `max`, or their heights can't be compared.
- 12 to 30 values fit on 100 points of width. With more, give it averages.

## Accessibility

A screen reader reads `label` as it would an image, so write what the line shows, not that it is a line.
