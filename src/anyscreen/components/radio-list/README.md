# RadioList

A list of choices with a ring beside each, and one ball that is in one of them.

**Use it for** one choice out of two to about seven, where each needs a line of explanation or a price.
**Not for** short words that fit side by side (`SegmentedControl`), more than a screenful (`WheelPicker`, or a sheet), or
several choices at once (`Checkbox`).

```tsx
<RadioList
  label="Delivery"
  options={[
    { value: 'courier', label: 'Courier', detail: 'To your door before noon', aside: '€11.90' },
    { value: 'post', label: 'Post', detail: 'With your other letters', aside: '€4.50' },
  ]}
  selected={way}
  onSelect={setWay}
/>
```

## What makes it feel right

- There is only one ball, so a change is always a journey. Down, it falls: four rings further takes only twice as long, and
  never more than 0.4 seconds. Up, it is thrown a tenth too high, up to 7 points, and drops in.
- It leaves its ring sideways, into the margin and away from the prices: 9 points for a neighbour, up to 18 for a long way.
- The faster it goes the longer it gets, up to one and a half times, and it gets thinner by as much.
- It knocks once against the edge of the ring, with a fifth of the speed it came with. That is also when it is felt.
- It can be picked up and carried along the rings, and it can be caught on its way. Each ring it passes is chosen at once. Closed
  ones are skipped. Past the ends it holds back.
- At rest it fills its ring, with a dot in the middle. It has a shadow only while it is in the air.

## Changing it

- `selected` may be `null`. The ball is then put in with the first choice.
- `onSelect` comes at every ring while the ball is carried. If a choice costs a request, wait until it has been still for a
  moment.
- Keep `aside` short: a price, a time, a distance. The list needs 18 free points beside it, so don't put it in a view that clips.
- How it flies is in `flight.ts`. The sizes of ball and ring are at the bottom of `RadioList.tsx`.

## Accessibility

A `radiogroup` with your `label`, and a `radio` for each row that reads out its label, detail and aside. The whole row can be
tapped, so nobody has to carry the ball. With reduced motion the ball is simply in the other ring.
