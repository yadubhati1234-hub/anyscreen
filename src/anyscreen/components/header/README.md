# Header

A large page title that the scroll carries up into the bar, as one piece of type.

**Use it for** the top of any page that scrolls: a list, an article, settings.
**Not for** a page that doesn't scroll and has no way back. A line of text is enough there.

```tsx
<HeaderScreen title="Holm causeway" left={<BackButton />} right={<ShareButton />}>
  <Article />
</HeaderScreen>
```

With a list of your own:

```tsx
const link = useHeader();
<View style={{ flex: 1 }}>
  <Header title="Orders" link={link} footer={<SearchBar />} />
  <Animated.FlatList {...link.scroll} data={orders} renderItem={renderOrder} />
</View>
```

## What makes it feel right

- There is one title, not two that fade. Up, it moves by exactly what the finger moves, and it is level with the bar after
  50 points. The size goes from 40 to 17 over the same way.
- Sideways it is ahead of the finger (a cubic curve), so it has passed the back button before it is level with it.
- Let go in between, the page settles at the nearer end. A page only just longer than the screen gets the few points it
  would need to do that.
- The hairline comes over 8 points, and only once the first line of the content has reached the edge of the bar.
- Pulled down, the title goes with the page and grows, by a tenth at the very most.

## Changing it

- `large={false}` for a page inside another one. The title is in the bar from the start, and stays there when the page is pulled.
- `footer` goes up with the title and stays under the bar. A search field goes there.
- `size` is the large title. A title that doesn't fit is set up to 38% smaller before it is cut off.
- `useHeader` needs an animated list (`Animated.ScrollView`, `Animated.FlatList`). If you set your own
  `contentContainerStyle`, put `link.scroll.contentContainerStyle` last in it.
- To pull to refresh, put the list in `<PullDrop header={link}>` and spread nothing on it. Its README shows the whole page.
- The bar is 52 points high, `BAR` in `Header.tsx`. The curve is in `path.ts`, without React.

## Accessibility

One heading, read before the page. It grows with the phone's text size up to 1.4 times, and the space for it grows too.
