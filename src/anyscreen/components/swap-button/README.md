# Swap button

A button with two faces. Pressed, it turns over to the other one and takes on its width.

**Use it for** follow and following, add and added, start and stop: one press that is done, and can be undone.
**Not for** a choice between things that stand side by side. Use the segmented control.

```tsx
<SwapButton
  value={following ? 1 : 0}
  onChange={(face) => setFollowing(face === 1)}
  faces={[
    { label: 'Follow', icon: 'plus' },
    { label: 'Following', icon: 'check', quiet: true },
  ]}
/>
```

## What makes it feel right

- The words roll up and the next ones come from below, while the lines of the icon move over into the next icon.
- The width follows on the same spring, so the words never stand in a button of the wrong size.
- `quiet` lets the colour drain away once it is done: what is left to do stays loudest on the page.

## Changing it

- `anchor` is the side that stays put. In a row with the button at its end, that is `right`.
- `wide` fills the row it is in, and only the words change.
- It takes more than two faces, and goes round.

## Accessibility

A button that reads out the face it shows, or `spoken` if you give one: "Wake me for Brod & Søn".
