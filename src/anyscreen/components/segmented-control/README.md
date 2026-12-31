# Segmented control

Two to five choices on one track, with a thumb you tap across or drag.

**Use it for** switching between a few views of the same thing: a day, a range, a unit, a filter.
**Not for** places in an app (use the tab bar), more than five choices, or anything that takes effect with a cost.

```tsx
<SegmentedControl
  label="Timetable for"
  options={[
    { key: 'weekdays', label: 'Weekdays' },
    { key: 'saturday', label: 'Saturday' },
    { key: 'sunday', label: 'Sunday' },
  ]}
  value={days}
  onChange={setDays}
/>
```

## What makes it feel right

- Taken in the hand, the thumb grows out of the track, 3 points over its rim on every side, with a deeper shadow. Let go,
  it sinks back in.
- A word that is pressed gives way at once, and the thumb already leans over to it by 7% of the way. A mouse gets a light
  under the word it is on.
- With `position` the page can hang on the thumb: numbers, bars or a whole pager move with it, and halfway too.
- The words change colour exactly at the edge of the thumb, in the middle of a letter if that is where it is. There are two
  sets of them: grey on the track, and ink inside the thumb, clipped by it and moved against it. Nothing fades.
- It is held at the very point that was touched, and lands where it was heading: 500 points a second carry it 50 further.
- At speed it grows up to 14% longer and closes up as it arrives. Against the end of the track the front edge stops
  1.5 points from the wall and the back keeps coming, so it is squeezed instead of leaving the track.
- One tick for each option it passes in the hand or in a throw. None for a tap.

## Changing it

- `fit` gives longer words more room. If there still isn't enough, only the longest is cut.
- `size="s"` is 36 points high and still takes touches 44 points high.
- `position` is a shared value, counted in options: 1.5 is halfway between the second and the third.
- `onChange` already fires while the thumb is dragged across, so keep what it does light.
- The geometry is in `thumb.ts`, without React.

## Accessibility

A radio group named by `label`, one radio button per option. In right-to-left languages the first option is on the right.
