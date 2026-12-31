# Like button

A heart that fills from its middle, with its number. Two taps on a picture do the same.

**Use it for** photos, recipes, comments: a quick yes that costs nothing.
**Not for** rating something. A heart has no middle.

```tsx
<LikeArea onLike={() => setLiked(true)}>
  <Image source={photo} />
</LikeArea>
<LikeButton label="Like Force five" liked={liked} onChange={setLiked} count={1204 + (liked ? 1 : 0)} />
```

## What makes it feel right

- It gives under the finger, and only fills when you let go, in red.
- Seven short strokes run outwards once and are gone after half a second. Taking the like back is quiet.
- Only the digits that change roll.
- On a picture the heart stands where the finger was, at a slightly different angle each time.

## Changing it

- Tapping a picture twice only ever likes it. A second time shows the heart again and changes nothing.
- Leave out `count` for a heart alone. `format` writes it your way: 1.2k.

## Accessibility

A button that says whether it is pressed, with the number in its name. The two taps on the picture are an extra: everything can be done with the button.
