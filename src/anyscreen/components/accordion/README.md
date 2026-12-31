# Accordion

Questions with the answers folded away. The answer lies underneath, and the next question slides down off it.

**Use it for** questions and answers, terms, details most people don't need: things that are looked up one at a time.
**Not for** what everybody has to read, for steps in an order, or for settings.

```tsx
const page = useAnimatedRef<Animated.ScrollView>();
<Animated.ScrollView ref={page}>
  <Accordion single initial={0} scroll={page}>
    <Accordion.Item title="Can I bring my bike?" aside="€12">Yes, if you book a hook for it.</Accordion.Item>
  </Accordion>
</Animated.ScrollView>
```

## What makes it feel right

- The question that was tapped stays under the finger. When an answer above it closes, the page is scrolled by the same number
  of pixels on the same frame. Both are rounded to whole pixels first, or the question would tremble.
- That needs `scroll`, and a page that has been scrolled at least as far as the closing answer is tall. At the very top there
  is nothing to scroll back, and the question goes up with the rest.
- The answer doesn't move, fade or grow. It is uncovered line by line by the edge of the question below, which throws a
  shadow of 16 points on it while it moves and none at rest.
- Opening and closing are the same spring (0.44 seconds, no bounce), so one makes room as fast as the other takes it.
- The plus becomes a minus because its upright stroke lies down, and the disc it is on fills with the theme's colour. A finger
  on the question already tips the stroke by 14 degrees, and a mouse makes the disc grow a little.

## Changing it

- `children` of an item can be anything, not only text. If it changes its height while it is open, the space follows.
- `aside` is for what is worth knowing without opening: a price, a number.
- Leave out `single` where people compare answers.
- The sides are up to you: the hairlines are as wide as what it is in.
- The shape of the movement is `SLIDE` in `Item.tsx`.

## Accessibility

Every question is a button that says whether it is expanded. A closed answer isn't in the tree at all, so neither a screen
reader nor a keyboard can end up in it. With reduced motion answers are there at once.
