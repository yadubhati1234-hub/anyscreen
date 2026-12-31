# Product card

Something to buy: its photo, its price, and a plus that opens into a counter.

**Use it for** a shop with two columns, a menu, a list of things to order again.
**Not for** the page of one thing. That needs more than a card.

```tsx
<ProductCard
  name="Shade for one"
  price="£48"
  note="30 × 40 cm, 3 left"
  photo={require('./window.jpg')}
  stock={3}
  count={bag.window}
  onCount={(n) => setBag({ ...bag, window: n })}
/>
```

## What makes it feel right

- The plus stays where it is. The counter opens to its left, so a second tap needs no aim.
- Take the last one out, and it closes over the 1. Nobody sees a 0.
- At the end of the stock the plus goes pale.
- Under a mouse the photo comes a little closer, and the plus rises.

## Changing it

- `was` is the old price, struck through.
- `stock={0}` marks it as sold.
- `onPress` opens the page of the product.
- `ratio` is the shape of the photo, 0.8 unless you say.

## Accessibility

The photo is one button with name, price and note. Plus and minus say which product they are for, and the new number is read out.
