# Button

A button that leans under the finger and carries a wait on its own rim, then says how it went.

**Use it for** anything that is pressed: the one thing a screen is for (`main`), what stands beside it (`quiet`), a way
out (`bare`), or an icon by itself (`round`).
**Not for** something that can't be taken back (`HoldButton`), a setting (`Switch`), or a row in a list.

```tsx
<Button
  wide
  label="Book this table"
  onPress={async () => {
    const answer = await api.book(table);
    return answer.ok; // a tick, or a shake of the head
  }}
/>
```

## What makes it feel right

- While it waits, a light goes round just inside the edge at one speed, and hurries home when the answer is there.
- The edge under the finger goes down by 8 points sideways and 3.5 upright, whatever the size, so a small button leans
  further than a wide one. The reflection slides the other way.
- A wait shows after 120 ms. An answer that comes sooner goes straight to the tick.
- The tick is one stroke of 0.46 seconds. The label waits outside meanwhile, and comes back from below.
- A new `label` or `icon` that arrives during the wait is put in while the tick is showing, so nobody sees it swap.
- Refused, it turns its head: three swings of up to 9 degrees around its middle.

## Changing it

- One `main` on a screen. Everything beside it is `quiet` or `bare`.
- `busy` and `done` are for when your app keeps track itself. `busy` alone never shows a tick.
- An error that `onPress` doesn't catch shakes the button and still reaches your error reporting. Always say in words, next to the
  button, why something was refused.
- It is as wide as its words. If the label changes to a longer one, use `wide` or give it a width, so that nothing jumps.
- It goes where its parent puts it: `alignItems: 'center'` centres it. It stretches only with `wide`, or with a width or `flex`
  in `style`.
- `icon` takes one of our names or a function that draws yours in the size and colour it is given.
- Sizes, radii and shadows are in `SIZES` and `SHADOW` at the bottom of `Button.tsx`.

## Accessibility

A button with its label, also when only the icon shows. It says that it is busy, and reads out `words.done` or
`words.refused` afterwards. Small ones can be touched 6 points outside their edge. With reduced motion the whole rim is
lit instead of a light going round, and a refusal shows a cross for a second, where the tick would be, instead of a shake.
