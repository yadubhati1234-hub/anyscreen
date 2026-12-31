# Progress ring

A ring that fills up to a goal and goes on when there is more: the second lap lies on the first.

**Use it for** one amount against a goal that can be passed: steps, minutes read, money raised. Large with a number in it, or small in a row of days.
**Not for** a file on its way ([`progress`](../progress)), or several goals in one ([`goal-rings`](https://anyscreen.dev/components/goal-rings) in Pro).

```tsx
<ProgressRing label="Steps today" value={12480 / 10000} spoken="12,480 of 10,000 steps" size={320}>
  <Text>12,480</Text>
</ProgressRing>
```

## What makes it feel right

- Past the goal the ring stays full. The first lap steps back to 80% of its colour, and the new one runs over it.
- The end of the second lap casts a short shadow ahead of itself, no wider than the ring, so it reads as lying on top.
- The end is heavy. It takes 0.85 seconds, whatever the way, and never swings past, because a goal is reached or it isn't.
- When it closes, the ring swells by 2.5% once, with a haptic. Only when it happens in sight, not for a ring that was full from the start.

## Changing it

- `thickness` is 11% of the size. Rings under 48 points want 15%.
- `parts` cuts it into pieces for things that are done one by one, and gives the end a straight edge.
- A number in the middle fits up to 18% of the size with five digits.
- In a row of small rings turn off `haptics`, and leave `label` empty when the key around them has one.

## Accessibility

It is a progress bar to a screen reader, which reads `label` and `spoken`.
