# Versus chart

This month on top of last month, with a bar between the two lines at the finger: the difference, on any day.

**Use it for** spending, steps, sales or kilometres that add up over a week, a month or a year, against the time before.
**Not for** more than two times. Then only the newest would be readable.

```tsx
<VersusChart label="Spent" now={runningSum(december)} before={runningSum(november)} value={day} onChange={setDay} spoken={say} max={1600} width={390} height={440} />
```

## What makes it feel right

- The question is "more or less than last time?", so the number to show is the difference. The bar between the lines is that number.
- The area between the lines is filled lightly where it is less than last time, and stronger where it is more, and changes exactly where they cross.
- Last month goes on after today, so one sees what is still to come.
- When the finger leaves, the bar runs back to today.

## Changing it

- `runningSum` turns single days into what had come together. Without it the two lines cross too often to be read.
- `returns={false}` keeps the day that was chosen.
- `max` is the top of the scale. Take the larger of last month's end and your own guess for this one.

## Accessibility

One adjustable control. Swiping up or down goes day by day and reads `spoken(day)`.
