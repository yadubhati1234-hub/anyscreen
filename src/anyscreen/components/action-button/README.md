# Action button

A button with only an icon, whose lines move over into the next icon when its meaning changes.

**Use it for** a lock that opens, play and pause, sound on and off, or any single tap that needs no words.
**Not for** an action people have to read to trust. Give that one a label.

```tsx
<ActionButton
  icon={locked ? 'lock' : 'unlock'}
  label={locked ? 'Unlock the door' : 'Lock the door'}
  on={locked}
  onPress={() => setLocked(!locked)}
/>
```

## What makes it feel right

- Every icon is drawn with the same number of lines and points, so any of them can turn into any other. Each line goes to the one nearest to it.
- The lines arrive like the hand of a clock: a touch past, and back.
- Pressed again halfway, they turn round from where they are.
- Switched on, the colour fills the button from below and the lines change colour where it passes.

## Changing it

- 34 icons come with it: `glyphs` lists them. Add your own there, on a 24 point grid.
- `kind="bare"` leaves out the ground, `solid` is always filled.
- `Glyph` is the drawing alone, for inside a button of your own.

## Accessibility

A button that reads out `label`. With `on` it says whether it is on. The label should say what the press does, not what the icon looks like.
