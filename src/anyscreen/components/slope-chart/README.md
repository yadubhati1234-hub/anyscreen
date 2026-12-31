# Slope chart

Two moments, and a line for each person, shop or product between them. The strong line swings to whoever is nearest to the finger.

**Use it for** before and after, for two to ten of a kind: times in a running group, prices last year and now, a survey asked twice.
**Not for** more than two moments ([`line-chart`](../line-chart)), or for one thing alone.

```tsx
<SlopeChart label="Five kilometres, in March and in September" slopes={[{ id: 'eva', name: 'Eva', from: 2180, to: 1910 }]} value={id} onChange={setId}
  ends={['March', 'September']} format={clock} change={(d) => `${clock(Math.abs(d))} faster`} width={390} height={540} />
```

## What makes it feel right

- There is one strong line in the theme's own colour, and it moves. Its far end comes a little after the near one, so it swings over like a lever.
- What has changed is written along the line and leans with it, so nobody has to subtract.
- Slide over the lines or over the names, or just point with a mouse. On the names it goes by the names, and between them by the lines.
- When it appears, all lines are level first and then swing to where they are now.
- Names and values that would touch move apart, and the ends of the lines stay where they belong.

## Changing it

- `left` is the room for the names with the first values. With names of up to five letters 114 is enough, and the lines get longer.
- `change` writes the difference. Leave it out, and nothing stands along the line.
- The larger value is on top. For times, where less is better, that means a line that falls is good news.

## Accessibility

Each one is a button that says its name, both values and the change, and whether it is chosen.
