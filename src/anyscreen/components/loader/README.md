# Loaders

Six ways to wait, each one shape with one movement: dots, ring, line, wave, walking dots and a folding square.

**Use it for** a wait of one to ten seconds whose length nobody knows.
**Not for** a wait you can measure. Take the progress bar. Under one second, show nothing.

```tsx
<Loader kind="wave" size={32} label="Looking for trains" />
```

## What makes it feel right

- One round takes between 1.1 and 1.9 seconds. A hurried loader makes the wait feel longer.
- Each movement has weight: the dots are thrown and fall, the square turns over its edge and lands.
- All of them can be seen from any moment on. None has an empty frame.

## Changing it

- `kind` is `dots`, `ring`, `line`, `wave`, `walk` or `fold`.
- `line` is as wide as what it is in. Put it under a header.
- `color` is the colour of writing unless you say.

## Accessibility

Reads out `label` once. Say what is being waited for, not "Loading". With reduced motion it runs at a third of its speed, because a picture that stands still looks stuck.
