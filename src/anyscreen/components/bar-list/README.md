# Bar list

Bars from the largest to the smallest, with their names on them. New values send every row to its new place.

**Use it for** what is most: pages visited, songs played, words looked up, cities by visitors. Three to ten rows.
**Not for** things in an order of their own, such as days ([`bar-chart`](https://anyscreen.dev/components/bar-chart) in Pro).

```tsx
<BarList label="Words looked up today" bars={[{ id: 'yule', name: 'yule', value: 2640 }, { id: 'myrrh', name: 'myrrh', value: 3905 }]}
  selected={word} onSelect={setWord} width={390} />
```

## What makes it feel right

- The name lies on the bar, not beside it, so the bars get the whole width. Where a bar ends in the middle of a number, the digits change their tone exactly there: the bar is a window with the same words in another colour behind it.
- When the values change, all rows move at once and at one speed (0.55 seconds, no bounce). One that rises passes over the others.
- What is new comes in through the foot and grows on the way. What drops out runs back to nothing and leaves there too.
- One row has the strongest tone, all others share one that steps back. They are told apart by length already.

## Changing it

- Pass the bars in any order. The list sorts them.
- `max` keeps the scale when two lists stand side by side. Left out, the largest bar fills the width.
- `row` is the height of a bar. Under 40 points a finger misses.
- `inset` is where the names begin, and should be the margin of the page.

## Accessibility

Each row is a button that says its name and its value. Without `onSelect` it is only read.
