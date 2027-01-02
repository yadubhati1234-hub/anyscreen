<p align="center">
  <a href="https://anyscreen.dev"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.png"><img alt="Anyscreen: React Native components and screens for Expo" src=".github/assets/banner-light.png" width="100%"></picture></a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="https://github.com/yadubhati1234-hub/anyscreen/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/yadubhati1234-hub/anyscreen/ci.yml?branch=main&label=CI&style=flat-square"></a>
  <a href="https://www.npmjs.com/package/anyscreen"><img alt="npm" src="https://img.shields.io/npm/v/anyscreen?color=111111&label=npm&style=flat-square"></a>
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo%20SDK-58-111111?style=flat-square">
  <a href="#components"><img alt="90 components" src="https://img.shields.io/badge/components-90-111111?style=flat-square"></a>
  <a href="#screens"><img alt="5 screens" src="https://img.shields.io/badge/screens-5-111111?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://anyscreen.dev/docs"><b>Docs</b></a>
  &nbsp;·&nbsp;
  <a href="https://anyscreen.dev/components"><b>Components</b></a>
  &nbsp;·&nbsp;
  <a href="https://anyscreen.dev/screens"><b>Screens</b></a>
  &nbsp;·&nbsp;
  <a href="https://anyscreen.dev/docs/mcp"><b>MCP server</b></a>
  &nbsp;·&nbsp;
  <a href="https://anyscreen.dev/pricing"><b>Pro</b></a>
</p>

Anyscreen is a library of React Native UI components for Expo. You copy the TypeScript source into your app, and from then on it's your code.

- **90 components and 5 whole screens**, from buttons and form fields to charts, sheets and pickers
- **Made for touch.** Gestures and springs run on Reanimated and Gesture Handler, with haptics
- **7 themes, light and dark**, or one made from your own colour
- **Accessible.** Controls are labelled for VoiceOver and TalkBack, and movement calms down when the phone asks for reduced motion
- **No package to keep up with.** The source only changes when you change it

## Showcase

<table>
<tr>
<td width="33%" valign="top" align="center">
<a href="https://anyscreen.dev/components/donut-chart"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/showcase/donut-chart-dark.webp"><img alt="Donut chart for React Native, in use" src=".github/assets/showcase/donut-chart-light.webp" width="240"></picture></a>
<br><a href="https://anyscreen.dev/components/donut-chart"><b>Donut chart</b></a>
</td>
<td width="33%" valign="top" align="center">
<a href="https://anyscreen.dev/components/compare-slider"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/showcase/compare-slider-dark.webp"><img alt="Compare slider for React Native, in use" src=".github/assets/showcase/compare-slider-light.webp" width="240"></picture></a>
<br><a href="https://anyscreen.dev/components/compare-slider"><b>Compare slider</b></a>
</td>
<td width="33%" valign="top" align="center">
<a href="https://anyscreen.dev/components/line-chart"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/showcase/line-chart-dark.webp"><img alt="Line chart for React Native, in use" src=".github/assets/showcase/line-chart-light.webp" width="240"></picture></a>
<br><a href="https://anyscreen.dev/components/line-chart"><b>Line chart</b></a>
</td>
</tr>
<tr>
<td width="33%" valign="top" align="center">
<a href="https://anyscreen.dev/components/ticket-stack"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/showcase/ticket-stack-dark.webp"><img alt="Ticket stack for React Native, in use" src=".github/assets/showcase/ticket-stack-light.webp" width="240"></picture></a>
<br><a href="https://anyscreen.dev/components/ticket-stack"><b>Ticket stack</b></a>
</td>
<td width="33%" valign="top" align="center">
<a href="https://anyscreen.dev/components/pull-drop"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/showcase/pull-drop-dark.webp"><img alt="Pull drop for React Native, in use" src=".github/assets/showcase/pull-drop-light.webp" width="240"></picture></a>
<br><a href="https://anyscreen.dev/components/pull-drop"><b>Pull drop</b></a>
</td>
<td width="33%" valign="top" align="center">
<a href="https://anyscreen.dev/components/ruler-picker"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/showcase/ruler-picker-dark.webp"><img alt="Ruler picker for React Native, in use" src=".github/assets/showcase/ruler-picker-light.webp" width="240"></picture></a>
<br><a href="https://anyscreen.dev/components/ruler-picker"><b>Ruler picker</b></a>
</td>
</tr>
</table>

