# Tab bar

A bar that floats over the bottom of the screen, with a marker that runs from tab to tab.

**Use it for** the three to five main places of an app.
**Not for** switching the view of one thing (use the segmented control), or for actions such as "New".

```tsx
<TabBar
  tabs={[
    { key: 'live', label: 'Live', icon: (color) => <Icon name="waveform" color={color} /> },
    { key: 'schedule', label: 'Schedule', icon: (color) => <Icon name="calendar" color={color} /> },
    { key: 'you', label: 'You', icon: (color) => <Icon name="person" color={color} /> },
  ]}
  value={tab}
  onChange={setTab}
/>
```

**The bar lies over the page and hides its end**, so every page that scrolls needs room there. `TabBarSpace` is exactly that room,
with the phone's own lower edge in it. Put it last, or give a list the same number:

```tsx
<ScrollView>
  {rows}
  <TabBarSpace />
</ScrollView>

const space = useTabBarSpace();
<FlatList contentContainerStyle={{ paddingBottom: space }} … />
```

## What makes it feel right

- The marker carries its colour with it. Icons and labels are there twice, white on the bar and black inside the marker, clipped
  by it and moved against it, so an icon is black exactly where it is covered.
- The two ends of the marker have a spring each: 0.3 seconds in front, 0.42 behind. It stretches on the way and closes up.
- A tap opens only the tab it goes to. Those in between change colour as the marker passes, but don't open.
- Rest a finger for 0.18 seconds, or slide 6 points, and the marker comes to it. The page changes when the finger lifts.
- Under a mouse an icon rises by a point or two before it is clicked.

## Changing it

- Put it last in a full-screen view. It adds the safe area itself. The pages under it end with `TabBarSpace`.
- `position` is a shared value holding the page number, in fractions while pages move. Drive it from a pager and the marker
  follows a swipe. After a tap the marker goes first and waits for the pages. The demo has a complete pager.
- Icons are 24 points. Labels are one short word: with five tabs on a narrow phone, a long one is cut.
- `places.ts` is the layout, without React: it says where every tab is while one of them is open.
- `badge` on a tab is a number, or `true` for a dot. It leaves when the tab is open.
- `action` puts a round key beside the bar, for the one thing people do from everywhere.
- `away` is a shared value from 0 to 1 that moves the bar below the screen. Drive it from a list that scrolls.

## Accessibility

A tab list with a tab for each place, its label and whether it is selected. No target is narrower than 44 points. The
order stays left to right in right-to-left languages.
