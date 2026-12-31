# Toast stack

Short messages that pile up like cards. Pull the pile and it opens into a list.

**Use it for** things that happen beside what the person is doing, above all if several can come at once or be undone.
**Not for** errors that need an answer, or for confirming something the screen already shows.

```tsx
<ToastStack />                    // once, inside AnyscreenRoot

const toast = useToasts();
const id = toast.show({ text: 'Amara got leeks', action: { label: 'Undo', onPress: undo } });
toast.update(id, { text: 'Amara got leeks and eggs' });
toast.dismiss(id);
```

## What makes it feel right

- A new card reaches the pile after 70 ms, and the knock takes 38 ms from each card to the next. They go back too far
  once and return, like plates.
- In the pile each card shows 9 points and is 7% smaller. They all take the width of the front one.
- The far side of the pile goes exactly as far as the finger, so opening it is lifting it.
- A card leaves in the direction it is thrown. From the moment letting go would send it off its words turn grey, and in
  the pile the next one already steps forward. Pull it back and both are undone.
- An update keeps the card. It changes its width around the new words, and its time starts again.
- No time passes while a finger is on any of them or the list is open. A list left alone closes after 5 seconds.
- A mouse on the pile opens it and stops the clock. It closes a moment after the mouse has left.

## Changing it

- `position` is the edge they come from, `offset` the room to leave there, for a tab bar.
- `duration` is 4 seconds, or 6 with an action. `Infinity` keeps a toast until you dismiss it.
- `PEEK`, `GAP` and `SMALLER` in `pile.ts` are the shape of the pile. More than three cards show only when it is open.
- To collect several things in one toast, keep the id: `update` returns `false` once that toast has gone.
- `useToasts` needs no provider. The functions never change and can be called from anywhere.
- `tone` says how it went before a word is read: `good`, `bad`, or `busy`, which stays until you change it. `picture` shows what
  it is about, and `progress` from 0 to 1 draws a bar along the bottom edge.
- `follow(run, { busy, done, failed })` shows one toast from the start of a promise to its end. When it fails, the same toast
  offers "Try again". `run` gets a function to report its progress.
- An action with `keep: true` leaves the toast where it is.

## Accessibility

New and changed toasts are announced. Each has a Dismiss action. With a screen reader on, a toast that has an action
stays until it is used or dismissed, and an open list stays open.