Every component runs in your browser at [anyscreen.dev](https://anyscreen.dev/components).

## Contents

- [Install](#install)
- [Usage](#usage)
- [Themes](#themes)
- [Components](#components)
- [Screens](#screens)
- [Coding agents](#coding-agents)
- [Run the example](#run-the-example)
- [Repository layout](#repository-layout)
- [Pro](#pro)
- [Contributing](#contributing)
- [License](#license)

## Install

You need Expo SDK 58 or newer. Run this in your app's folder:

```sh
npx anyscreen add stepper
```

It copies the source into `src/anyscreen` and installs the packages it needs. `npx anyscreen list` shows every component. The command is [on npm](https://www.npmjs.com/package/anyscreen).

### By hand

Install the packages that the components build on:

```sh
npx expo install expo-haptics react-native-gesture-handler react-native-reanimated react-native-safe-area-context react-native-svg react-native-worklets
```

Then add the source in one of two ways:

- **Download it.** Each component's page on [anyscreen.dev](https://anyscreen.dev/components) has a zip with every file it needs. Unpack it into the root of your app.
- **Copy it from here.** Take `src/anyscreen/foundation` and the folder of the component, and keep their paths.

> [!NOTE]
> Some components use another one from this repository. If you copy by hand, TypeScript names the folder that is missing.

## Usage

Wrap your app in `AnyscreenRoot` once. It sets up touch, and gives sheets, dialogs and toasts a place to be drawn.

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

Controls take a `value` and call `onChange` while they move. Many also call `onSettle` once they come to rest, which is the moment to save or send.

Each folder has a README with what the component is for, when to take another one, and how to change it.

## Themes

`black`, `midnight`, `cobalt`, `violet`, `forest`, `burgundy`, `ember`. Light or dark follows the phone.

```tsx
import { midnight, paletteFrom, ThemeScope } from './src/anyscreen/foundation';

<ThemeScope palette={midnight}>…</ThemeScope>
<ThemeScope palette={paletteFrom('#7a5cff')}>…</ThemeScope>
```

More in the [docs on colours](https://anyscreen.dev/docs/colours).

## Components

Click a name to try it.

[Sliders and dials](#sliders-and-dials) (7) · [Charts](#charts) (15) · [Home and navigation](#home-and-navigation) (5) · [Buttons and switches](#buttons-and-switches) (15) · [Type and openings](#type-and-openings) (4) · [Pickers and input](#pickers-and-input) (16) · [Lists and tables](#lists-and-tables) (15) · [Checkout](#checkout) (2) · [Sheets and messages](#sheets-and-messages) (10) · [Chat](#chat) (1)

### Sliders and dials

| Component | What it is | Code |
| --- | --- | --- |
| [Slider](https://anyscreen.dev/components/slider) | A bar with a round knob that is pushed from anywhere on it. | [Source](src/anyscreen/components/slider) |
| [Range slider](https://anyscreen.dev/components/range-slider)<br><sub>price range slider</sub> | Two round knobs on a line, under bars that show how much there is of everything. | [Source](src/anyscreen/components/range-slider) |
| [Knob](https://anyscreen.dev/components/knob) | A small flat knob for a group of them. | [Source](src/anyscreen/components/knob) |
| [Compare slider](https://anyscreen.dev/components/compare-slider)<br><sub>before and after slider</sub> | Two pictures of the same thing on top of each other, and a line you move between them. | [Source](src/anyscreen/components/compare-slider) |
| [Step slider](https://anyscreen.dev/components/step-slider)<br><sub>stepped slider</sub> | A few named stops on a track, and a solid block that slides from one to the next. | [Source](src/anyscreen/components/step-slider) |
| [Ruler picker](https://anyscreen.dev/components/ruler-picker) | A scale that slides under a pointer: a flat white band, or a satin rod. | [Source](src/anyscreen/components/ruler-picker) |
| [Fader](https://anyscreen.dev/components/fader)<br><sub>vertical slider</sub> | A tall block that is pushed up and down from anywhere on it, filled with one flat colour. | [Source](src/anyscreen/components/fader) |

### Charts

| Component | What it is | Code |
| --- | --- | --- |
| [Line chart](https://anyscreen.dev/components/line-chart) | Several lines with their names at the end. | [Source](src/anyscreen/components/line-chart) |
| [Pie chart](https://anyscreen.dev/components/pie-chart) | A pie whose slices can be pulled out. | [Source](src/anyscreen/components/pie-chart) |
| [Progress ring](https://anyscreen.dev/components/progress-ring) | A ring that fills up to a goal and goes on when there is more: the second lap lies on the first. | [Source](src/anyscreen/components/progress-ring) |
| [Bar list](https://anyscreen.dev/components/bar-list)<br><sub>horizontal bar chart</sub> | Bars from the largest to the smallest, with their names on them. | [Source](src/anyscreen/components/bar-list) |
| [Usage meter](https://anyscreen.dev/components/usage-meter) | What is used of what there is, in blocks that can be counted, and how far it will go at this pace. | [Source](src/anyscreen/components/usage-meter) |
| [Stream graph](https://anyscreen.dev/components/stream-graph) | Amounts of several things over time, as one stream that runs down the screen. | [Source](src/anyscreen/components/stream-graph) |
| [Slope chart](https://anyscreen.dev/components/slope-chart) | Two moments, and a line for each person, shop or product between them. | [Source](src/anyscreen/components/slope-chart) |
| [Waffle chart](https://anyscreen.dev/components/waffle-chart) | A whole as a hundred tiles, one for each percent. | [Source](src/anyscreen/components/waffle-chart) |
| [Sparkline](https://anyscreen.dev/components/sparkline) | A chart as small as a word. It stands in a sentence, a row or a button, and runs on when there is a new value. | [Source](src/anyscreen/components/sparkline) |
| [Donut chart](https://anyscreen.dev/components/donut-chart) | The parts of a whole, as a ring that is turned by hand. | [Source](src/anyscreen/components/donut-chart) |
| [Live line](https://anyscreen.dev/components/live-line)<br><sub>real-time line chart</sub> | A value that keeps changing, drawn by a pen while the paper runs on. | [Source](src/anyscreen/components/live-line) |
| [Range chart](https://anyscreen.dev/components/range-chart)<br><sub>range bar chart</sub> | From the lowest to the highest of each day, as bars, with a line across them that can be pulled. | [Source](src/anyscreen/components/range-chart) |
| [Gauge](https://anyscreen.dev/components/gauge)<br><sub>gauge chart</sub> | A round scale of fine ticks for one value that moves. | [Source](src/anyscreen/components/gauge) |
| [Spark list](https://anyscreen.dev/components/spark-list)<br><sub>list with sparklines</sub> | Rows with a small line each. Tap one and its line grows, in one movement, into a chart as wide as the screen that can be read with a finger. | [Source](src/anyscreen/components/spark-list) |
| [Versus chart](https://anyscreen.dev/components/versus-chart)<br><sub>comparison chart</sub> | This month on top of last month, with a bar between the two lines at the finger: the difference, on any day. | [Source](src/anyscreen/components/versus-chart) |

### Home and navigation

| Component | What it is | Code |
| --- | --- | --- |
| [Tabs](https://anyscreen.dev/components/tabs)<br><sub>swipeable tabs</sub> | Pages side by side with their names above. | [Source](src/anyscreen/components/tabs) |
| [Side menu](https://anyscreen.dev/components/side-menu) | The places of an app behind its left edge. | [Source](src/anyscreen/components/side-menu) |
| [Tab bar](https://anyscreen.dev/components/tab-bar) | A bar that floats over the bottom of the screen, with a marker that runs from tab to tab. | [Source](src/anyscreen/components/tab-bar) |
| [Header](https://anyscreen.dev/components/header) | A large page title that the scroll carries up into the bar, as one piece of type. | [Source](src/anyscreen/components/header) |
| [Steps](https://anyscreen.dev/components/steps)<br><sub>step indicator</sub> | Where someone is in something that takes several steps. | [Source](src/anyscreen/components/steps) |

### Buttons and switches

| Component | What it is | Code |
| --- | --- | --- |
| [Button](https://anyscreen.dev/components/button)<br><sub>button with a loading state</sub> | A button that leans under the finger and carries a wait on its own rim, then says how it went. | [Source](src/anyscreen/components/button) |
| [Button group](https://anyscreen.dev/components/button-group) | Buttons that belong together, in one body. | [Source](src/anyscreen/components/button-group) |
| [Like button](https://anyscreen.dev/components/like-button) | A heart that fills from its middle, with its number. | [Source](src/anyscreen/components/like-button) |
| [Action button](https://anyscreen.dev/components/action-button)<br><sub>icon button</sub> | A button with only an icon, whose lines move over into the next icon when its meaning changes. | [Source](src/anyscreen/components/action-button) |
| [Copy button](https://anyscreen.dev/components/copy-button)<br><sub>copy to clipboard button</sub> | Copies a value, and shows it: a print of the number lifts off the page as it goes. | [Source](src/anyscreen/components/copy-button) |
| [Swap button](https://anyscreen.dev/components/swap-button)<br><sub>flip button</sub> | A button with two faces. Pressed, it turns over to the other one and takes on its width. | [Source](src/anyscreen/components/swap-button) |
| [Day and night switch](https://anyscreen.dev/components/day-switch)<br><sub>dark mode switch</sub> | A window on the sky, in the colour of your theme. | [Source](src/anyscreen/components/day-switch) |
| [Split button](https://anyscreen.dev/components/split-button) | One button that comes apart into two, and closes again. | [Source](src/anyscreen/components/split-button) |
| [Hold button](https://anyscreen.dev/components/hold-button)<br><sub>hold to confirm button</sub> | A key that fills with colour while it's held, and acts only once it is full. | [Source](src/anyscreen/components/hold-button) |
| [Switch](https://anyscreen.dev/components/switch) | On and off: a bead in a milled slot, with a ridge in the middle that it has to be pushed over. | [Source](src/anyscreen/components/switch) |
| [Segmented control](https://anyscreen.dev/components/segmented-control) | Two to five choices on one track, with a thumb you tap across or drag. | [Source](src/anyscreen/components/segmented-control) |
| [Thumb menu](https://anyscreen.dev/components/thumb-menu)<br><sub>floating action button</sub> | A round button in the corner that opens into a card of three to six actions, for one hand. | [Source](src/anyscreen/components/thumb-menu) |
| [Chips](https://anyscreen.dev/components/chips) | Words in a row to choose from. Colour runs over a chip from the finger, and the word in it turns white as it passes. | [Source](src/anyscreen/components/chips) |
| [Checkbox](https://anyscreen.dev/components/checkbox) | A small box with a tile that drops in, is ticked by hand, and flips out again. | [Source](src/anyscreen/components/checkbox) |
| [Radio list](https://anyscreen.dev/components/radio-list)<br><sub>radio buttons</sub> | A list of choices with a ring beside each, and one ball that is in one of them. | [Source](src/anyscreen/components/radio-list) |

### Type and openings

| Component | What it is | Code |
| --- | --- | --- |
| [Animated counter](https://anyscreen.dev/components/counter)<br><sub>animated number counter</sub> | A number that counts to its next value on wheels, as in an old gas meter: each wheel is pushed on by the one beside it. | [Source](src/anyscreen/components/counter) |
| [Marquee](https://anyscreen.dev/components/marquee) | A line that runs without end. Put a finger on it and it stands. | [Source](src/anyscreen/components/marquee) |
| [Read more](https://anyscreen.dev/components/read-more)<br><sub>expandable text</sub> | The first lines of a long text. | [Source](src/anyscreen/components/read-more) |
| [Word change](https://anyscreen.dev/components/word-change)<br><sub>text animation</sub> | Big type that turns from one word or line into another. | [Source](src/anyscreen/components/word-change) |

### Pickers and input

| Component | What it is | Code |
| --- | --- | --- |
| [Live search](https://anyscreen.dev/components/live-search)<br><sub>search with results</sub> | Search as you type, with what you looked for last, groups to narrow it down, and the match marked in every result. | [Source](src/anyscreen/components/live-search) |
| [Code check](https://anyscreen.dev/components/code-check)<br><sub>SMS code verification</sub> | The code from a text message. It checks itself with the last digit, counts the tries, and sends a new one when you ask. | [Source](src/anyscreen/components/code-check) |
| [Wheel picker](https://anyscreen.dev/components/wheel-picker) | A heavy drum with numbers printed on it. | [Source](src/anyscreen/components/wheel-picker) |
| [Stepper](https://anyscreen.dev/components/stepper)<br><sub>number stepper</sub> | Plus and minus around a number that rolls. | [Source](src/anyscreen/components/stepper) |
| [Calendar strip](https://anyscreen.dev/components/calendar-strip)<br><sub>week calendar</sub> | A week in one line. The chosen day is a solid block, and it slides to the one you touch. | [Source](src/anyscreen/components/calendar-strip) |
| [Calendar](https://anyscreen.dev/components/calendar)<br><sub>month calendar</sub> | A month to pick a day from. The disc slides from day to day, and a sideways throw brings the next month. | [Source](src/anyscreen/components/calendar) |
| [Time slots](https://anyscreen.dev/components/time-slots)<br><sub>time slot picker</sub> | The free times of a day. Tap one, or hold and slide over several in a row. | [Source](src/anyscreen/components/time-slots) |
| [Phone field](https://anyscreen.dev/components/phone-field)<br><sub>phone number input</sub> | A phone number that writes itself the way its country does, with the digits still missing in a faint tone. | [Source](src/anyscreen/components/phone-field) |
| [Password field](https://anyscreen.dev/components/password-field)<br><sub>password input</sub> | A new password, and how long it would hold. | [Source](src/anyscreen/components/password-field) |
| [Tag input](https://anyscreen.dev/components/tag-input) | Words that turn into tags as you write them, with a comma or return. | [Source](src/anyscreen/components/tag-input) |
| [Code input](https://anyscreen.dev/components/code-input)<br><sub>OTP code input</sub> | The digits from a text message, in plain cells that melt into one bar when the code is right. | [Source](src/anyscreen/components/code-input) |
| [Text field](https://anyscreen.dev/components/text-field) | A line of large type with a line under it that is as long as what you have written, and folds into a tick when it is right. | [Source](src/anyscreen/components/text-field) |
| [Rating](https://anyscreen.dev/components/rating)<br><sub>star rating</sub> | One star made of its five points. | [Source](src/anyscreen/components/rating) |
| [Poll](https://anyscreen.dev/components/poll) | A question for a group. Vote, change your mind, add an answer of your own, see who voted for what, and close it with a winner. | [Source](src/anyscreen/components/poll) |
| [Search bar](https://anyscreen.dev/components/search-bar) | A recessed field with a lens. Its suggestions show what you would add in strong type, and what you have typed in quiet type. | [Source](src/anyscreen/components/search-bar) |
| [Dropdown](https://anyscreen.dev/components/dropdown) | A value in a sentence or a form. | [Source](src/anyscreen/components/dropdown) |

### Lists and tables

| Component | What it is | Code |
| --- | --- | --- |
| [Carousel](https://anyscreen.dev/components/carousel) | One card at a time, with the next one looking in at the side, and dots that hand their length on. | [Source](src/anyscreen/components/carousel) |
| [Metric card](https://anyscreen.dev/components/metric-card)<br><sub>KPI card</sub> | One number, how it has changed, and the way it got there. | [Source](src/anyscreen/components/metric-card) |
| [Swipe row](https://anyscreen.dev/components/swipe-row)<br><sub>swipeable list row</sub> | A list row you pull aside to act on it. | [Source](src/anyscreen/components/swipe-row) |
| [Ticket stack](https://anyscreen.dev/components/ticket-stack)<br><sub>swipeable card stack</sub> | A pile of cards, each in its own tone. | [Source](src/anyscreen/components/ticket-stack) |
| [Pull drop](https://anyscreen.dev/components/pull-drop)<br><sub>pull to refresh</sub> | Pull to refresh with a drop of liquid that is drawn out of the edge above the list, breaks off and lands on the first row. | [Source](src/anyscreen/components/pull-drop) |
| [Settings list](https://anyscreen.dev/components/settings-list) | Settings in groups, with one highlight for the whole list that goes from row to row with the finger. | [Source](src/anyscreen/components/settings-list) |
| [Accordion](https://anyscreen.dev/components/accordion) | Questions with the answers folded away. | [Source](src/anyscreen/components/accordion) |
| [Avatar](https://anyscreen.dev/components/avatar) | A person as a photo or two letters, and AvatarGroup, a few of them as one object that fans out under the finger. | [Source](src/anyscreen/components/avatar) |
| [Badge](https://anyscreen.dev/components/badge) | A drop of colour on the corner of anything, which counts, and can be pulled off on a neck that gives way. | [Source](src/anyscreen/components/badge) |
| [Empty state](https://anyscreen.dev/components/empty-state) | Says what isn't there, why, and what to do about it, under an object that can be poked while there is nothing else to do. | [Source](src/anyscreen/components/empty-state) |
| [Placeholder](https://anyscreen.dev/components/placeholder)<br><sub>loading placeholder</sub> | Holds the place of a text or a picture that is still loading, and lets it come up, line by line, when it's there. | [Source](src/anyscreen/components/placeholder) |
| [Timeline](https://anyscreen.dev/components/timeline) | A day down the page in which an hour is an hour long. | [Source](src/anyscreen/components/timeline) |
| [Checklist](https://anyscreen.dev/components/checklist)<br><sub>to-do list</sub> | A list you can work with: tick, add, change, move, delete, hide what is done, and clear it all at the end, with Undo. | [Source](src/anyscreen/components/checklist) |
| [Avatar group](https://anyscreen.dev/components/avatar-group)<br><sub>avatar stack</sub> | The people who are here right now, as one row. | [Source](src/anyscreen/components/avatar-group) |
| [Status tag](https://anyscreen.dev/components/tag) | The state of something in a word, on a ground that fills up with colour as it gets closer to being done. | [Source](src/anyscreen/components/tag) |

### Checkout

| Component | What it is | Code |
| --- | --- | --- |
| [Product card](https://anyscreen.dev/components/product-card) | Something to buy: its photo, its price, and a plus that opens into a counter. | [Source](src/anyscreen/components/product-card) |
| [Slide to confirm](https://anyscreen.dev/components/slide-to-confirm)<br><sub>slide to pay button</sub> | A bolt in a channel. Take it nearly all the way and it shoots home by itself. | [Source](src/anyscreen/components/slide-to-confirm) |

### Sheets and messages

| Component | What it is | Code |
| --- | --- | --- |
| [Safe delete](https://anyscreen.dev/components/safe-delete)<br><sub>delete confirmation</sub> | Delete something that matters. It says what is lost, asks for the name to be typed, and still leaves ten seconds to take it back. | [Source](src/anyscreen/components/safe-delete) |
| [Action sheet](https://anyscreen.dev/components/action-sheet) | What can be done with a thing, from below, where the thumb is. | [Source](src/anyscreen/components/action-sheet) |
| [Tooltip](https://anyscreen.dev/components/tooltip) | A few words about a thing, on a bubble that grows out of the tip of its own arrow. | [Source](src/anyscreen/components/tooltip) |
| [Alert](https://anyscreen.dev/components/alert) | Something the reader has to know, right on the page. | [Source](src/anyscreen/components/alert) |
| [Bottom sheet](https://anyscreen.dev/components/bottom-sheet) | A sheet that rests at several heights, where scrolling its content and dragging the sheet are one movement. | [Source](src/anyscreen/components/bottom-sheet) |
| [Dialog](https://anyscreen.dev/components/dialog) | A question on a card that comes out of the control that was pressed. | [Source](src/anyscreen/components/dialog) |
| [Toast stack](https://anyscreen.dev/components/toast-stack)<br><sub>toast messages</sub> | Short messages that pile up like cards. | [Source](src/anyscreen/components/toast-stack) |
| [Progress](https://anyscreen.dev/components/progress)<br><sub>progress indicator</sub> | How far something has got, as a bar or a ring in one flat colour on a tint of it. | [Source](src/anyscreen/components/progress) |
| [Announcement bar](https://anyscreen.dev/components/announcement-bar)<br><sub>announcement banner</sub> | One line at the very top, for one piece of news, or a few that take turns. | [Source](src/anyscreen/components/announcement-bar) |
| [Loader](https://anyscreen.dev/components/loader)<br><sub>loading spinners</sub> | Six ways to wait, each one shape with one movement: dots, ring, line, wave, walking dots and a folding square. | [Source](src/anyscreen/components/loader) |

### Chat

| Component | What it is | Code |
| --- | --- | --- |
| [Chat bubbles](https://anyscreen.dev/components/chat-bubbles) | A conversation. The dots of someone who is writing grow into what they say. | [Source](src/anyscreen/components/chat-bubbles) |

## Screens

<p align="center">
  <a href="https://anyscreen.dev/screens/sign-in"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screens/sign-in-dark.webp"><img alt="Sign in screen for React Native" src=".github/assets/screens/sign-in-light.webp" width="18%"></picture></a>
  <a href="https://anyscreen.dev/screens/settings"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screens/settings-dark.webp"><img alt="Settings screen for React Native" src=".github/assets/screens/settings-light.webp" width="18%"></picture></a>
  <a href="https://anyscreen.dev/screens/profile"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screens/profile-dark.webp"><img alt="Profile screen for React Native" src=".github/assets/screens/profile-light.webp" width="18%"></picture></a>
  <a href="https://anyscreen.dev/screens/find"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screens/find-dark.webp"><img alt="Find screen for React Native" src=".github/assets/screens/find-light.webp" width="18%"></picture></a>
  <a href="https://anyscreen.dev/screens/home"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screens/home-dark.webp"><img alt="Home screen for React Native" src=".github/assets/screens/home-light.webp" width="18%"></picture></a>
</p>

| Screen | What it is | Code |
| --- | --- | --- |
| [Sign in](https://anyscreen.dev/screens/sign-in) | An email address, the code from the mail, and in. One screen on which the parts of the first question become the second. | [Source](src/anyscreen/screens/sign-in) |
| [Settings](https://anyscreen.dev/screens/settings) | A person's settings, two pages deep, on which the page itself is the example: light turns to dark from under the finger. | [Source](src/anyscreen/screens/settings) |
| [Profile](https://anyscreen.dev/screens/profile) | A profile page: somebody's photo on a wide cover picture, their numbers and latest pictures, and the settings people look for there. | [Source](src/anyscreen/screens/profile) |
| [Find](https://anyscreen.dev/screens/find) | Photographs as large as the page. Touch the search, and each one shrinks into its line of a list from where it hangs. | [Source](src/anyscreen/screens/find) |
| [Home](https://anyscreen.dev/screens/home) | The first screen of an app about one day: the next thing to do, on a card of its own, with two more places and an add button under it. When it is done, the letters turn into the thing after it. | [Source](src/anyscreen/screens/home) |

## Coding agents

The Anyscreen MCP server lets Claude Code, Codex, Cursor, Gemini CLI and others search the library, look at pictures and add the source. Everything in this repository is free there, without an account.

```sh
claude mcp add --scope user --transport http anyscreen https://anyscreen.dev/mcp
```

The [MCP page](https://anyscreen.dev/docs/mcp) has the commands for the other agents.

## Run the example

`App.tsx` is a small screen made of six of the components.

```sh
git clone https://github.com/yadubhati1234-hub/anyscreen.git
cd anyscreen
npm install
npx expo start
```

## Repository layout

| Path | What is in it |
| --- | --- |
| `src/anyscreen/components` | One folder for each component, with its README |
| `src/anyscreen/screens` | One folder for each screen |
| `src/anyscreen/foundation` | What they share: themes, type, springs, haptics, icons |
| `App.tsx` | The example |

## Pro

[Anyscreen Pro](https://anyscreen.dev/pricing) adds 123 more components and 7 more screens. They aren't in this repository.

## Contributing

Bug reports and ideas are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says how changes get in, and [SECURITY.md](SECURITY.md) how to report a security problem.

## License

[MIT](LICENSE). Use the components in any app, paid or not, and keep the license file with the code.
