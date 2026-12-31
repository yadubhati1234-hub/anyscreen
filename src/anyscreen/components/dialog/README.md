# Dialog

A question on a card that comes out of the control that was pressed. Uses `Button`.

**Use it for** a decision that has to be made before anything else: giving something up, leaving with work unsaved.
**Not for** news (`ToastStack`), more than three answers (`BottomSheet`), or something that is easy to undo. Do that at once and
offer to undo it.

```tsx
<Dialog
  open={asking}
  onClose={() => setAsking(false)}
  origin={leaveButton}
  title="Give up place 14?"
  body="You have waited 2 hours and 10 minutes for it. A new number today would be 97."
  actions={[
    { label: 'Stay in line', kind: 'main' },
    { label: 'Give it up', kind: 'danger', onPress: leave },
  ]}
/>
```

## What makes it feel right

- The safe answer is the full one. The other is only written in red until a finger is on it: then red spreads from
  under the finger in a quarter of a second and the safe one steps back to 25%, so what's about to happen shows before it does.
- It starts at the exact size and place of `origin` and goes back into it, a third quicker than it came.
- It rests low, three parts of the free space above and one below: near the thumb, with what it's about in sight.
- Pulled down it follows the finger. From 90 points on, counting the throw, the card shrinks by 3% with a haptic:
  letting go now puts it away. Pulling back undoes that.
- `sticky`, it stretches instead. The upper edge follows by less than half as much as the lower, and it never goes past 64 points.
- The buttons' radius is 20, the gap 12, the card's radius 32.

## Changing it

- Say in the title what will happen, and answer in the same words. Never "Are you sure?" with "Yes" and "No".
- Two short answers share a row, others stack. `arrange.ts` decides, by the length of the words and the size of the type.
- Wrap the page in `DialogBackground` and it sinks by 3.5% while the dialog is up.
- An `onPress` that returns a promise keeps the dialog open until it's done, and for good if it gives `false`.
- `children` go between the text and the answers, for example a field. The card moves up for the keyboard.

## Accessibility

A screen reader goes to the title, stays inside, and returns to `origin` afterwards. Android's back, Escape and VoiceOver's
two-finger scrub put it away, unless it's `sticky`. If the text is too long for the screen, it scrolls and the answers stay.
