# Checklist

A list you can work with: tick, add, change, move, delete, hide what is done, and clear it all at the end, with Undo.

**Use it for** packing, shopping, things to do.
**Not for** settings that are on or off. Take the switch.

```tsx
<Checklist
  title="Before the cabin"
  tasks={tasks}
  onChange={setTasks}
/>
```

It is as wide as its parent and as high as what is in it.

## What it does

- Press the box to tick, and the words to change them.
- The bar on top fills up and turns green with the last one.
- What was cleared or deleted comes back with Undo, in its old place.

## Changing it

- `tasks` is yours, and `onChange` gets the whole new list.

Cards, buttons and keys come from `foundation/kit`, so a change there reaches all the large components.

## Accessibility

Every task is a checkbox with its text as its name. Moving has buttons, so nothing needs dragging.
