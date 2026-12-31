# Empty state

Says what isn't there, why, and what to do about it, under an object that can be poked while there is nothing else to do.

**Use it for** a list before its first entry, a search without results, a page that needs a connection.
**Not for** waiting (`Placeholder`, `Progress`), or an error in something the person just did. Say that where it happened.

```tsx
<EmptyState
  art={<Art.Box />}
  title="Nothing on its way"
  body="Paste a tracking number, or forward the shop’s email."
  action={<Button label="Add a parcel" onPress={add} />}
/>
```

## What makes it feel right

- Every poke tells a small joke about being empty, and never the same one twice in a row. `Art.Box` has four, `Art.Lens` four
  and `Art.Cable` three. They can be interrupted by the next.
- `Art.Box` is a real box: every face is worked out from its corners, so you can look into it, turn it over (one speck of
  dust comes out) and see its back. The walls and the lid have a thickness, and the lid changes places with the box when it
  turns. It is brown cardboard, paler inside, so that one sees at once that nothing is in it.
- `Art.Lens` really magnifies. The grey lines are small print, twice as large under the glass. The ring is moved and never
  turned, so the light on it stays where the light is.
- `Art.Cable` comes from both edges of the screen. The ends rest 42 points apart, close enough to want to help.
- They lean with the phone, and move by themselves once, when they arrive.

## Changing it

- Title: what isn't there. Body: why, or what would change it. One action, and none if there is nothing to do.
- `size` is the height of the drawing, 210 by default. Go down to 160 on small screens.
- `Art.Cable` needs the whole width of the screen. The other two go where you put them: add 24 points on the left to line them
  up with the text.
- `print` on `Art.Lens` is the small print, for other languages. Short words, or none fits in the glass.
- `art` takes anything, also a picture of your own.
- A new joke is one more function in `jokes`.

## Accessibility

The title is a heading. The drawing is hidden from screen readers, because it says nothing the words don't. With reduced
motion the objects stay as they are.
