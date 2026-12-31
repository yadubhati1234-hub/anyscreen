# Step slider

A few named stops on a track, and a solid block that slides from one to the next. Words step aside for it.

**Use it for** three to six choices that go from less to more: a size, a strength, a speed, how often.
**Not for** a number (`Slider`), for choices without an order (`SegmentedControl`), or for more than six (`WheelPicker`).

```tsx
<StepSlider
  label="Print size"
  options={[
    { key: 'a4', label: 'A4' },
    { key: 'a3', label: 'A3' },
    { key: 'a2', label: 'A2' },
  ]}
  value={size}
  onChange={setSize}
/>
```

## What makes it feel right

- Letters change colour exactly at the edge of the block, also in the middle of a letter: the block is a window on a second set of words.
- A word gives way by up to 15 points as the block comes, and goes back to its place under it. At rest nothing is out of place.
- Within 0.3 of a stop the block is drawn in and stays behind the finger. In between it follows exactly.
- Held, it is lifted by 2 points. It is caught in mid-flight without a jump.
- Thrown, it passes stops and ticks at each. Past the last one it gives by up to 0.22 of a stop and takes the word along.
- The space between two words is the same however long they are, so stops can lie at unequal distances.
- A tap on a word sends the block there.

## Changing it

- `size` is the size of the letters. The block takes the width of its word, and changes it on the way to the next.
- `position` is a shared value that holds where the block is on every frame, in stops. Let a drawing grow along with it, as in the demo.
- `renderMark` puts your own drawing under a stop, faint until the block is there. The row gets as high as the tallest.
- The block is the theme's `gloss` (`slab` on a black page), the words `onGloss` and `quiet`.
- The corners are a third of the height, so they stay round at any `size`. `RIM` is what is seen of the track around the block. Leave 4 points beside it.

## Accessibility

One adjustable control. It reads out `label` and the chosen word, and swiping up or down goes one stop on. A finger that goes up or down
over it scrolls the page. With reduced motion the block is at the stop at once.
