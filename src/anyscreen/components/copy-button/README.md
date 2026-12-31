# Copy button

Copies a value, and shows it: a print of the number lifts off the page as it goes.

**Use it for** an account number, a code, a link, an address.
**Not for** sharing with other people. Open the share sheet of the phone.

```tsx
<CopyButton
  value="RF18 5390 0754"
  label="Copy the reference"
  onCopy={Clipboard.setStringAsync}
>
  <Text style={type.heading}>RF18 5390 0754</Text>
</CopyButton>
```

## What makes it feel right

- The whole row can be pressed, not only the small icon.
- Under a mouse the row lies on a shade of its own, so it is clear how much of it can be clicked.
- What was copied lifts off and fades, so you see which value it was.
- The two sheets of the icon become a tick, and come back after a moment.
- If copying fails there is no tick.

## Changing it

- It has no clipboard of its own. Hand it the one from `expo-clipboard`, or any function.
- Without children it is the icon alone.
- `value` can be longer or plainer than what is seen, for example without spaces.

## Accessibility

A button that reads out `label`, and then "Copied", or your own `copied`.
