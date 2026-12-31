# Line chart

Several lines with their names at the end. A finger slides over them, and the names climb and sink to the values under it.

**Use it for** two to five things of one kind that change over the same time: cities, shops, children, tariffs.
**Not for** one line alone ([`scrub-chart`](https://anyscreen.dev/components/scrub-chart) in Pro), or this month against the last ([`versus-chart`](../versus-chart)).

```tsx
<LineChart label="How warm it gets" lines={[{ id: 'oslo', name: 'Oslo', values: [0, 1, 5] }]} lead={city} onLead={setCity}
  value={month} onChange={setMonth} point={(i) => MONTHS[i]} min={-2} max={30} grid={[0, 10, 20]} marks={['J', 'F', 'M']} width={390} height={500} />
```

## What makes it feel right

- There is no legend. A name stands at the end of its own line, with the value, so nobody has to match colours.
- The names need 46 points each. Where two values are close they move apart by the same amount, and where two lines cross the names pass each other (`spread.ts`).
- One line leads: 5 points thick and in the strongest tone. The others are 3 points in tones that step back. A tap on a name hands over the lead.
- The dots run along the lines with the finger, and the numbers change point by point.
- The values of the grid stand left of where the lines begin, so no line runs through a number.

## Changing it

- `room` is the width kept free for the names. Longer names need more than the 116 it has.
- `min` and `max` are the scale. Leave about 5% of air above the highest value.
- Without `onLead` the names can't be tapped.
- With more than five lines they stop being readable. Show the best and the worst, and the average.
- Lines can be added and taken away while it is showing. A new name goes straight to its place.

## Accessibility

The chart is one adjustable control: a swipe up or down goes to the next point, and all values there are read. Each name is a button.
