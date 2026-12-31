# Alert

Something the reader has to know, right on the page. How bad it is shows in its colour and in the shape of its sign.

**Use it for** a warning above a form, a problem with an account, a hint that stays until it is dealt with.
**Not for** news that passes by. That is a toast. A question that has to be answered is a dialog.

```tsx
<Alert kind="problem" title="Water in the bilge" action={{ label: 'Call the yard', onPress: call }}>
  The pump has run 14 times since noon. Yesterday it ran twice.
</Alert>
<Alert kind="good" title="The gas is shut off" onClose={dismiss} />
```

## What makes it feel right

- Octagon, triangle, circle and tick, as on the road: the signs differ in shape, so nobody has to tell red from green.
- Only a problem colours its ground. The others are plain cards with a sign in red, amber, green or the theme's own colour, so four on one page stay calm.
- Closed, it folds up and takes the space around it along. What is below moves up in one go.

## Changing it

- `folded` hides the text until the title is pressed.
- The space around it belongs in `style`, as `marginTop` or `marginBottom`.
- `Sign` is the sign alone.
- `busy` in `action` stands in place of the button while something is being done, and can't be pressed.

## Accessibility

A problem is read out at once, the others when the reader gets to them. The sign is spoken too.
