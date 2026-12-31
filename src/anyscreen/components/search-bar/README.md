# Search bar

A recessed field with a lens. Its suggestions show what you would add in strong type, and what you have typed in quiet type.

**Use it for** finding something in a list, on the phone or over the network.
**Not for** choosing one of a few known things (`Dropdown`), or text that is kept (`TextField`).

```tsx
<SearchBar
  value={query}
  onChangeText={setQuery}
  placeholder="What do you need?"
  suggestions={rank(tools, query, (tool) => tool.text)}
  onPick={(tool) => open(tool.key)}
  none={<Text>No {query} here</Text>}
  style={{ flex: 1 }}
/>
```

`rank` puts beginnings first, then words that begin with it, then the inside of words. Capitals and accents don't matter.
One or two letters only count at the start of a word. Search somewhere else and pass `busy` while you wait.

## What makes it feel right

- The well gives way to the right and uncovers Cancel, which comes out from behind its edge by 0.6 of its own width.
- The lens turns 28 degrees, so that its handle points at the text. While `busy` it goes round a circle of 3.5 points in 0.82
  seconds, and closes back into its place from wherever it is.
- A row is the same row while it still fits. It moves up on a spring, what doesn't fit is gone in 70 ms, and a new one waits
  70 ms until there is room. One from below the screen travels two rows at most, or the list would be empty meanwhile.
- A placeholder that is short of room beside Cancel gets smaller along with the well, down to 80%. Only what still doesn't fit
  fades out at the end.
- Clearing takes the letters from the end, all of them within a fifth of a second. Your app hears `''` at once.

## Changing it

- The bar only has to have a height, such as `flex: 1`, for the suggestions to scroll under it.
- Give it fifty suggestions at most. Rows aren't recycled.
- Always say something useful in `none`: what else to try, or who to ask.
- Keep the array the same between renders (`useMemo`), or every render compares the rows again.
- Sizes are in `HEIGHT`, `ROW` and `GAP` in `SearchBar.tsx`.

## Accessibility

It is a search field named by `label`. How many were found is read out once the typing pauses for 0.7 seconds, in your
`words`. Rows are buttons. With reduced motion rows are simply in their new place, and the lens dims while it waits.
