# Wheel picker

A heavy drum with numbers printed on it. One ring per column, spun with a finger.

**Use it for** a time, a date, a duration: one to three values from short lists that people know by heart.
**Not for** a long list people have to read (use a list), or a number with hundreds of steps (use the ruler picker).

```tsx
<WheelPicker
  columns={[
    { label: 'Hour', values: hours, loop: true },
    { label: 'Minute', values: minutes, loop: true },
  ]}
  value={[6, 40]}
  onChange={setTime}
  separator=":"
/>
```

## What makes it feel right

- The light never moves. Every number is plain `theme.ink`, and one still gradient lies over all of them: clear in front, clear
  under the strip light, dark elsewhere. So a number lights up exactly where it passes under the reflection, line by line.
- On a light page the drum is white and the numbers fade into the paper, because shadow on white looks dirty. On a dark page they go into the dark.
- The finger drives the angle of the surface under it, not the distance it moved, so a number stays under the finger all
  the way round. Beyond 60 degrees the finger pulls the drum like a cord, one point for one point.
- A throw leaves the finger at exactly the finger's speed, slows as `left ** 2.6`, runs for up to 1.5 seconds and always
  lands on a number. Touching the drum stops it dead.
- The numbers are spaced so that the strip light falls between two of them at rest, whatever the size.
- The drum is seen from 900 points away, like a long lens. Closer looks rounder, and soon like a toy.
- One tick per number, and a firmer one each time a ring passes its first entry.

## Changing it

- Give it the full width of the screen. It is a drum that runs off both sides, not a box.
- `height` sizes everything. Use `size` for words, for example `size={34}` with "Wed 13".
- The first column is set to the right and the last to the left, so the values meet in the middle and read as one line.
- To change the light, change `LIGHT` and `shadeOf` together: a clear band in the shade has to lie where the strip is.
- `drum.ts` is the geometry, without React. Port that file first.

## Accessibility

Every column is adjustable under its own label: VoiceOver and TalkBack move it one entry at a time. Tapping a number
brings it to the front. With reduced motion on, a throw stops where the finger leaves it.
