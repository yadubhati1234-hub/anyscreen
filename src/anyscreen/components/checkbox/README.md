# Checkbox

A small box with a tile that drops in, is ticked by hand, and flips out again.

**Use it for** choosing any number of things from a list, agreeing to something, and things to get done (`strike`).
**Not for** a setting that takes effect at once (`Switch`), or one choice out of several (`RadioList`).

```tsx
<Checkbox label="Send me the receipt" checked={receipt} onChange={setReceipt} />

<Checkbox
  label="Clothes"
  detail={`${packed} of ${clothes.length} in the bag`}
  checked={packed === 0 ? false : packed === clothes.length ? true : 'mixed'}
  onChange={(on) => packAll(clothes, on)}
/>
```

## What makes it feel right

- The tile comes from above, 1.45 times its size, and fills the box after a quarter of a second. The outline of the box takes
  the theme's colour before that, under a finger or a mouse.
- The tick is drawn at the speed of a hand: gently down, almost still at the corner after 46% of the time, then faster and
  faster. 0.3 seconds in all.
- With `strike`, the pen goes on: it leaves the tick and crosses out the label at the speed it had, one line after the other.
  A long label takes longer, but never more than 0.62 seconds. The words turn grey as they are crossed out.
- A finger tips the tile by 13 degrees over the edge it will turn on. Let go, and it flips out over that edge in 0.23 seconds,
  while the line through the words runs back.
- Tap again while it is on its way out and the same tile falls back in, with its tick still on it.
- The bar and the tick are one line with one corner. Going from some to all, the bar bends.

## Changing it

- `checked` is yours. A parent is `'mixed'` when some of its children are checked, and `onChange` then gives `true`.
- Put a price or a weight beside it in a row, and give the checkbox `style={{ flex: 1 }}`.
- `bare` leaves only the box, for a table or the corner of a photo.
- `size` is the box, `labelStyle` the words. The line through them follows the size of the letters.
- The tick, the bar and the speed of the pen are in `pen.ts`.

## Accessibility

A `checkbox` that is checked, not checked or mixed, named by its label and detail. The words are part of the target, which is
at least 44 points tall. The box's outline has a contrast of 3 to 1 on the page. With reduced motion the tile, the tick and
the line are simply there.
