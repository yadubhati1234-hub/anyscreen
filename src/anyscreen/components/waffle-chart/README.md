# Waffle chart

A whole as a hundred tiles, one for each percent. Slide a finger over them, and the tiles of a part join into one piece.

**Use it for** two to six parts of a whole that people should be able to count: grams in a hundred, people out of a hundred, days of a season.
**Not for** parts below one percent. They get no tile.

```tsx
<WaffleChart label="What is in 100 grams" parts={[{ id: 'oats', label: 'Oats', value: 46 }]} value={id} onChange={setId} format={(v) => `${v} grams`} size={342} />
```

## What makes it feel right

- Tiles can be counted, slices can't. And once they have joined, one sees a part as a whole as well.
- They reach out only to their own neighbours, so the outline of the piece stays exactly on the grid (`tiles.ts`).
- They fill up from the lower left, like something that is poured in.
- There are always as many tiles as there should be. Three thirds are 34, 33 and 33.
- The names below are buttons, for whoever finds a word faster than a tone.
- A mouse only has to pass over a part to join it.

## Changing it

- `columns` is how many tiles there are on each side. With 5 there are 25, for a small card.
- `names={false}` leaves out the names, when your screen says them itself.
- Any values will do. They are worked out as shares of their sum.

## Accessibility

Each name is a button that says its value and whether it is chosen. Without the names, say the values in your own text.
