# Button group

Buttons that belong together, in one body. What is on is one piece of colour, also when it is two neighbours.

**Use it for** bold, italic and underline, alignment, or smaller and larger.
**Not for** moving between pages of an app. That is what tabs are for.

```tsx
<ButtonGroup
  label="Alignment"
  items={[
    { value: 'left', label: 'Left', icon: ({ size, color }) => <AlignLeft size={size} color={color} /> },
    { value: 'right', label: 'Right', icon: ({ size, color }) => <AlignRight size={size} color={color} /> },
  ]}
  selected={side}
  onChange={([next]) => setSide(next)}
/>
```

## What makes it feel right

- Two neighbours that are both on grow together, and part again when one goes off.
- With one choice, the colour slides to it and stretches a little on the way.
- The thin lines between the parts disappear where the colour is.

## Changing it

- One choice, several with `multiple`, or none: leave out `selected` and every press just runs `onPress`.
- An `icon` is one of ours by name, or a drawing of your own. Without one the label is written out.
- `even` makes all parts equally wide. Otherwise each is as wide as what is in it.

## Accessibility

A group named by `label`. Its parts are radio buttons, checkboxes or plain buttons, depending on how many can be on.
