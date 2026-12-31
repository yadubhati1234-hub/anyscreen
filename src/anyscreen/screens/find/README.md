# Find

Photographs as large as the page. Touch the search, and each one shrinks into its line of a list from where it hangs.

**Use it for** a shop, a collection, recipes, places: things people choose by looking, up to about a hundred at a time.
**Not for** things without a picture, or a search that is the first thing people do.

```tsx
<Find
  title="Prints"
  items={prints}            // null while they load, with width and height of each picture
  failed={!!error}
  onRefresh={refetch}
  onOpen={(id) => router.push(`/prints/${id}`)}
  words={{ search: 'A title or a place', count: (n) => `${n} prints`, … }}
/>
```

## What it is made of

`Header`, `SearchBar`, `Chips`, `PullDrop`, `Placeholder` and `EmptyState`. `Find.tsx` puts it together, `Wall.tsx` is the page of
photographs, `IndexList.tsx` the list they turn into, `layout.ts` where everything stands.

## What makes it feel right

- Browsing and searching are the same pictures. One value, `turn`, takes them from the wall to the list and back to exactly
  where the wall was scrolled, and Cancel works halfway.
- The words go round the lower corner of their picture, never across it.
- Under a mouse a picture comes a little closer inside its edges, and a row of the list lights up.
- A picture keeps its shape in the list, inside 92 by 68 points. Nothing is cropped on the way.
- The wall is only taken away once the list has its pictures, or after 0.16 seconds, so there is no flash of empty page.
- What still fits moves up while you type. What comes back appears where it belongs.
- Pulled down, a drop comes out from under the filters and the new picture pushes in behind it.

## Changing it

- `tags` of the items become the filters, by name. Without tags, take `Chips` out of `Find.tsx`.
- `WORDS`, `ROW` and `THUMB` in `layout.ts` are the sizes. Change them there, the flight is worked out from them.
- Rows aren't recycled. For more than about a hundred items load pages, and ask your server for the search.
- With small files for the list, give `IndexList.tsx` the large one first and change over when `turn` is 1.
- `none` should name something that would be found.
- `Print.tsx` belongs to the demo: what a shop opens when a print is pressed. Give `onOpen` your own page.

## Accessibility

Whichever of the two isn't in use is hidden from screen readers. Rows and photographs are buttons with title, place and what is
left. Android's back ends the search. With reduced motion the list is simply there.
