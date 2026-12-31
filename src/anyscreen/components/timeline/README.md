# Timeline

A day down the page in which an hour is an hour long. What is long looks long, a gap looks like a gap, and what is tight looks tight.

**Use it for** the plan of one day: a shoot, a move, an event, a shift. **Not for** a week, or a log of things without a duration.

```tsx
<Timeline
  items={[
    { id: 'out', from: 360, to: 390, title: 'Vans to the coast', kind: 'way' },
    { id: 'one', from: 525, to: 675, title: 'Scene 14', note: 'Pump house, inside' },
    { id: 'two', from: 780, to: 930, title: 'Scene 22' },
    { id: 'crane', from: 855, to: 1005, title: 'Rig the crane' },
  ]}
  now={now}
  renderDetail={(item) => <Notes id={item.id} />}
/>
```

## What makes it feel right
- One scale for the whole day. It is only stretched where two titles would be closer than `min` (44 points), and just enough.
- Things that overlap share the width of the bar for exactly as long as they do, so their bars lock into each other with a cut of 3 points.
- A tap opens an item: its bar grows by what is missing beside it and the day below moves down in one go (0.46 s, no bounce). Beside a long bar there is room already, so little or nothing moves.
- What is going on is strong, what has been is a tint of the same colour, and what is to come is grey, so the present can be found at a glance.
- A printed time fades where the time of the mark needs its place, and comes back behind it.
- With `onNow` the mark can be dragged and thrown. It ticks wherever something begins or ends.

## Changing it
`tall` makes the day fill a page, and `run` lets the line go on to its edges. `perHour` is the least an hour gets. Times are minutes since midnight, so a day that goes past midnight has times over 1440.
`clock` and `length` write the times and the gaps in your language. Titles and notes take one line each; a note is left out where there is no room for it, and comes back when the item is open.
Titles and notes may change every minute. The picture is only worked out again when a time changes. `placesOf` in `places.ts` does that, without React and with tests.

## Accessibility
Each item is a button with its title, its times and its note, and says whether it is open. The mark is adjustable in steps of 15 minutes. Larger type makes the day longer, up to a quarter. With reduced motion things open and move at once.
