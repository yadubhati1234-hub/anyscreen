# Time slots

The free times of a day. Tap one, or hold and slide over several in a row.

**Use it for** a table, a haircut, a kiln for three hours.
**Not for** any minute of the day. Take the wheel picker.

```tsx
<TimeSlots
  label="Tuesday morning"
  slots={[{ time: '9:00' }, { time: '9:30', taken: true }, { time: '10:00' }]}
  value={range}
  onChange={setRange}
  most={6}
/>
```

## What makes it feel right

- Several in a row are one body, not several buttons. It goes round the end of a row.
- A slide stops in front of a time that is taken, so nobody can book across someone else.
- What is taken stays to be seen, struck through. An empty day would look like a mistake.

## Changing it

- `most` is how many one person may take. At 1 there is only tapping.
- `columns` is 4 unless you say.
- `value` counts from 0: `{ from: 2, to: 4 }` is three slots.

## Accessibility

Each time is a button that says whether it is taken or chosen. To take several without sliding, offer a length next to it.
