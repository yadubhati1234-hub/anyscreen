# Compare slider

Two pictures of the same thing on top of each other, and a line you move between them.

**Use it for** then and now, before and after, two versions of a photo, a map or a plan that line up.
**Not for** pictures that don't match point for point, or for more than two (use Photos or Segmented control).

```tsx
<CompareSlider
  label="The harbour in 1924 and in 2026"
  before={<Photo source={then} />}
  after={<Photo source={now} />}
  beforeLabel="1924"
  afterLabel="2026"
  style={{ width: '100%', aspectRatio: 4 / 3 }}
/>
```

## What makes it feel right

- It is dragged from anywhere by what the finger moves, so the line never jumps to a finger. A tap sends it there (0.46 s).
- A throw carries on for as long as a list would, 0.17 s of its speed. Past an edge the pictures themselves stretch by up to 34 points.
- A label is never wider than the room on its side: it gets smaller by exactly what it lacks, stays 14 points off the line, and fades
  below 16 points of height. A note hangs from its label's left edge at its own size, and goes when it no longer fits.
- The handle loses up to 58% of its width with speed and gets 32% taller, then fills out again behind the line.
- At either edge the line goes out of sight and the middle of the handle stays 24 points inside, because it is what brings the line back.

## Changing it

- `before` and `after` get the whole box, absolutely filled. Make both cover it the same way, or they won't line up.
- Leave `value` out and it keeps its own. With it, `onChange` fires for every hundredth and `onSettle` once at rest.
- Words as a label get a small dark plate, so that they can be read on any photo. Give a view instead, such as a large year, and it is shown
  as it is. `labels` sets their distance from the sides, and from the top or from the bottom, where they shrink towards their baseline.
- The line and its handle are white with a soft shadow in every theme, because they lie on pictures and not on the page.

## Accessibility

Adjustable: VoiceOver and TalkBack move the line a tenth at a time and read out `describe(value)`. A page scrolls from on top of it.
