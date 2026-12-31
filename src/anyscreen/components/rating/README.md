# Rating

One star made of its five points. Three out of five is a star with two points missing.

**Use it for** what somebody thought of an evening, a meal or a book, large enough to go round with a finger, and small at the end of a line for the ones from before. **Not for** a number that has to be exact (`Slider`).

```tsx
<Rating value={value} onChange={setValue} label="Tosca" words={WORDS} size={340} />

<Rating value={4} label="Rusalka" size={28} />
```

Without `onChange` it only shows a rating. `step={0.5}` allows half points, and a half one is half as long.

## What makes it feel right

- **Two ways to hold it.** Going round, the point under the finger is the last one that is given. Sideways it takes a sixth of the width for each. Which of the two it is, is decided after 8 points, by whether the finger moves along the circle or across it.
- **Over the top it goes on.** After the fifth point the circle begins again, but the rating stays at five, and doesn't drop to one.
- **They come out one after the other.** A tap on the fourth brings the missing ones 48 ms apart, each a tenth too far and back. Turning back they go in from the last, without a bounce. Every one ticks.
- **A full star turns.** By one point, once. As all five are alike it then stands as before.
- **A hair of space.** 1.1 % of the width between two points, and never less than 0.9 points, so that they stay apart at 16 as well.

## Changing it

- `NOTCH` in `star.ts` is how full the star is: 0.38 is the one drawn with five straight lines, and 0.47 is this one.
- `kitePath` rounds the corners, the tip most.
- It is gold unless `color` says otherwise. The points that are missing are grey.
- Give the star room to turn: its tips reach as far as `size`, also below.

## Accessibility

It is adjustable: a swipe up or down changes it by one `step`, and the word for it from `words` is read out. Small ones read as one image, "Rusalka, Would go again". With reduced motion the points are there or not, and nothing turns.
