# Tag input

Words that turn into tags as you write them, with a comma or return.

**Use it for** ingredients, skills, people to invite, anything with a handful of short names.
**Not for** a choice among fixed words. Take chips.

```tsx
<TagInput
  label="What’s in it"
  tags={tags}
  onChange={setTags}
  suggestions={['Oat', 'Barley', 'Buckwheat']}
/>
```

## What makes it feel right

- The tags lie in a well, so what is chosen stands above what is only offered.
- Backspace in the empty field picks the last tag. Only the second press takes it away.
- Write one that is there already, and that one shakes.
- Paste "rye, spelt, salt" and there are three tags.
- A word that doesn’t fit goes to the next row while it is being written.

## Changing it

- `suggestions` are offered below, those that fit first.
- `most` is how many there may be. The field goes away when they are full.

## Accessibility

The field reads out which tags there are. Each tag is a button that says what it does: "Remove Rye".
