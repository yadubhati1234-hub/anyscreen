# Announcement bar

One line at the very top, for one piece of news, or a few that take turns.

**Use it for** free delivery until midnight, a new version, opening hours over the holidays.
**Not for** something that has gone wrong. Use an alert, on the page it is about.

```tsx
<AnnouncementBar
  edge
  items={[
    { text: 'Free delivery ends in', until: midnight, onPress: openShop },
    { text: 'Sunday we open, 10 to 16' },
  ]}
  onClose={() => setClosed(true)}
/>
```

## What makes it feel right

- The lines turn like the faces of a drum, upwards on their own, and with the finger to either side.
- A finger on it stops the turning.
- A countdown ticks in figures of one width, so nothing shakes.
- Closed, it goes up and the page comes with it.
- Under a mouse the arrow sets out.

## Changing it

- `every` is how long each stays. 0 leaves it to the finger.
- `edge` lets the colour run up behind the clock and the battery.
- With one item it simply stands there.

## Accessibility

Each line is a button if it leads somewhere. With reduced motion the lines change without turning.
