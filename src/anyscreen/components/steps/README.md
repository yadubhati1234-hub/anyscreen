# Steps

Where someone is in something that takes several steps. One line runs through all of them and fills as they go.

**Use it for** booking, checking out, signing up: three to six steps with names.
**Not for** progress without steps, such as an upload. Take the progress bar.

```tsx
<Steps
  steps={['Boat', 'Dates', 'Berth', 'Pay']}
  at={step}
  onStep={setStep}
/>
```

## What makes it feel right

- One spring runs the line. The ring of the next step closes when the line gets there, not before.
- A number turns into a tick in place, so nothing moves sideways.
- Three steps at once, and the line runs through them all without stopping.

## Changing it

- `at` goes from 0 to the number of steps. The last value means that everything is done.
- `onStep` lets people go back to a step that is done. Leave it out if they can’t.
- `bare` leaves out the names, for a narrow bar.

## Accessibility

Read out as one thing: "Step 2 of 4, Dates". Change the sentence with `say`. Steps to go back to are buttons.
