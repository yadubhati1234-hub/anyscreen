# Stepper

Plus and minus around a number that rolls. Hold a key and it runs.

**Use it for** a small count that people nudge up or down: servings, guests, copies, tickets.
**Not for** a number people know exactly and want to type, or for a range of hundreds. There a slider or a field is quicker.

```tsx
<Stepper label="People" value={people} onChange={setPeople} min={1} max={24} />
```

In a row, with halves:

```tsx
<Stepper label="Eggs each" size={28} step={0.5} format={(n) => (n === 1.5 ? '1½' : `${n}`)} … />
```

## What makes it feel right

- The number rolls up when it grows and down when it shrinks. Only the digits that change move, and each by one line,
  however far the number jumps.
- It steps as the finger lands, not as it leaves. If the touch turns into a scroll, the step is taken back.
- Held, it repeats after 350 ms, then faster and faster. After ten steps it moves in fives, then tens, on round numbers.
- While it runs, the digits roll without stopping and blur. They come to rest when the finger lifts.
- At the end of the range the number knocks against it, and the key turns grey.

## Changing it

- `size` is the height of the digits. The keys follow, from 36 to 64 points.
- `onChange` runs at every step. Save or send in `onSettle`, which runs once the finger has gone.
- The speed is in `pause` and the size of the steps in `advance`, both in `hold.ts`.
- `Roll` is exported too, for amounts that depend on the number: `<Roll text="1½ tbsp" value={1.5} size={17} color="#000" />`.

## Accessibility

The number is adjustable: VoiceOver and TalkBack move it one step at a time and read out `format(value)`. The keys are
buttons as well, called `moreLabel` and `lessLabel`. With reduced motion the digits change without rolling.
