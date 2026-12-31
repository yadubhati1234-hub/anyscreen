# Action sheet

What can be done with a thing, from below, where the thumb is. Slide over the rows and let go on one.

**Use it for** three to seven actions on a photo, a message or a file.
**Not for** settings, or a choice that has to be compared. Use a bottom sheet.

```tsx
<ActionSheet
  open={open}
  onClose={() => setOpen(false)}
  title="Lighthouse from the ferry"
  actions={[
    { label: 'Print it', note: 'Ready on Thursday', icon: 'photo', onPress: print },
    { label: 'Throw away', icon: 'trash', danger: true, onPress: bin },
  ]}
/>
```

## What makes it feel right

- One touch is enough: put the finger down, slide to the right row, let go. A tap works too.
- The mark runs from row to row under the finger, and the words change colour exactly where it covers them.
- What can’t be undone stands apart, so nobody slides onto it by accident.
- Slide off the rows and nothing happens. Pull down past the end and the sheet goes.
- A mouse has the mark under it before it is pressed, and over what can’t be undone the mark turns red.

## Changing it

- `note` is a second line, for what the label can’t say: when, how much, how long.
- `danger` puts an action in its own block at the end, wherever it is in the list.
- `disabled` keeps a row in its place, but the mark skips it. Say why in `note`.
- `picture` shows the thing itself before its name, and `detail` is a second line under the title.

## Accessibility

Focus stays in the sheet. Each row is a button with its label and note. The dark page behind it and the back button close it.
