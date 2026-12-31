# Poll

A question for a group. Vote, change your mind, add an answer of your own, see who voted for what, and close it with a winner.

**Use it for** a choice that friends or a team make together.
**Not for** a survey with many questions.

```tsx
<Poll
  question="Where do we go on Saturday?" from="Maya" closes="Friday, 18:00"
  answers={[{ key: 'lake', label: 'Sailing on the lake', votes: [ines, sam] }]}
  onVote={(key) => api.vote(key)}
  onAdd={(label) => api.addAnswer(label)}
/>
```

It is as wide as its parent and as high as what is in it.

## What it does

- The shares stay hidden until you have voted, so that nobody follows the crowd.
- Press your answer again to take the vote back.
- If a vote doesn't count, it says so and offers to try again.
- A closed poll names the winner, or says who is level.

## Changing it

- `votes` are those of the others. Yours is added.
- `onVote` gets null when the vote was taken back.

Cards, buttons and keys come from `foundation/kit`, so a change there reaches all the large components.

## Accessibility

The answers are radio buttons, and after the vote they read out their share.
