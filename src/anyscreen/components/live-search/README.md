# Live search

Search as you type, with what you looked for last, groups to narrow it down, and the match marked in every result.

**Use it for** food, places, people, settings, all in one field.
**Not for** a filter with prices and sizes.

```tsx
<LiveSearch
  label="Search food, places, people"
  kinds={[{ key: 'food', label: 'Food' }]}
  recent={['Salmon with spinach']}
  onSearch={(text) => api.search(text)}
  onOpen={(hit) => open(hit)}
/>
```

It is as wide as its parent and as high as what is in it.

## What it does

- If a group has nothing, it says how many there are in the others, and takes you there.
- Without a connection it says so, and keeps what you typed.
- A name is found without its accents.

## Changing it

- `onSearch` gives the results in the order to show them, and rejects when it couldn't search.
- Import `fits` from `./words` to search a list on the phone the same way.

Cards, buttons and keys come from `foundation/kit`, so a change there reaches all the large components.

## Accessibility

The arrow keys go through the results, and Enter opens one.
