# Stream graph

Amounts of several things over time, as one stream that runs down the screen. It parts around the layer under the finger.

**Use it for** three to eight things that come and go over a long time: birds at a feeder, topics in the news, what a baby eats.
**Not for** reading exact values off a scale. It has none. For that use [`line-chart`](../line-chart) or [`area-chart`](https://anyscreen.dev/components/area-chart) in Pro.

```tsx
<StreamGraph label="Birds at the feeder" streams={[{ id: 'tit', name: 'Blue tits', values: weekly }]} value={{ id: 'tit', at: 14 }} onChange={setSpot}
  point={(week) => '9 Apr'} marks={[{ at: 2, label: 'Jan' }]} width={390} height={640} />
```

## What makes it feel right

- It runs from top to bottom, because a phone is taller than wide. A year gets twice the length it would have across.
- Around the finger the stream parts, and the layer stands free. A little further on the water has closed again.
- A name stands inside its layer, at the widest place. If it doesn't fit there, it stays away.
- The line under the finger says when, and passes behind the names. The marks beside it make room.
- Along a bank the finger keeps its layer until it is five points into the next one, so nothing flickers.
- A mouse moves the line without a click.

## Changing it

- `calm` evens out single counts before they are drawn, twice unless you say. The value you show in your own text is still the counted one.
- `PUSH` and `REACH` in `StreamGraph.tsx` are how far it parts, and how far up and down.
- The order of the layers is yours. Put what is always there on the outside, and what comes in bursts in the middle.

## Accessibility

One adjustable control: a swipe up or down goes to the next point in time, and the action "Next layer" to the next thing. It reads when, what and how many.
It takes vertical drags, so give it a screen of its own instead of a place in a page that scrolls.
