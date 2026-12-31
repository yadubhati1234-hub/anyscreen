# Bottom sheet

A sheet that rests at several heights, where scrolling its content and dragging the sheet are one movement.

**Use it for** a list beside a map, details of what was just tapped, a short choice that belongs to the page behind it.
**Not for** a form with several fields (it doesn't make room for the keyboard), or a question with two answers.

```tsx
<BottomSheet label="Departures" open={open} onClose={() => setOpen(false)} stops={[0.46, 0.92]} header={<Title />}>
  <SheetScrollView>{rows}</SheetScrollView>
</BottomSheet>
```

## What makes it feel right

- Pushing up takes the sheet to its top stop and goes on into the list. Pulling down brings the list back to its first
  row and then the sheet along. The touch in which one takes over from the other is split between them, to the point.
- A throw carries on for 0.15 seconds' worth of its speed and lands on the nearest stop. From 400 points a second it
  always leaves the stop it was at, and a hard one skips a stop.
- The grab bar is two halves on a hinge. They bend into an arrow, with a haptic, once letting go would take the sheet
  somewhere else, and lie flat again if you pull back.
- Beyond its top stop it gives by at most 48 points, and there is enough sheet below the screen that no gap shows.
- The page darkens with the sheet's height, not with time, so it follows the finger too.

## Changing it

- Leave out `stops` and the sheet is as tall as its content. `modal={false}` keeps the page behind in use.
- `footer` stays at the bottom of the screen at every stop. Put the main action there.
- Wrap the page in `SheetBackground` to have it step back to 94% while a modal sheet is open.
- `height` takes a shared value and tells the page how much of it is covered, for example to move a map.
- For a long list: `<FlatList renderScrollComponent={(props) => <SheetScrollView {...props} />} />`.
- On a tablet, narrow it with `style={{ left: '20%', right: '20%' }}`.
- `SheetScrollView.web.tsx` is only for browsers, which don't share a touch. Delete it if your app has no web version.

## Accessibility

The grab bar is a button that says what it will do, with one action for each stop. Android's back and VoiceOver's
two-finger scrub close it. Pass `words` to translate what it says. With reduced motion it is simply there.
