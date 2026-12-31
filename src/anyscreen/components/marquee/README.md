# Marquee

A line that runs without end. Put a finger on it and it stands. Push it, and it coasts back into its own speed.

**Use it for** a programme, names, logos: things that are nice to come across.
**Not for** anything people must read. They would have to wait for it.

```tsx
<Marquee speed={40} label="17:30, Salt House">
  <Text style={big}>17:30</Text>
  <Text style={big}>Salt House</Text>
</Marquee>
```

## What makes it feel right

- It stops under a finger at once, so a word can be read.
- A push goes on in either direction and slows down into its own speed in under a second.
- The content is repeated as often as the width needs, also on a tablet.

## Changing it

- `speed` is in points a second. Below 0 it runs the other way: let two lines above each other run apart.
- `start` begins somewhere else in the round, so that lines don’t stand in step.
- `gap` is the space between things, and between the end and the next beginning.

## Accessibility

Give it a `label` and it is read out once, as that. The copies are hidden. With reduced motion it stands still and can be pushed by hand.
