# Progress

How far something has got, as a bar or a ring in one flat colour on a tint of it. While nobody knows how much is left, a short piece runs to and fro, and then becomes the filling.

**Use it for** anything that takes longer than about a second: a download, an upload, a long calculation, steps of a form.
**Not for** a short wait after a press (`Button` shows that by itself) or for a page that loads (`Placeholder`).

```tsx
<Progress value={loaded / total} label="Paths and contours" thickness={4} />
<Progress shape="ring" size={96} label="Uploading" format={(v) => `${Math.round(v * 100)}%`} />
```

## What makes it feel right

- A step runs 8% of that step too far and settles in about half a second.
- Leave out `value` and a piece runs: there and back in 2.4 seconds in a bar, once round in 1.5 in a ring, drawn out to
  twice its length in between. 
- When a value arrives, nothing is swapped. The piece goes on running and becomes the filling, in a ring always forwards.
- 1% can be seen, and 0 is empty.

## Changing it

- A bar is 6 points high and crisp from 3 on. A ring is a tenth of its `size`. `thickness` changes both.
- `color` is the filling. Without it, it is the theme's own colour.
- `format` shows the figure in the ring or after the bar. For a larger or different text, leave it out and put your own beside it.
- A value that goes back by more than half is a new start, and runs back without a surge.
- `SURGE` and `BECOME` at the bottom of `Progress.tsx` are the weight.

## Accessibility

A progress bar with its label and value, and busy until it is done. Only the end is read out, as the label and
`doneLabel`. With reduced motion the piece stands still and the filling goes straight to its value.
