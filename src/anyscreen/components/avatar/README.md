# Avatar

A person as a photo or two letters, and `AvatarGroup`, a few of them as one object that fans out under the finger.

**Use it for** people: who wrote this, who is coming, who has it open. The group for up to about ten of them.
**Not for** logos or pictures of things, and not for a list where every name has to be read. That is a list.

```tsx
<Avatar name="Ama Mensah" source={{ uri }} status="here" />

<AvatarGroup people={guests} max={5} onPress={(person) => open(person)} />
```

## What makes it feel right

- Discs are really cut out, not outlined in the page's colour, so they stand on any background. Every disc
  works out its hole from where the next one is in that frame, so the gap stays the same while they part.
- Held for 0.13 seconds, the group opens. Before that, a finger that moves off scrolls the page as usual.
- The lift goes over from one person to the next like a wave: 62% of the size up, 22% larger. The name slides along.
- People who had no room come out from under the "+4", which shrinks away as they get theirs.
- Slide away from the row and nobody is lifted. Letting go there picks nobody.
- Letters stand in the middle of the part you can see, and move to the middle of the disc as it is uncovered.
- A photo comes in over the letters in 0.22 seconds, once it is there. The tint under it is always the same for a name.

## Changing it

- `max` counts the "+4" as a disc. There is never a "+1": its place goes to the person.
- It takes its place as its parent aligns it, by `alignItems` or by `alignSelf` in `style`, and is never wider than its discs.
- A tap opens the group as well, and it stays open until somebody or nobody is picked.
- `spread={false}` makes it a picture, for a row that is pressed as a whole.
- Two people with the same name need an `id`.
- Very large groups keep a "+20" in the fan, because nobody can hit a person who is less than 30 points wide.
- `ring` and the dot take the app's accent. The tints are in `Disc.tsx`: every one reads 4.5 to 1 with the letters on it.
- It is drawn over the app while it is open, so `AnyscreenRoot` has to be above it.

## Accessibility

An avatar is read as its name and status; pass `statusLabel` in other languages. A group reads "Ama, Jonas and 4 more" (see
`say`), and everyone in it is an action. `away` is a hollow dot, so it doesn't depend on colour. With reduced motion the
group opens at once.
