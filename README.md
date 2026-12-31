# Anyscreen: React Native UI components for Expo

90 free React Native components and 5 whole screens, as TypeScript source that you copy into your app. Every one runs in your browser at [anyscreen.dev](https://anyscreen.dev/components), in seven themes, light and dark.

| [<img src="pictures/line-chart.webp" width="195" alt="Line chart for React Native">](https://anyscreen.dev/components/line-chart) | [<img src="pictures/calendar.webp" width="195" alt="Calendar for React Native">](https://anyscreen.dev/components/calendar) | [<img src="pictures/donut-chart.webp" width="195" alt="Donut chart for React Native">](https://anyscreen.dev/components/donut-chart) | [<img src="pictures/action-sheet.webp" width="195" alt="Action sheet for React Native">](https://anyscreen.dev/components/action-sheet) |
| --- | --- | --- | --- |
| [<img src="pictures/product-card.webp" width="195" alt="Product card for React Native">](https://anyscreen.dev/components/product-card) | [<img src="pictures/settings-list.webp" width="195" alt="Settings list for React Native">](https://anyscreen.dev/components/settings-list) | [<img src="pictures/profile.webp" width="195" alt="Profile for React Native">](https://anyscreen.dev/screens/profile) | [<img src="pictures/sign-in.webp" width="195" alt="Sign in for React Native">](https://anyscreen.dev/screens/sign-in) |

The pictures come from the demos on the site. Click one to try it.

## Add one to your app

You need Expo SDK 58 or newer.

1. Install what the components build on:

   ```sh
   npx expo install expo-haptics react-native-gesture-handler react-native-reanimated react-native-safe-area-context react-native-svg react-native-worklets
   ```

2. Copy `src/anyscreen/foundation` and the folder of the component into your app, at the same place. A few components use another one from this repository, which TypeScript names if it is missing. The download on each component's page has everything it needs in one file.

3. Wrap your app once, and use it:

   ```tsx
   import { useState } from 'react';
   import { Stepper } from './src/anyscreen/components/stepper';
   import { AnyscreenRoot } from './src/anyscreen/foundation';

   export default function App() {
     const [people, setPeople] = useState(4);
     return (
       <AnyscreenRoot>
         <Stepper label="People" value={people} onChange={setPeople} min={1} max={24} />
       </AnyscreenRoot>
     );
   }
   ```

Each folder has a README that says what the component is for, when to take another one, how to change it and how it is read out by screen readers.

## Let your coding agent add them

The Anyscreen MCP server lets Claude Code, Codex, Cursor, Gemini CLI and others search the library, look at pictures and add the source. It is free for everything in this repository, without an account.

```sh
claude mcp add --scope user --transport http anyscreen https://anyscreen.dev/mcp
```

[Commands for the other agents](https://anyscreen.dev/docs/mcp)

## Try this repository

`App.tsx` is a small example made of six of the components.

```sh
npm install
npx expo start
```

## Themes

Seven themes come with the source: `black`, `midnight`, `cobalt`, `violet`, `forest`, `burgundy`, `ember`. `paletteFrom` makes one from your own colour, and light or dark follows the phone.

```tsx
import { midnight, paletteFrom, ThemeScope } from './src/anyscreen/foundation';

<ThemeScope palette={midnight}>…</ThemeScope>
<ThemeScope palette={paletteFrom('#7a5cff')}>…</ThemeScope>
```

## Components

### Sliders and dials

- [Slider](src/anyscreen/components/slider) · [demo](https://anyscreen.dev/components/slider)
- [Range slider](src/anyscreen/components/range-slider), price range slider · [demo](https://anyscreen.dev/components/range-slider)
- [Knob](src/anyscreen/components/knob) · [demo](https://anyscreen.dev/components/knob)
- [Compare slider](src/anyscreen/components/compare-slider), before and after slider · [demo](https://anyscreen.dev/components/compare-slider)
- [Step slider](src/anyscreen/components/step-slider), stepped slider · [demo](https://anyscreen.dev/components/step-slider)
- [Ruler picker](src/anyscreen/components/ruler-picker) · [demo](https://anyscreen.dev/components/ruler-picker)
- [Fader](src/anyscreen/components/fader), vertical slider · [demo](https://anyscreen.dev/components/fader)

### Charts

- [Line chart](src/anyscreen/components/line-chart) · [demo](https://anyscreen.dev/components/line-chart)
- [Pie chart](src/anyscreen/components/pie-chart) · [demo](https://anyscreen.dev/components/pie-chart)
- [Progress ring](src/anyscreen/components/progress-ring) · [demo](https://anyscreen.dev/components/progress-ring)
- [Bar list](src/anyscreen/components/bar-list), horizontal bar chart · [demo](https://anyscreen.dev/components/bar-list)
- [Usage meter](src/anyscreen/components/usage-meter) · [demo](https://anyscreen.dev/components/usage-meter)
- [Stream graph](src/anyscreen/components/stream-graph) · [demo](https://anyscreen.dev/components/stream-graph)
- [Slope chart](src/anyscreen/components/slope-chart) · [demo](https://anyscreen.dev/components/slope-chart)
- [Waffle chart](src/anyscreen/components/waffle-chart) · [demo](https://anyscreen.dev/components/waffle-chart)
- [Sparkline](src/anyscreen/components/sparkline) · [demo](https://anyscreen.dev/components/sparkline)
- [Donut chart](src/anyscreen/components/donut-chart) · [demo](https://anyscreen.dev/components/donut-chart)
- [Live line](src/anyscreen/components/live-line), real-time line chart · [demo](https://anyscreen.dev/components/live-line)
- [Range chart](src/anyscreen/components/range-chart), range bar chart · [demo](https://anyscreen.dev/components/range-chart)
- [Gauge](src/anyscreen/components/gauge), gauge chart · [demo](https://anyscreen.dev/components/gauge)
- [Spark list](src/anyscreen/components/spark-list), list with sparklines · [demo](https://anyscreen.dev/components/spark-list)
- [Versus chart](src/anyscreen/components/versus-chart), comparison chart · [demo](https://anyscreen.dev/components/versus-chart)

### Home and navigation

- [Tabs](src/anyscreen/components/tabs), swipeable tabs · [demo](https://anyscreen.dev/components/tabs)
- [Side menu](src/anyscreen/components/side-menu) · [demo](https://anyscreen.dev/components/side-menu)
- [Tab bar](src/anyscreen/components/tab-bar) · [demo](https://anyscreen.dev/components/tab-bar)
- [Header](src/anyscreen/components/header) · [demo](https://anyscreen.dev/components/header)
- [Steps](src/anyscreen/components/steps), step indicator · [demo](https://anyscreen.dev/components/steps)

### Buttons and switches

- [Button](src/anyscreen/components/button), button with a loading state · [demo](https://anyscreen.dev/components/button)
- [Button group](src/anyscreen/components/button-group) · [demo](https://anyscreen.dev/components/button-group)
- [Like button](src/anyscreen/components/like-button) · [demo](https://anyscreen.dev/components/like-button)
- [Action button](src/anyscreen/components/action-button), icon button · [demo](https://anyscreen.dev/components/action-button)
- [Copy button](src/anyscreen/components/copy-button), copy to clipboard button · [demo](https://anyscreen.dev/components/copy-button)
- [Swap button](src/anyscreen/components/swap-button), flip button · [demo](https://anyscreen.dev/components/swap-button)
- [Day and night switch](src/anyscreen/components/day-switch), dark mode switch · [demo](https://anyscreen.dev/components/day-switch)
- [Split button](src/anyscreen/components/split-button) · [demo](https://anyscreen.dev/components/split-button)
- [Hold button](src/anyscreen/components/hold-button), hold to confirm button · [demo](https://anyscreen.dev/components/hold-button)
- [Switch](src/anyscreen/components/switch) · [demo](https://anyscreen.dev/components/switch)
- [Segmented control](src/anyscreen/components/segmented-control) · [demo](https://anyscreen.dev/components/segmented-control)
- [Thumb menu](src/anyscreen/components/thumb-menu), floating action button · [demo](https://anyscreen.dev/components/thumb-menu)
- [Chips](src/anyscreen/components/chips) · [demo](https://anyscreen.dev/components/chips)
- [Checkbox](src/anyscreen/components/checkbox) · [demo](https://anyscreen.dev/components/checkbox)
- [Radio list](src/anyscreen/components/radio-list), radio buttons · [demo](https://anyscreen.dev/components/radio-list)

### Type and openings

- [Animated counter](src/anyscreen/components/counter), animated number counter · [demo](https://anyscreen.dev/components/counter)
- [Marquee](src/anyscreen/components/marquee) · [demo](https://anyscreen.dev/components/marquee)
- [Read more](src/anyscreen/components/read-more), expandable text · [demo](https://anyscreen.dev/components/read-more)
- [Word change](src/anyscreen/components/word-change), text animation · [demo](https://anyscreen.dev/components/word-change)

### Pickers and input

- [Live search](src/anyscreen/components/live-search), search with results · [demo](https://anyscreen.dev/components/live-search)
- [Code check](src/anyscreen/components/code-check), SMS code verification · [demo](https://anyscreen.dev/components/code-check)
- [Wheel picker](src/anyscreen/components/wheel-picker) · [demo](https://anyscreen.dev/components/wheel-picker)
- [Stepper](src/anyscreen/components/stepper), number stepper · [demo](https://anyscreen.dev/components/stepper)
- [Calendar strip](src/anyscreen/components/calendar-strip), week calendar · [demo](https://anyscreen.dev/components/calendar-strip)
- [Calendar](src/anyscreen/components/calendar), month calendar · [demo](https://anyscreen.dev/components/calendar)
- [Time slots](src/anyscreen/components/time-slots), time slot picker · [demo](https://anyscreen.dev/components/time-slots)
- [Phone field](src/anyscreen/components/phone-field), phone number input · [demo](https://anyscreen.dev/components/phone-field)
- [Password field](src/anyscreen/components/password-field), password input · [demo](https://anyscreen.dev/components/password-field)
- [Tag input](src/anyscreen/components/tag-input) · [demo](https://anyscreen.dev/components/tag-input)
- [Code input](src/anyscreen/components/code-input), OTP code input · [demo](https://anyscreen.dev/components/code-input)
- [Text field](src/anyscreen/components/text-field) · [demo](https://anyscreen.dev/components/text-field)
- [Rating](src/anyscreen/components/rating), star rating · [demo](https://anyscreen.dev/components/rating)
- [Poll](src/anyscreen/components/poll) · [demo](https://anyscreen.dev/components/poll)
- [Search bar](src/anyscreen/components/search-bar) · [demo](https://anyscreen.dev/components/search-bar)
- [Dropdown](src/anyscreen/components/dropdown) · [demo](https://anyscreen.dev/components/dropdown)

### Lists and tables

- [Carousel](src/anyscreen/components/carousel) · [demo](https://anyscreen.dev/components/carousel)
- [Metric card](src/anyscreen/components/metric-card), KPI card · [demo](https://anyscreen.dev/components/metric-card)
- [Swipe row](src/anyscreen/components/swipe-row), swipeable list row · [demo](https://anyscreen.dev/components/swipe-row)
- [Ticket stack](src/anyscreen/components/ticket-stack), swipeable card stack · [demo](https://anyscreen.dev/components/ticket-stack)
- [Pull drop](src/anyscreen/components/pull-drop), pull to refresh · [demo](https://anyscreen.dev/components/pull-drop)
- [Settings list](src/anyscreen/components/settings-list) · [demo](https://anyscreen.dev/components/settings-list)
- [Accordion](src/anyscreen/components/accordion) · [demo](https://anyscreen.dev/components/accordion)
- [Avatar](src/anyscreen/components/avatar) · [demo](https://anyscreen.dev/components/avatar)
- [Badge](src/anyscreen/components/badge) · [demo](https://anyscreen.dev/components/badge)
- [Empty state](src/anyscreen/components/empty-state) · [demo](https://anyscreen.dev/components/empty-state)
- [Placeholder](src/anyscreen/components/placeholder), loading placeholder · [demo](https://anyscreen.dev/components/placeholder)
- [Timeline](src/anyscreen/components/timeline) · [demo](https://anyscreen.dev/components/timeline)
- [Checklist](src/anyscreen/components/checklist), to-do list · [demo](https://anyscreen.dev/components/checklist)
- [Avatar group](src/anyscreen/components/avatar-group), avatar stack · [demo](https://anyscreen.dev/components/avatar-group)
- [Status tag](src/anyscreen/components/tag) · [demo](https://anyscreen.dev/components/tag)

### Checkout

- [Product card](src/anyscreen/components/product-card) · [demo](https://anyscreen.dev/components/product-card)
- [Slide to confirm](src/anyscreen/components/slide-to-confirm), slide to pay button · [demo](https://anyscreen.dev/components/slide-to-confirm)

### Sheets and messages

- [Safe delete](src/anyscreen/components/safe-delete), delete confirmation · [demo](https://anyscreen.dev/components/safe-delete)
- [Action sheet](src/anyscreen/components/action-sheet) · [demo](https://anyscreen.dev/components/action-sheet)
- [Tooltip](src/anyscreen/components/tooltip) · [demo](https://anyscreen.dev/components/tooltip)
- [Alert](src/anyscreen/components/alert) · [demo](https://anyscreen.dev/components/alert)
- [Bottom sheet](src/anyscreen/components/bottom-sheet) · [demo](https://anyscreen.dev/components/bottom-sheet)
- [Dialog](src/anyscreen/components/dialog) · [demo](https://anyscreen.dev/components/dialog)
- [Toast stack](src/anyscreen/components/toast-stack), toast messages · [demo](https://anyscreen.dev/components/toast-stack)
- [Progress](src/anyscreen/components/progress), progress indicator · [demo](https://anyscreen.dev/components/progress)
- [Announcement bar](src/anyscreen/components/announcement-bar), announcement banner · [demo](https://anyscreen.dev/components/announcement-bar)
- [Loader](src/anyscreen/components/loader), loading spinners · [demo](https://anyscreen.dev/components/loader)

### Chat

- [Chat bubbles](src/anyscreen/components/chat-bubbles) · [demo](https://anyscreen.dev/components/chat-bubbles)

## Whole screens

- [Sign in](src/anyscreen/screens/sign-in) · [demo](https://anyscreen.dev/screens/sign-in)  
  An email address, the code from the mail, and in. One screen on which the parts of the first question become the second.
- [Settings](src/anyscreen/screens/settings) · [demo](https://anyscreen.dev/screens/settings)  
  A person's settings, two pages deep, on which the page itself is the example: light turns to dark from under the finger.
- [Profile](src/anyscreen/screens/profile) · [demo](https://anyscreen.dev/screens/profile)  
  A profile page: somebody's photo on a wide cover picture, their numbers and latest pictures, and the settings people look for there.
- [Find](src/anyscreen/screens/find) · [demo](https://anyscreen.dev/screens/find)  
  Photographs as large as the page. Touch the search, and each one shrinks into its line of a list from where it hangs.
- [Home](src/anyscreen/screens/home) · [demo](https://anyscreen.dev/screens/home)  
  The first screen of an app about one day: the next thing to do, on a card of its own, with two more places and an add button under it. When it is done, the letters turn into the thing after it.

## Pro

[Anyscreen Pro](https://anyscreen.dev/pricing) has the other 123 components and 7 screens. They aren't in this repository.

## Licence

[MIT](LICENSE). Use the components in any app, paid or not, and keep the licence file with the code.

Found something wrong? Open an issue, or write to hello@anyscreen.dev.
