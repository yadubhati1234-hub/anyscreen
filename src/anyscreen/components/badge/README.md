# Badge

A drop of colour on the corner of anything, which counts, and can be pulled off on a neck that gives way.

**Use it for** what waits for the person: unread messages, changes, things to answer. `tone="quiet"` for what can wait.
**Not for** labels such as "New" or "Beta", and not for a status. If nobody has to do anything about it, leave it out.

```tsx
<Badge count={unread} label={`${unread} unread messages`} onClear={markAsRead}>
  <Icon name="message" size={30} />
</Badge>
```

## What makes it feel right

- Picked up, a pill gathers into a ball that holds as much, in 0.3 seconds. What stays on the corner empties into it, down to
  36% of its size where the neck breaks: 72 points for one figure, up to 80 for "99+".
- The neck is two circle arcs that touch both balls, so there are no corners. It is thick for the first half and a thread
  of 1.1 points at the break. The two ends then snap into their balls.
- Bring the ball back to within 42% of that distance and it takes hold again. Nothing happens until you let go.
- Let go too early, it swings past the corner and back. Flicked, it flies on, breaks in the air and bursts.
- The burst is eight drops that together are as much as the ball. They keep the throw, fall 12 points and dry up in 0.42 s.
- At 10 and at 100 the figures roll while the pill widens to the right. The round end stays on the corner.

## Changing it

- `onClear` has to set the count to 0. If the count stays, the badge grows back out of the corner, which is right when
  the server said no.
- The ring is painted in the page's colour, because React Native can't cut a hole in just any view. On anything that isn't the page,
  pass that colour as `behind`.
- `inset` moves it in from the corner: about 4 for a square icon, 7 for a round photo, less beside a word.
- Without a child it stands by itself, at the end of a row for example.
- `dot` says that something is new without counting. A dot that gets a `count` grows into it.
- The distances and the drops of the burst are at the top of `liquid.ts`, the springs at the bottom of `useTug.ts`.

## Accessibility

The badge is read as its `label`, and clearing it is an action called `clearLabel`. A screen reader can't reach a badge inside a
button, so there the button's own label has to say the count. The touch area is 13 points larger on every side. With
reduced motion there is no swing and no burst: it is gone.
