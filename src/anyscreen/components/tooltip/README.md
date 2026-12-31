# Tooltip

A few words about a thing, on a bubble that grows out of the tip of its own arrow.

**Use it for** what a figure means, what an icon does, a hint the first time.
**Not for** anything people need to go on. That belongs on the page.

```tsx
<Tooltip title="What your face feels" text="It is −2°, and the wind takes the warmth away.">
  <Text>−9°</Text>
</Tooltip>
```

## What makes it feel right

- It grows out of the point of the arrow, so the eye knows what it is about before it has read a word.
- It stays as long as it takes to read: 1.4 seconds and a third of a second for each word.
- At the edge of the screen the bubble stays inside and the arrow moves. It still points at the middle of the thing.
- Without room above, it goes below.
- With a mouse it comes when the pointer rests on the thing for a moment, and goes when it leaves.

## Changing it

- `on="hold"` leaves a tap to the thing itself. `on="none"` with `open` lets you show it yourself, for something new.
- `stay` is in milliseconds. 0 keeps it until someone taps.
- For a walk through a whole screen there is the guided tour.

## Accessibility

The words are the hint of the thing, so a screen reader says them without the bubble. A tap anywhere, or the back button, closes it.
