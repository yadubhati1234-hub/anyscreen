# Pull drop

Pull to refresh with a drop of liquid that is drawn out of the edge above the list, breaks off and lands on the first row. Or, with `Sea`,
one that leaps out of a living sea in cross-section and falls back in with rings running out along the surface.

**Use it for** a list that gets new rows at the top: readings, departures, messages, orders.
**Not for** content that updates by itself, or a page with nothing above the list for the drop to come from except a photo.

```tsx
<PullDrop onRefresh={load} label="Get new orders">
  <FlatList data={rows} renderItem={({ item }) => <PullDropRow><Order {...item} /></PullDropRow>} />
</PullDrop>

const sea = useSea();
<Sea link={sea} waves={1.4} period={9} surface={200} float={<Buoy />} style={{ height: 400 }}>{number}</Sea>
<PullDrop sea={sea} onRefresh={load} onLand={showNew}><FlatList … /></PullDrop>
```

Under a `Header`, pass `header={useHeader()}` instead and give the header the same link. Both use the one ref of the list.

## What makes it feel right

- The drop is circle arcs from one number, how far it reaches. Its skin starts 30 points to each side; at 88 the neck is half a point
  thick and breaks. Both ends recoil, and the ball rings at 0.34 s, as much wider as it gets lower. Pull back and it joins on again.
- The crests are narrower than the troughs. Lines under the surface show the movement dying away with depth, and rings die away sooner than swell.
- Pulling raises the swell up to 38 points under the finger, and draws the surface tight there, so the drop always stands on it.
- The drop falls 190 ms, leaves a hole that closes, and rings run out at 210 points a second. What floats rides over them.
- `waves` and `period` are real metres and seconds: a higher sea is steeper, a longer one slower. Changes take 1.8 s.

## Real scrolling

- iOS: the system's own bounce is the pull. Android and browsers don't bounce. A pan beside the native scroll takes over where the list ends at its top.
- Give it a `ScrollView` or `FlatList` from `react-native`, not the ones from gesture-handler, which bring a gesture of
  their own. With `children` as a function, spread the props it gets on it.

## Changing it

- `Sea`: the water is sea blue, or `color`. The swells behind are mixed from it and the page. `surface` is how far down still
  water is: leave 125 points of air above it. `float` is any drawing, up to `floatWidth` wide. Write on the water in `useWater().on`.
- `tone` is the drop's colour without a `Sea`: give it the colour of what it hangs from. `BALL` and `BASE` in `hanging.ts` set its size.
- Wrap rows in `PullDropRow` to have new ones push in after the landing. Change everything else that is new in `onLand`.

## Accessibility

A button named `label` refreshes without a pull, and `doneLabel` is announced. With reduced motion the sea stands still.
