# Settings list

Settings in groups, with one highlight for the whole list that goes from row to row with the finger.

**Use it for** settings, a profile, details of an order: rows with a name at one end and a value or a control at the other.
**Not for** choosing one of several (`RadioList`), rows that are swiped (`SwipeRow`), or hundreds of rows.

```tsx
<SettingsList>
  <SettingsList.Group title="At night" footer="Alarms always ring.">
    <SettingsList.Row label="Quiet" trailing={<Switch label="Quiet" value={quiet} onChange={setQuiet} />} />
    {quiet ? <SettingsList.Row label="From" value="22:30" onPress={openTimes} /> : null}
  </SettingsList.Group>
</SettingsList>
```

## What makes it feel right

- There is one highlight for the whole list. Hold a row for 0.18 seconds and slide: the front edge gets to the next row in
  0.2 seconds and the back edge in 0.34, so it stretches on the way. The row it is on when you let go is the one pressed.
- With a mouse the same highlight, a little fainter, follows from row to row.
- A finger that moves sooner scrolls the page.
- Hairlines give way within 6 points of the highlight, so its edge is never doubled.
- A tap that follows quickly on another row takes the fading highlight along instead of lighting a second one.
- Rows that come and go open and close their own space. What is in them doesn't move, it is covered. The other rows and
  everything below the list follow in 0.38 seconds, without a bounce.
- Every icon stands on a square of its own, so that names begin on one line whatever the icons are.

## Changing it

- `trailing` takes any control. Leave `onPress` out then, and give the control the same `label` as the row.
  Its shadow has 36 points of room below and to the sides, `ROOM` in `Folding.tsx`.
- `chevron={false}` for a row that does something here instead of opening a page.
- Give rows that come and go a `key` if their order can change.
- Put it in a scroll view as wide as the screen. The cards are 16 points from the sides.
- `HOLD` is in `Row.tsx`, the two springs are in `useHighlight.ts`, and which row is under the finger is in `spots.ts`.
- `tone="main"` is for something to do, `"bad"` for what can't be undone. `busy` shows a wheel while it is being done.
- `picked` makes a row one of several to choose from, with a tick on the chosen one. `lead` takes a picture in place of the icon.

## Accessibility

A row is one button: name, value, then the detail as a hint. In a row with a control, the control says the name and its
state, and the row doesn't repeat it. Titles are headings. Every row can be reached without sliding. With reduced motion,
rows appear and disappear at once.
