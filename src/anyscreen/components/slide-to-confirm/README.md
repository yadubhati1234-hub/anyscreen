# Slide to confirm

A bolt in a channel. Take it nearly all the way and it shoots home by itself.

**Use it for** paying, sending money, ending something for good: one step on the screen that must not happen by accident.
**Not for** anything that can be undone, or anything done several times a day. A button is faster.

```tsx
<SlideToConfirm
  label="Slide to pay"
  doneLabel="Paid"
  onConfirm={() => bank.pay(order)}
/>
```

Return a promise from `onConfirm` and the arrow runs through the bolt until it settles. If it resolves, the arrow is
replaced by a tick. If it rejects, the bolt comes back; say why somewhere else on the screen.

## What makes it feel right

- The first 90% is the hand's work. The last 10% is a nearly undamped spring that is still speeding up when it reaches
  the end, so it lands after about 80 ms and the whole piece jumps 3 points with it. That is the moment it counts.
- It can't be thrown. A flick carries on for a few points and falls back, at any speed. `bolt.test.ts` proves it.
- Falling back is slower than the rest of the library, a response of 0.52 s against the usual 0.42, because the bolt is heavy.
- Caught on its way back, it stays exactly where it was caught.
- Pulled past either end, the piece itself follows, by 9 points at most.
- A tap makes the bolt hop 13 points. That shows how it works, so the screen doesn't need to say it.
- Under a mouse the bolt moves 5 points the way it wants to go.
- The word waits under the bolt and comes out when it's true.

## Changing it

- It is as wide as its parent. Give it at least 240 points, or the way is too short to mean anything.
- `ref.current.reset()` sends the bolt back to the start.
- `BY_HAND` in `bolt.ts` is the share that has to be done by hand. Below 0.8 it starts to feel like a trick.

## Accessibility

A button. With a screen reader the first double tap only asks: its label gains `askAgain`, "Double tap again to confirm".
The second one does it. `doneLabel` is read out once it has gone through.
