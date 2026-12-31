# Calendar strip

A week in one line. The chosen day is a solid block, and it slides to the one you touch.

**Use it for** choosing a day where the next weeks matter most: opening hours, lanes, shifts, appointments.
**Not for** a date far away, such as a birthday, or for a stay with a first and a last day. [`range-calendar`](https://anyscreen.dev/components/range-calendar) in Pro does that.

```tsx
<CalendarStrip
  value={day}
  onChange={setDay}
  marks={{ '2026-12-30': 0.86, '2026-12-31': 0.43 }}
  min="2026-11-02"
  max="2027-03-14"
/>
```

Days are written as `YYYY-MM-DD` and have no time zone. Give the strip the full width of the page.

## What makes it feel right

- Swipe for another week, one at a time. The block keeps its weekday, and the numbers slide through under it.
- Take hold of the block itself and it follows the finger, with a tick for each day.
- Numbers change tone exactly at the edge of the block, because the week is there twice: once on the page and once inside the block.
- The name of a month stands over its first day, and pushes the old one out as you swipe on.
- Under a mouse the day that a click would take is lit.
- Today is heavier, not coloured.

## Changing it

- `marks` says how full a day is, from 0 to 1. It is the bar at the foot, in the colour of the block.
- `joined` leaves the foot of the block open, so that it runs into an area of the same colour below. The demo has the hours of the day there.
- With `stays` a swipe only looks: the chosen day stays chosen, and the block leaves the page with its week.
- `locale` brings the names and the figures. `firstDay` is what a week begins with, 1 for Monday.
- Days outside `min` and `max` are faint and can't be chosen. A swipe goes no further than their weeks.

## Accessibility

Adjustable: a screen reader says the day with its date and how full it is, and steps by a day. Turn on reduced motion and the block is at
its new day at once.
