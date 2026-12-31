# Word change

Big type that turns from one word or line into another. The letters both have in common travel to their new places.

**Use it for** the one word on a screen that says how things stand: a delivery, a boarding call, a recording, a game.
**Not for** a number that counts (`Roll`), text people read at length, or a text that changes more than about once a second.

```tsx
<WordChange text={order.state} size={80} lines={2} stand="bottom" />
```

## What makes it feel right

- A letter that is used twice in the new word splits in two: for 80 milliseconds both go along as one, then the second
  turns off to its own place. A letter that is no longer needed twice melts into its twin.
- The longest run of letters that keep their order travels together, so they never cross. The rest take the nearest
  place. Nothing goes further than 70% of the width of the text.
- Letters without a partner sink through the baseline as if there were a slot in it, tails first, in about a third of a
  second. New ones rise out of it 110 milliseconds later, from left to right.
- Those with a long way to go step back while they do: up to 14% smaller and 62% fainter, so others pass in front.
- Every letter sets off up to 130 milliseconds after the first, in reading order. Nothing bounces.
- A new text in mid-flight pairs letters from where they are at that moment. One that was sinking can be called back.
- A letter stands where the text up to it ends, kerning included. 1.1 seconds after a change the letters are swapped for
  one plain `Text`, which looks the same, and can be selected.

## Changing it

- `lines` keeps room for the longest text, so nothing around it jumps. `stand` says at which end shorter ones stand.
- It wraps between words by itself, and at `\n`. A word wider than the room sticks out, so choose `size` for the longest one.
- `TRAVEL`, `SINK` and `RISE` at the end of the file are the pace. If you slow them down, raise `REST` as well.
- `fontFamily` sets it in your own typeface: `fontFamily="Fraunces_600SemiBold"`. Load it first, for example with `useFonts`, and
  draw nothing until it is there. The letters are measured once, and would keep the widths of the typeface before it.
- `pair` in `letters.ts` decides which letter goes where, `layOut` where the lines break.
- Arabic, Hebrew, Indic scripts and Thai move a whole line at a time, because their letters can't be set one by one.

## Accessibility

One text. VoiceOver and TalkBack read out a new one politely, unless `announce` is off: leave it on for one text on a
screen. Type grows with the phone's setting up to 1.4 times. With reduced motion the new text is simply there.
