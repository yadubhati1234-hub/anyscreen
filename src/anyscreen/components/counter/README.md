# Animated counter

A number that counts to its next value on wheels, as in an old gas meter: each wheel is pushed on by the one beside it.

**Use it for** a total that is worth watching: visitors, savings, kilometres.
**Not for** a number that changes every second, or one people have to read at once.

```tsx
<Counter label="Rides" value={rides} from={0} size={72} />
<Counter label="Tonnes" value={14.8} decimals={1} after=" t" size={48} />
```

## What makes it feel right

- The last wheel turns evenly and the others wait until it passes nine, so you see how a big number is made of small ones.
- A bigger change takes longer, but never more than 2.4 seconds.
- At the end every wheel stands exactly straight.
- New digits open up in front as they are needed, and the comma comes with them.

## Changing it

- `from` is where it starts when it first appears. Leave it out and it just stands there.
- `delay` lets several start one after another.
- `separator` and `point` write it the German or the Swiss way.

## Accessibility

Read as one number, never as single digits. With `label` a new value is read out. With reduced motion it is simply there.
