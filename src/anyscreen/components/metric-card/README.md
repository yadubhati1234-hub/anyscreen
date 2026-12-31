# Metric card

One number, how it has changed, and the way it got there.

**Use it for** the first screen of a shop, a studio or a bank.
**Not for** comparing many numbers. Take the data table.

```tsx
<MetricCard
  strong
  label="Cups"
  value={412}
  before={368}
  than="than yesterday"
  values={[31, 48, 36, 19]}
  names={['8:00', '10:00', '12:00', '14:00']}
/>
```

## What makes it feel right

- Slide over the bars, and the large number is the one under your finger.
- Where the number is one of the bars, such as the longest wait, that bar is strong and the others are pale.
- The change is written out: "12% more than yesterday". Nobody has to know what an arrow means here.
- The arrow tips over when the direction changes. Good news is green and bad news red; `better="less"` is for waits and costs, where less is better.
- A number is as large as its longest value allows, so it never jumps.

## Changing it

- `strong` fills the card with the theme’s colour. Use it for one card on a screen.
- `kind` is `bars` or `line`.
- `format` writes the number: `(v) => "£" + v`.
- The card takes the height it is given, and the drawing fills what is left.

## Accessibility

Read out as one sentence: "Cups: 412. 12% more than yesterday". The drawing can be read value by value.
