# Thumb menu

A round button in the corner that opens into a card of three to six actions, for one hand.

**Use it for** the one or two things a page is there to add: a note, a photo, a payment, a visit.
**Not for** places in an app (use the tab bar) or actions on something in the page (use the hold menu).

```tsx
<ThumbMenu
  label="Add to the notebook"
  actions={[
    { key: 'note', label: 'Note', detail: 'Write it down', icon: 'pencil', onPress: addNote },
    { key: 'photo', label: 'Photo', detail: '14 so far today', icon: 'camera', onPress: addPhoto },
    { key: 'sound', label: 'Sound', detail: 'Up to ten minutes', icon: 'mic', onPress: record },
  ]}
  style={{ position: 'absolute', right: 20, bottom: 32 }}
/>
```

## What makes it feel right

- Press, slide up and let go is one movement. Tap to open and tap to choose works as well.
- The icons stand exactly above the button, on the way of the thumb, and the words beside them, where no thumb covers them.
- The card grows out of the button. It leaves in the button's colour, turns into paper, and the button keeps a cross.
- A light lies under the finger. It leans up to 4 points towards it inside a row, glides to the next, and fills the icon.
- The icon that was picked drops into the button and becomes it. It stays for 0.9 seconds, so you see what was done, and
  then the plus turns back in. The button can be pressed again at any point of this.
- The bed of an icon, its row and the card share one middle: corners of 21, 27 and 32 points, 6 and 5 apart.
- A thumb can slip 28 points off the card before it lets go of its row. Let go there, and nothing happens.

## Changing it

- `side="left"` puts it in the other corner and turns the card round. `detail` can be left out, for all or for some.
- With another `icon` than the plus, that one turns away and a cross turns in.
- Sizes and the rows are in `card.ts`, without React. The springs are at the end of `ThumbMenu.tsx`.

## Accessibility

A button that says whether it is open, then a menu that keeps the focus, with one item per action and a Close button.
Android's back closes it. With a mouse, the light follows the pointer. With reduced motion everything is in its place at once.
