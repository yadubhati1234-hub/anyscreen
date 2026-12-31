# Safe delete

Delete something that matters. It says what is lost, asks for the name to be typed, and still leaves ten seconds to take it back.

**Use it for** an album, a project, an account.
**Not for** one row of a list. Delete it at once and offer Undo.

```tsx
<SafeDelete
  name="Autumn walk" about="48 photos, shared with Lea"
  photos={photos}
  loses="All 48 photos go, for Lea too."
  onDelete={() => api.delete()}
  onRestore={() => api.restore()}
/>
```

It is as wide as its parent and as high as what is in it.

## What it does

- It says what goes, in words, before it asks.
- If the name isn't typed right, it shows the name again.
- If it couldn't be deleted, it says that everything is still there.

## Changing it

- `onDelete` rejects when it didn't work. Keep the thing on your server for as long as `onRestore` can bring it back.

Cards, buttons and keys come from `foundation/kit`, so a change there reaches all the large components.

## Accessibility

The question and what went wrong are read out.
