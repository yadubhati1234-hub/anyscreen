# Range slider

Two round knobs on a line, under bars that show how much there is of everything. What you leave out turns grey.

**Use it for** a price, an age, a size or a time of day in a filter, best with `counts`, so that people see what they leave out.
**Not for** one value (`Slider`), or for days (`RangeCalendar`).

```tsx
<RangeSlider
  label="Rent"
  from={rent.from}
  to={rent.to}
  onChange={(from, to) => setRent({ from, to })}
  onSettle={search}
  min={400}
  max={1600}
  step={10}
  counts={flatsPerThirtyEuros}
  format={(v) => `€${v}`}
/>
```

## What makes it feel right

- Either end can be taken from 30 points around it, or from anywhere outside. The space between moves the whole range.
- An end that meets the other one pushes it along, and leaves it where it was pushed to.
- A bar changes colour exactly over the middle of the knob, also in the middle of the bar.
- The knob in the hand grows a little, and so does the other one while it is pushed along.
- A throw carries on for 0.06 seconds only, because a range is set with care. Past an end it gives by up to 26 points.
- A tap sends the nearer end there. A knob grows by 8% under a mouse and by 14% in the hand.

## Changing it

- `counts` can have any length. It is spread evenly from `min` to `max`, so a bar may stand for several steps. New counts make the
  bars grow or shrink to their new height, and the tallest always fills the height.
- Give it a height in `style`, or `flex: 1`. Without `counts` it is a line with two knobs.
- At both ends half a knob stands out over the side, so leave at least 16 points beside it.
- `bare` leaves out the values under the line, for a screen that writes them large itself. `minSpan` keeps the ends apart.
- Line and bars are the theme's `gloss` (`slab` on a black page) inside the range, and grey outside it. The knobs are white in both themes.

## Accessibility

Both knobs are adjustable by themselves, named by `fromLabel` and `toLabel`, and read out `format(value)`. A finger that goes up
or down over the bars scrolls the page. With reduced motion everything is in its place at once.
