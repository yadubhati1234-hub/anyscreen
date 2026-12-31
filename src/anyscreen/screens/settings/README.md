# Settings

A person's settings, two pages deep, on which the page itself is the example: light turns to dark from under the finger.

**Use it for** the settings of an app with a handful of pages, an account and something that can be deleted.
**Not for** a form that is filled in once and sent.

```tsx
<ThemeScope scheme={v.appearance === 'automatic' ? undefined : v.appearance} accent={v.accent ?? undefined}>
  <Settings
    person={me}
    values={v}
    onChange={(change) => save({ ...v, ...change })}
    devices={devices}
    onDelete={async () => (await api.deleteMe()).problem}
    stake="214 notes"
    …
  />
</ThemeScope>
```

`ThemeScope` belongs round your whole app, so that the choice counts everywhere. Set your status bar from `appearance` too.

## What it is made of

`Header`, `SearchBar`, `SettingsList`, `Switch`, `Stepper`, `SegmentedControl`, `WordChange`, `Badge`, `Avatar`, `Button`, `Dialog`.
`Settings.tsx` puts it together, `List.tsx` is the first page, `pages/` has the others, `values.ts` the values and where each lives.

## What makes it feel right

- A disc that turns light into dark below it, in the same hue, grows from the touch (`Turnover.tsx`). That is very nearly the
  other theme, so the real one takes over in the frame in which the disc has covered the page.
- The person stands on a card at the top, and a press leads to the account.
- The page in front hangs on the finger from the left edge, and the one behind goes a quarter of the way. A throw decides.
- The search shows the same rows on the same list, each with the page it lives on. It knows what people call things: "log
  out", "night mode". What it leads to is lit for 1.3 seconds.
- Text size and straight edges are tried on a real page above the switches, which stay under the thumb.
- What can't be undone says what is lost, in numbers, and the safe answer is the one that stands out.

## Changing it

- A new setting goes into `Values` and `PLACES` in `values.ts`, then on a page. Without the second the search won't find it.
- With a navigation library, use its stack, and leave out `Stack.tsx`. `PageBar.tsx` still works as the bar.
- `colours` are yours. Offer whole themes, as `demo.tsx` does: it gives `ThemeScope` the `palette` that belongs to `accent`.
- What has to keep its own colours below the disc goes into `KeepsColour`, as the swatches do.
- A photo below the disc is a negative for under half a second.
- `mixBlendMode` needs Android 10 and the new architecture. On anything older the disc would be white, so call `then` at once there.

## Accessibility

The page behind is hidden from screen readers. Android's back and VoiceOver's scrub go back. With reduced motion the theme and
the pages change at once.
