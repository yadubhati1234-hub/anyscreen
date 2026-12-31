# Live line

A value that keeps changing, drawn by a pen while the paper runs on. Give it the latest value, and it does the rest.

**Use it for** wind, power, heart rate, a price: anything that is measured every few seconds.
**Not for** a finished day. Use a chart that shows all of it at once.

```tsx
<LiveLine label="Wind" value={wind} history={lastMinute} least={20} marks={[10, 20, 30, 40]} width={390} height={520} />
```

## What makes it feel right

- The line is what a pen would draw. A new value pulls the pen, and the paper shows the way it took, so values may come as unevenly as they like.
- The scale adapts softly to what can be seen, and never shows less than `least`, so a calm hour looks calm.
- A finger stops the paper. Let go, and it runs on to the present in 0.7 seconds. Nothing is lost meanwhile.
- After an hour in the background it goes on where the value is now, without racing through the hour.

## Changing it

- `history` fills the line before the first value arrives: any number of values, evenly spread over `seconds`.
- `marks` are the places on the scale. Give more than fit; those outside stay hidden.
- `onLook` tells the value under the finger and how long ago it was. Show it in place of the current one.
- `AHEAD` in `LiveLine.tsx` is the room on the right of the pen.

## Accessibility

Read out as its label and the current value, in `format`. It draws on every frame while it is on screen, so take it off when nobody looks.
