# Usage meter

What is used of what there is, in blocks that can be counted, and how far it will go at this pace.

**Use it for** something that runs out: mobile data, storage, credits, a monthly budget, days off.
**Not for** a goal that one wants to reach ([`progress-ring`](../progress-ring)), or a file on its way ([`progress`](../progress)).

```tsx
<UsageMeter label="Mobile data" used={5.2} total={10} expected={12} spoken="5.2 of 10 gigabytes used" width={342} />
```

## What makes it feel right

- One block is one gigabyte (`unit`), so the rest can be counted instead of guessed.
- Three tones: used, will be used by the end, and spare. If the middle one reaches the right edge, it won't last, and nobody needs a warning colour for that.
- When there is more, the blocks squeeze together and the new ones slide in from the right. One sees that something was added, and how much (`blocks.ts`).
- It moves for 0.6 seconds without a bounce, like tiles pushed across a table.
- A block that is used in part ends in a straight edge, because it isn't finished.

## Changing it

- `expected` is your own sum: what is used, plus the days that are left times what goes in a day. Leave it out where the pace means nothing.
- Choose `unit` so that there are 8 to 30 blocks. 256 GB of storage want blocks of 16.
- `height` can be 24 in a settings row and 120 where it is the point of the screen.

## Accessibility

It is a progress bar to a screen reader. `spoken` says it in words, with the unit.
