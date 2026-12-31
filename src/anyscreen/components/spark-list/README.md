# Spark list

Rows with a small line each. Tap one and its line grows, in one movement, into a chart as wide as the screen that can be read with a finger.

**Use it for** many things measured the same way: rooms, sensors, shares, servers. The list answers "is all well?", the open row "since when?".
**Not for** one thing. Show its chart at once.

```tsx
<SparkList sparks={rooms} open={open} onOpen={setOpen} onRead={setSpot} reading={spot && degrees(spot)} width={390} />
```

## What makes it feel right

- It is the same line the whole way, so nobody has to find it again. Its stroke gets thicker, and is never stretched.
- The rows below make room at the same speed, and one row closes while the next opens.
- The value on the right becomes the value under the finger, and goes back to the latest when the finger leaves.
- A line that hardly moves looks like it: `least` is the smallest difference that fills the height.

## Changing it

- `row` and `tall` are the heights of a row and of its open line, `SMALL` in `SparkList.tsx` is the size of the small one.
- `marks` are the words below the open line. All rows share them, since they share a time.
- Put the list into your own scroll view. It lets a finger that moves up or down scroll.

## Accessibility

Each row is a button that reads its name and value, and whether it is open.
