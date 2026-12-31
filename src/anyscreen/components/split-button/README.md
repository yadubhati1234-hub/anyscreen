# Split button

One button that comes apart into two, and closes again. For something that is stopped first and decided about after.

**Use it for** pause, then finish or go on. Cancel, then keep or refund.
**Not for** two choices that are always there. Put two buttons.

```tsx
<SplitButton
  split={paused}
  whole={{ label: 'Pause', icon: 'pause', onPress: pause }}
  halves={[{ label: 'Finish', icon: 'flag', onPress: finish }, { label: 'Go on', icon: 'play', onPress: goOn }]}
/>
```

## What makes it feel right

- It is cut in the middle: both edges are straight at first and round off as the gap opens.
- The words come in after the cut, from the side they belong to.
- For the first moment after the cut neither half can be pressed, so a double tap ends nothing by mistake.

## Changing it

- `quiet` makes a half white as they come apart, so that the other one stands out. The colours are `slab` and `onSlab`.
- `height` and `gap` are yours. The ends stay round.
