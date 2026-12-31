# Calendar

A month to pick a day from. The disc slides from day to day, and a sideways throw brings the next month.

**Use it for** choosing one day, or seeing at a glance which days have something on.
**Not for** a date of birth, which is quicker on wheels, or a stay from one day to another. Use the range calendar.

```tsx
<Calendar
  value={day}
  onChange={setDay}
  marks={{ '2027-01-15': 3, '2027-01-23': 2 }}
  min="2027-01-01"
/>
```

## What makes it feel right

- The month is under the finger while you push it, and a short throw is enough for the next.
- The name of the month moves with it and fades halfway.
- It always has room for six weeks, so nothing below it jumps.
- Under a mouse a pale disc shows which day a click will take.
- Today is underlined. It never looks like the day that is chosen.

## Changing it

- `marks` puts one to three points under a day.
- `firstDay` is 1 for Monday, 0 for Sunday. `locale` writes the names.
- `min` and `max` also end the months.
- Days are plain text, "2027-01-15", without a time zone that could shift them.

## Accessibility

Every day is a button that reads out its weekday and date. The two arrows do what the throw does, and the new month is read out.
