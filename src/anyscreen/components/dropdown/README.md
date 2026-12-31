# Dropdown

A value in a sentence or a form. The list opens around it, and the word you choose goes back into its place.

**Use it for** one choice out of three or more that should stay out of the way until it is needed: a day, a time, a country.
**Not for** two or three choices that can always be seen (`SegmentedControl`), or things to do with something (`HoldMenu`).

```tsx
<Text style={{ fontSize: 40 }}>every</Text>
<Dropdown label="Day" size={40} options={days} selected={day} onSelect={setDay} />
```

An option is `{ value, label, detail?, aside?, disabled? }`. Put them in groups with `{ title, options }`. Needs
`<AnyscreenRoot>` around the app.

## What makes it feel right

- The value and its row are the same type at the same size, so the list opens with its chosen row lying over the word.
  Only the edges move, 0.36 seconds without a bounce. The rows are already in place.
- A choice closes the list around that row, and the row goes home. The page is asked where home is after it has made
  room for the new word, so the word also lands right if the sentence has moved.
- The chevron and the tick are one line. One arm gets shorter and the other longer as the list opens.
- A tap opens it. Held for 180 ms, it opens under the finger, which can slide to a row and let go in one movement.
- The mark lies under the finger, and the label changes colour only where the mark is. One haptic for each row. A mouse has
  it under the pointer before the click.
- Held within 56 points of an end, a long list goes on by itself.
- The page steps back to a fifth of its strength in its own colour, not under a grey cover.

## Changing it

- `size` and `weight` belong to the sentence it is in. Rows are 1.5 times as tall as the type, and never under 46 points.
- It takes its place as its parent aligns it, by `alignItems` or by `alignSelf` in `style`, and never gets wider than its word.
- Leave room for the longest label where the value stands. One that doesn't fit is cut off there, but not in the list.
- Put it at the end of a line of large type. In the middle, every choice moves the words after it.
- `searchable` for more than about twenty options. Such a list keeps to the upper half of the screen, clear of the keyboard.
- Rows aren't recycled, so give it up to about a hundred and fifty.
- Where the list goes is decided in `layout.ts`. A list that fits on the screen is always seen whole, so near an edge it moves
  and takes the word along.

## Accessibility

A button named by `label` that says its value and whether it is open, then a menu that knows which item is chosen. The back
button, the escape gesture and a tap beside it close it. The button gets the focus back. Type grows with the phone's setting up to 1.4.
With reduced motion the list is simply there.
