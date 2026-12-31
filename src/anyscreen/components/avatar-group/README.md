# Avatar group

The people who are here right now, as one row. Whoever comes slides in at the end, and whoever goes leaves no hole.

**Use it for** who is in a call, in a document, at a rehearsal: a small group that changes while you look.
**Not for** a fixed list of members, or picking somebody. `AvatarGroup` in the avatar component fans out for that.

```tsx
<LiveGroup
  people={here}
  max={5}
  active={[speaking]}
/>
```

## What makes it feel right

- Somebody new comes in from the side the row grows to, and the row makes room first.
- Whoever leaves shrinks where they stand, and the others close up behind them.
- It never says "+1": that takes as much room as the face.
- Whoever is `active` stands a little higher. That is enough, and needs no green dot.

## Changing it

- Give each person an `id` if two could have the same name.
- The gap between two faces has the colour of the page. On anything else, set `ground`.
- Without a picture there are two letters, always on the same tone for the same name.

## Accessibility

Read as one line with all the names. `say` writes it your way: "Tove, Bilal and 3 others are here".
