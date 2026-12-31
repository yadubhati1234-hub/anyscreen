# Swipe row

A list row you pull aside to act on it. An icon lies underneath, and tells you what letting go would do.

**Use it for** one quick action on each side of a row: archive, done, mark as read.
**Not for** a choice between several actions, or as the only way to do something: nobody can see that a row can be pulled.

```tsx
<SwipeRow
  right={{ label: 'Archive', icon: 'archive', onAct: () => archive(letter) }}
  left={{ label: 'Mark as read', icon: 'check', keeps: true, onAct: () => markRead(letter) }}
>
  <Letter letter={letter} />
</SwipeRow>
```

`right` is uncovered by pulling to the left. `onAct` runs once the row has gone and the gap has closed, so take the item
out of your data there. With `keeps` the row comes back instead of leaving.

## What makes it feel right

- The icon rides in the middle of the gap. At the deciding point it hops to the edge of the row, with one haptic, and
  hops back if you change your mind. The release asks the same question as the icon, so what you see is what happens.
- Up to that point what lies under the row is grey. Past it, it fills with the theme's colour, so there is no doubt.
- The deciding point is 37% of the width, between 96 and 180 points: a comfortable reach for a thumb.
- The question looks a tenth of a second ahead. A slow pull is decided by where the row is, a flick by its speed, and a
  row that is already on its way back does nothing.
- Going back over the point takes 16 points more, so the icon doesn't flicker under an unsteady finger.
- A row that leaves keeps the speed of the throw and takes the icon with it. The gap starts to close as they pass the
  edge of the screen, not after the row has stopped.
- A row that comes back does so without overshoot. Past its place, the colour on the other side would flash.
- On a side without an action the row gives by 28 points at most.

## Changing it

- The deciding point is in `verdict.ts`. `icon` can also be your own element, in `theme.onSlab` and about 26 points.
- To undo, put the item back in your data with `comesFrom` set to the side it left by. The gap opens and the row slides in.
- The row has the colour of the page. If your list lies on something else, give its content that background.
- It works in the `ScrollView` and `FlatList` from gesture-handler, and several rows can move at once.
- `tone` of a side is its colour: `bad` for what throws the row away, `good`, or the theme's own.

## Accessibility

Both sides are actions on the row, read out by their `label`.
