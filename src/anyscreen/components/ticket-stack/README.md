# TicketStack

A pile of cards, each in its own tone. Throw the top one left or right, and the next one is there.

**Use it for** many small yes-or-no decisions, one at a time: dishes, names, photos to keep, words to learn.
**Not for** decisions people need to compare, or ones that are hard to take back.

```tsx
<TicketStack
  ref={stack}
  items={dishes}
  keyOf={(d) => d.id}
  label={(d) => d.name}
  paper={(d) => tones.at(d.tone)}
  renderItem={(d) => <Picture of={d} />}
  onDecide={(d, side) => side === 'right' && add(d)}
  left="Not tonight"
  right="Tonight"
/>
```

## What makes it feel right

- The spot you touch stays under your finger, whatever the card does. The rest of it lags behind, so held low it leans
  one way, held high the other, and held in the middle hardly at all: about 6 degrees for 100 points at the bottom edge.
- It leaves with the speed and the spin it had, then keeps gaining speed, so a card let go slowly doesn't drift.
- It decides at 30% of its width, counting where it is heading. Throwing it back towards the pile always brings it back.
- The cards below rise with the distance the top one has gone, not after it, and lie straight by the time they are on top.
  In the pile they are up to 1.7 degrees askew, so their tones show at the edges.
- The next card can be taken while the last one is still in the air.
- The word slides out from under the pile, on the side the card has left. It is on the page, never on the card.
- In a browser the left and right arrow keys decide too.

## Changing it

- `paper` is the colour of a card, the theme's `raised` unless you say otherwise. Take tones of one hue from `useTones()`, and give neighbours very different ones.
- A card shows anything: a photo, a drawing, words. Let the picture run off its edges. The corners are 4 points, as if cut with a knife.
- `height` is one card. The pile and the word take another 124 points below it.
- Decided cards may stay in `items` or be taken out. To start again, give the component a new `key`.
- `ref.flick('left')` is for buttons. `ref.undo()` brings the last card back from where it went, and calls `onUndo`.
- `empty` lies on the page and is uncovered by the last card.
- `LEAN` and `PULL` in `throw.ts` are the weight of the card. Less lean feels like cardboard, more like a wet cloth.

## Accessibility

The top card is read out by `label` and has two actions, named by `left` and `right`. The cards below are hidden.
