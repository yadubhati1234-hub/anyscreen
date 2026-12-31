# Donut chart

The parts of a whole, as a ring that is turned by hand. The slice that comes to the top is lit and reaches out, and the middle tells
what it stands for.

**Use it for** three to eight parts that make up a whole: a bill, a budget, a day.
**Not for** comparing parts of nearly the same size, or changes over time. Use bars.

```tsx
<DonutChart label="Electricity in November" slices={parts} selected={id} onSelect={setId} size={456}>
  <Text>118 kWh</Text>
</DonutChart>
```

## What makes it feel right

- It turns by exactly as much as the finger goes round, and it is heavy: a throw takes 0.9 seconds to come to rest.
- It never stops on a border. The top is always at least 7 degrees inside a slice, or in the middle of a narrow one.
- Light goes over from one slice to the next within 3 degrees of the border, so it looks handed on, not switched.
- The gaps are equally wide from the inner to the outer edge, and corners get sharper before a narrow slice loses its shape.
- Names go round with their slices and stay upright. Those on the sides keep to the visible part of a ring wider than the screen.
- A mouse lifts the piece under it a little out of the ring, and a click turns that one to the top.

## Changing it

- `size` may be more than the width of the screen. Centre it, and it runs off both sides.
- `GAP`, `CORNER` and `LIFT` in `DonutChart.tsx` set its shape. `COAST` is the time a throw takes.
- The first slice has the theme's own colour and the others calm neighbours of it (`useKinds`), so begin with the largest.
- Eight letters fit on a slice. Names of slices too narrow for a word are left out.

## Accessibility

One adjustable control. Swiping up or down goes from slice to slice and reads its name and value, with `format`.
It takes every drag that starts on it, so leave room beside it in a page that scrolls.
