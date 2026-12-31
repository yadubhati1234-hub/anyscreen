# Carousel

One card at a time, with the next one looking in at the side, and dots that hand their length on.

**Use it for** photos, places, or offers people look through in order.
**Not for** things people have to find or compare. Give them a list.

```tsx
<Carousel
  items={prints}
  keyOf={(p) => p.id}
  labelOf={(p) => p.title}
  index={index}
  onIndex={setIndex}
  renderItem={(p) => <CarouselPhoto source={p.source} />}
/>
```

## What makes it feel right

- A `CarouselPhoto` is wider than its card and moves behind it, like a view past a train window.
- The long dot gives its length to the next one as the finger moves. The row never changes its width.
- A flick goes one card on. The next card comes up to full size as it arrives.
- With more than seven cards the dots move along, and the ones at the edge get smaller.
- With a mouse, two round arrows come up over the pictures, and a click on what looks in at the side goes there. So does a click on the dots.

## Changing it

- `peek` is how much of the next card is to be seen, `gap` the space between.
- `PageDots` works on its own: give it a shared value and a `count`.
- `depth` is how far a photo lags behind. 0 fixes it to its card.
- Only five cards are drawn at a time, so the list can be long.

## Accessibility

One control that can be adjusted: swipe up or down for the next card. It reads out `labelOf` and "2 of 6".
