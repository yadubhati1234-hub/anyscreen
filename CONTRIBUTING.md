# Contributing

Bug reports, fixes and ideas for components are welcome.

## How changes get in

This repository is an export of the free part of Anyscreen, and each update replaces the files in `src/anyscreen`. Pull requests therefore aren't merged directly. When we take one over, the change goes into our source and arrives here with the next update, and the changelog names you.

For anything bigger than a small fix, please [open an issue](https://github.com/yadubhati1234-hub/anyscreen/issues/new/choose) first.

## Reporting a bug

Name the component, the platform and your Expo SDK, and add the smallest piece of code that shows the problem. For anything about movement, a screen recording says the most.

## Making a change

```sh
npm install
npx expo start
npm run check
```

- One component or screen for each pull request.
- Take colours, type and springs from `src/anyscreen/foundation`, so that every theme works.
- Look at it in light and dark, and with reduced motion.
- Controls need a label, and have to work with VoiceOver and TalkBack.

Your contribution is licensed under the [MIT License](LICENSE).
