# Pie chart

A pie whose slices can be pulled out. What each one makes of the whole is written on the plate, where it was.

**Use it for** two to six parts of a whole, when one of them is large enough to be the news: who cooked, where the money went, how people voted.
**Not for** comparing parts that are nearly equal ([`bar-list`](../bar-list)), or more than six of them ([`tree-map`](https://anyscreen.dev/components/tree-map) in Pro).

```tsx
<PieChart label="Who cooked in November" slices={[{ id: 'mira', name: 'Mira', value: 12 }, { id: 'tomas', name: 'Tomás', value: 9 }]}
  selected={who} onSelect={setWho} size={360} />
```

## What makes it feel right

- A slice only moves along its own middle line, outwards, however crookedly it is pulled. That is what makes it look cut and not cut out.
- It comes out easily for 70% of the radius, then it resists. Let go, it slides back and stays 16 points out, because it is the chosen one.
- The share lies on the plate, as near to the middle as the slice is wide enough. That is where the plate shows first, and the figure comes with the pull.
- The cut is 3 points wide everywhere, and corners are rounded by 3.5. The slices are drawn 5 points smaller with a round stroke of 7 around them (`cut.ts`).
- The first slice has the theme's own colour, and the rest calm neighbours of it, so they are told apart without a legend.
- A mouse draws the slice under it out by 6 points, before anything is pressed.

## Changing it

- `size` includes 22 points of room on each side for the slice that is out.
- `pull={false}` leaves only the tap, for a pie on a page that scrolls.
- Names are left out where the slice is too narrow for them, so say the name of the chosen slice beside the pie as well.

## Accessibility

Each slice is a button that says its name, its value and its share.
