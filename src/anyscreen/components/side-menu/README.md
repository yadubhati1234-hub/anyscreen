# Side menu

The places of an app behind its left edge. Pull it out, and its rows arrive one after the other with your finger.

**Use it for** five to nine places, of which people use two or three every day.
**Not for** three or four places. A tab bar shows them all the time.

```tsx
<SideMenu
  open={open}
  onOpenChange={setOpen}
  items={[
    { key: 'today', label: 'Today', icon: 'sun' },
    { key: 'post', label: 'Post', icon: 'mail', note: '3 new' },
  ]}
  value={place}
  onSelect={setPlace}
>
  <Page />
</SideMenu>
```

## What makes it feel right

- The menu hangs on the finger, and so do its rows: pull slowly and you can stop between the second and the third.
- Let go, and the speed decides more than the place. A short flick is enough either way.
- Choosing a place closes the menu, and the new page is there before it has gone.
- Rows light up under a mouse and a finger, and never sink. `Press row` does that.

## Changing it

- `header` and `footer` are functions that get the colour of writing on the menu, so they fit every theme.
- The pull starts within 28 points of the left edge. Everything else on the page keeps its own swipes.
- `width` is the width of the menu. Leave some of the page in view: a tap on it closes the menu.

## Accessibility

Focus stays in the menu while it is open, and the back button closes it. The place someone is at is marked as chosen. Put a button on the page that opens it, because a swipe from the edge can’t be found by ear.
