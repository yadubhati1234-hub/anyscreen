# Profile

A profile page: somebody's photo on a wide cover picture, their numbers and latest pictures, and the settings people look for there.

**Use it for** the "You" tab or the user profile of an app: photo, name, bio, statistics, edit profile, notifications, dark mode, sign out.
**Not for** an app with many settings. Keep the first few here and give the rest a page (`Settings`).

```tsx
<Profile
  self={me}
  email={account.email}
  photo={{ uri: me.photo }}
  cover={{ uri: me.cover }}
  facts={[{ value: '38', label: 'Walks' }]}
  pictures={latest}
  picturesTitle="Lately"
  preferences={preferences}
  onPreferences={(change) => save({ ...preferences, ...change })}
  onSave={(next) => api.saveMe(next)}
  onPickPhoto={pickPhoto}
  onRemovePhoto={removePhoto}
  onSignOut={signOut}
  below={useTabBarSpace()}
/>
```

`below` is for a page under a `TabBar`. Give `preferences.appearance` to the `ThemeScope` round your app as its `scheme`.

## What it is made of

`Avatar`, `Button`, `TextField`, `SettingsList`, `Switch`, `ActionSheet`, `Dialog`. `Profile.tsx` puts it together, `Cover.tsx` has the photo and
the bar, `Portrait.tsx` the photo of the person, `Edit.tsx` the fields, `Settings.tsx` the settings.

## What makes it feel right

- The cover goes up at half the speed of the page, and grows when the page is pulled down, so it never shows an edge.
- The name comes into the bar just as it has gone under it.
- The words turn into fields where they stood. Nothing opens over the page.
- Saving waits on its own button. If it fails the fields stay, with everything in them.
- The question before signing out grows out of its row, and staying is the answer that stands out.

## Changing it

- `onPickPhoto` is yours, for example with `expo-image-picker`. Set `photo` afterwards.
- Leave out `onBack` where the page is a tab. With `onOpenPicture` the pictures can be pressed.
- A new setting is a `SettingsList.Row` in `Settings.tsx` and a field in `Preferences`.
- `COVER` in `Cover.tsx` is the height of the photo. Choose one whose upper third is calm: the phone's clock stands on it.

## Accessibility

The name is a heading. The photo is a button that says what it does. The numbers are read with what they count. Android's back leaves the fields.
