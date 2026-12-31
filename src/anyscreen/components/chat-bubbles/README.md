# Chat bubbles

A conversation. The dots of someone who is writing grow into what they say.

**Use it for** messages between two people.
**Not for** a long history. Put the messages in a list that only draws what is seen.

```tsx
<ChatBubbles
  messages={[
    { id: '1', text: 'The cello is ready', mine: false, time: '16:02' },
    { id: '2', text: 'That was quick', mine: true, time: '16:04' },
  ]}
  typing={typing}
  state="Read 16:13"
/>
```

## What makes it feel right

- The dots don’t vanish: their bubble opens up and the words come into it.
- Bubbles of one person lie close together, with small corners between them. The corners change when another one follows.
- Pull the conversation to the left, and the time of every message comes into sight.

## Changing it

- Set `typing` to false in the same step as you add the message. That is how the dots know what they become.
- `content` puts a photo or a card in place of the text.
- The composer goes well under it.

## Accessibility

Each message is read with who said it and when. With reduced motion messages are simply there.
