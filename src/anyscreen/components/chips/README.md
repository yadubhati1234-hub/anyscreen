# Chips

Words in a row to choose from. Colour runs over a chip from the finger, and the word in it turns white as it passes.

**Use it for** filters, interests, ingredients, toppings: short words, several at a time.
**Not for** two to four choices of which one is always on (`SegmentedControl`), choices that need a sentence (`RadioList`,
`Checkbox`), or something that is done when tapped (`Button`).

```tsx
<Chips multiple label="Use up" options={['Eggs', 'Tomatoes', 'Feta']} selected={use} onChange={setUse} />

<Chips
  multiple
  wrap
  label="Use up"
  options={foods.map((food) => ({ value: food.id, label: food.name, count: food.dinners, disabled: !food.dinners }))}
  selected={use}
  onChange={setUse}
/>
```

## What makes it feel right

- The colour starts under the finger, as a drop that is there before you let go, and runs out to the furthest corner in under
  half a second. Unchosen, it runs back to where the finger is.
- The word changes colour exactly at the edge of the colour, also halfway through a letter.
- The chip gives 5% under the finger and comes back a touch past its size. Under a mouse it gets a shade darker first.
- Unchosen it is paper with a hairline, so a row of twelve stays calm and the chosen ones are the only colour in it.
- A count rolls to its new number, in the word and in the colour over it alike. Digits are all equally wide, so a chip only
  changes its width with a digit more or less. The rest then move over on one spring, all together, into another row if they
  have to.

## Changing it

- Without `wrap` they stay on one row that scrolls. Give `bleed` the margin of your page, and the row runs to the edge of the
  screen.
- Without `multiple` there is one choice at most, and a tap on the chosen one clears it.
  The colour in the old one runs out towards the new one.
- Disable a chip that would leave nothing, instead of taking it away: then the others stay where they are.
- `icon` takes one of our names or a function that draws yours in the size and colour it is given.
- The rows are in `flow.ts`, height and gap at the bottom of `Chips.tsx`.

## Accessibility

Each chip is a `checkbox`, or a `radio` without `multiple`, in a group with your `label`, and reads out its count. Chips are 40
points tall and can be touched 2 points above and below. With reduced motion the colour changes at once.
