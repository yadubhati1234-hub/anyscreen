# Home

The first screen of an app about one day: the next thing to do, on a card of its own, with two more places and an
add button under it. When it is done, the letters turn into the thing after it.

**Use it for** apps where one thing comes next: a move, a shift, a trip, a race day, a set list.
**Not for** a feed, or an overview of many equal things.

```tsx
<Home
  day={day}               // null while it loads
  over={['Moved', 'in']}  // when nothing is left
  onFinish={async (id) => (await api.finish(id)).problem}
  addLabel="Add to the move"
  adds={[{ key: 'box', label: 'Box', icon: 'archive', onPress: addBox }, …]}
/>
```

`onFinish` answers with nothing when it is saved, or with one line to show: "Box 32 is still open upstairs". Then pass the new
`day`, and the page changes by itself. The types are in `day.ts`.

## What it is made of

`TabBar`, `ThumbMenu`, `WordChange`, `Progress`, `AvatarGroup`, `Avatar`, `Button`, `Placeholder`. `Home.tsx` puts it together,
`Pages.tsx` is the pager, `Headline.tsx` the large type, and `Today.tsx`, `Boxes.tsx` and `People.tsx` are the three pages.

## What makes it feel right

- The first card is the answer to "what now?". What is packed and what comes later stand below it.
- The bar and the round button are both 64 high on one line, 10 points apart, so they read as one set.
- The headline changes while the button still shows its tick. The row that came next goes up, the others close the gap.
- Each page is a short list on a card: the day, the boxes with where they are, the people with what they do.
- Pages stay where they were scrolled to. A finger can take hold of them halfway, and the marker in the bar goes with them.

## Changing it

- `what` is one short word. Longer ones are set smaller by `sizeFor` in `day.ts`.
- `title` is the name of the day, "Moving day". For another subject, rewrite `Boxes.tsx` and `TABS` in `Home.tsx`.
- Leave out `Progress` if nothing is being counted. Don't put a second bar in.
- The page needs 110 points of space at the bottom, for the bar.

## Accessibility

The headline is read out when it changes, and so is a refusal. Pages out of sight are hidden from screen readers. People can be
picked from the group as actions. With reduced motion words and pages are simply there.
