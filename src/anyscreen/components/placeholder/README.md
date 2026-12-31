# Placeholder

Holds the place of a text or a picture that is still loading, and lets it come up, line by line, when it's there.

**Use it for** a page or a part of one whose layout you know and whose content you don't have yet.
**Not for** a press that takes a moment (`Button` shows that), for a wait with an end you can measure (`Progress`), or for anything
that is there within about 0.2 seconds.

```tsx
<Placeholder ready={!!story} lines={2}>
  <Text style={styles.title}>{story?.title}</Text>
</Placeholder>
<Placeholder ready={!!story}>
  <Image source={story?.photo} style={{ width: 342, height: 228 }} />
</Placeholder>
```

## What makes it feel right

- There is one light for the whole screen. Every shape is a window on to it, so the title, the photo and the last line are lit
  by the same thing at the same moment, however many placeholders there are.
- The light is a quarter wider than the screen and leans by 14 degrees. It takes 1.9 seconds to cross and rests for 0.35.
- Bars are as tall as a capital and stand on the baseline, in the size and line height of the `Text` inside.
- When it's ready, each bar sinks to its baseline and its line of type comes up from behind it, in 0.42 seconds, 55 ms after
  the line above. A picture is uncovered from the top without moving.
- What is lower on the screen starts later, by up to 0.18 seconds, so the page fills from the top.
- Set `ready` back, and the content goes the same way in 0.26 seconds, last line first.

## Changing it

- Wrap one text or one picture at a time, not the whole page.
- Put the `Text` itself directly inside, or it can't be read for its size. Give `lines` the number it will really have, and
  nothing moves when it arrives. `numberOfLines` on the text makes sure of that.
- A child that isn't text needs a size of its own, or `image` with width divided by height.
- `last` is the length of the last line. A single line is 70% of the width unless you say otherwise.
- `radius` follows the child if that has one. A round child needs it set.
- The speed of the light is in `light.ts`, the steps of the lines in `lines.ts`.

## Accessibility

The first placeholder says `label` ("Loading") for the whole screen, once, and the others are silent. The content can't be
reached until it's ready. With reduced motion there is no light and no rising, only a fade.
