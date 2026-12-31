# Day and night switch

A window on the sky, in the colour of your theme. The sun crosses it and turns into the moon.

**Use it for** light and dark pages, in a header or in the settings.
**Not for** other things that are on or off. Use the switch.

```tsx
<DaySwitch night={night} onChange={setNight} />
```

## What makes it feel right

- The sun can be tapped across or taken by hand, and everything hangs on where it is: let it go halfway and look.
- The moon slides over the sun from the side they are going to, turning, as in an eclipse. Nothing fades into anything else.
- The clouds go down in two rows, the nearer one faster, and the stars come up one after the other behind them.
- It hangs three hundredths lower in the middle of its way, so it crosses in a shallow arc.
- Under a finger it already leans over to the other side by a twentieth of the way. A flick is enough to send it.

## Changing it

- `size` is the height, from 28 points up. It is drawn, not a picture.
- Wrap your app in `<ThemeScope scheme={night ? 'dark' : 'light'}>` and all components follow.
- The sky takes the hue of the theme. Sun and moon keep their colours. Clouds, stars and craters are lists in `sky.ts`.

## Accessibility

A switch that is on or off, called "Dark mode" unless you give it a `label`. With reduced motion it changes at once.
