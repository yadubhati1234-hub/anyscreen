# Tabs

Pages side by side with their names above. Pull a page and the line under the names goes along.

**Use it for** two to eight views of one thing: hanging, in store, on loan.
**Not for** the main places of an app. Those belong in the tab bar.

```tsx
<Tabs
  value={tab}
  onChange={setTab}
  size={30}
  tabs={[
    { key: 'hanging', label: 'Hanging', count: 4, page: <Hanging /> },
    { key: 'store', label: 'In store', count: 3, page: <Store /> },
  ]}
/>
```

## What makes it feel right

- Pages, names and line are one movement. Halfway between two pages the line is halfway between two names, and as wide as halfway between them.
- The row of names moves on by itself, so the next name is always in sight before it is needed.
- A flick turns one page, never two, and keeps the speed of the finger.
- A page is built when it first comes near. After that it stays, with its scroll position.

## Changing it

- `size` makes the names as large as a heading, and then they are the heading of the screen.
- `count` is a small number after the name.
- Give it a height, or room to grow: the pages fill what is left below the names.

## Accessibility

A list of tabs, each with its name, its count and whether it is chosen. Pages beside the open one are hidden from screen readers.
