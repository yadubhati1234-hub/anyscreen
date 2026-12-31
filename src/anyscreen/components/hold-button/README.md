# Hold button

A key that fills with colour while it's held, and acts only once it is full.

**Use it for** erasing, ending, sending: one thing on the screen that must not happen by accident, but often enough that a
slide would be a chore.
**Not for** anything that can be undone. Do it at once and offer to undo it instead.

```tsx
<HoldButton label="Hold to erase" doneLabel="Erased" onConfirm={erase} />
```

## What makes it feel right

- It fills as time to the power of 1.7: a quarter of the time gives a tenth of the key. A tap shows a sliver of red,
  which explains the button, and the last third goes by in a fifth of the time.
- The key sinks 3 points when touched and 8 by the end, in step with the lacquer. Full, it is let go and comes up 2 points
  above the page as one full key, now with a shadow.
- Eleven ticks lie evenly along the key, so they quicken from 250 ms apart to 55. The confirmation takes the place of a twelfth.
- Let go and it runs back three times as fast. Press again and it carries on from where it is.
- The label is printed twice and seen through an opening, so it turns white exactly where the lacquer is.
- The finger can wander 30 points off the key. Further, and the lacquer runs back until the finger does too.

## Changing it

- `duration` is 1100 ms. Much shorter and a slow tap sets it off, much longer and it feels stuck.
- Pass a shared value as `progress` to move something else along with the hold. In the demo it flattens the recording.
- `ref.current.reset()` lets the lacquer run out again.
- It is red, the theme's `bad`, because most things worth holding for can't be undone. `plain` gives it the theme's colour, for ending or sending.

## Accessibility

A button. With a screen reader the first double tap only asks: its label gains `askAgain`, "Double tap again to confirm".
A second one within four seconds does it. The hold takes as long with reduced motion on, or a touch would be enough.
