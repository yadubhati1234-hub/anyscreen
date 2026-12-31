# Status tag

The state of something in a word, on a ground that fills up with colour as it gets closer to being done.

**Use it for** orders, tasks, invoices: where each row of a list stands.
**Not for** a number on an icon. That is a badge.

```tsx
<Tag label="Drying, 2 of 5 days" fill={0.4} />
<Tag label="Ready" fill={1} icon="check" />
<Tag label="Cracked in the kiln" hollow />
```

## What makes it feel right

- The colour ends in the middle of the word if it has to, and the letters change tone exactly there.
- In a long list you see how far everything is before you read a word.
- A new state rises into place, and the tag takes on its width.

## Changing it

- Without `fill` it is an ordinary quiet label.
- `hollow` is for what has been called off.
- `size="large"` for a page about one thing, `small` for lists.

## Accessibility

Read as its label. A change is read out when the reader is done speaking. Put the state in words: the colour alone isn't spoken.
