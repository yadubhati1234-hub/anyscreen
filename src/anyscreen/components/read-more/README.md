# Read more

The first lines of a long text. The last of them runs out into "more", and opens where it stands.

**Use it for** descriptions, reviews, the story behind a photo.
**Not for** a text people have come for. Show all of it.

```tsx
<ReadMore lines={5}>{story}</ReadMore>
```

## What makes it feel right

- "more" stands at the end of the last line, where the eye is, and not under the text.
- The lines that were there don’t move. The rest is uncovered from the top.
- A text that fits has no button.

## Changing it

- `lines` is how many are seen at first.
- `textStyle` needs a `fontSize` and a `lineHeight`.
- On a card, give `ground` the colour of the card, because the last words fade into it.

## Accessibility

A screen reader reads the whole text at once, closed or open. The button says whether it is open.
