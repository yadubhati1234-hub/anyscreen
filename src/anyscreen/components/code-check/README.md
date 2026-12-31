# Code check

The code from a text message. It checks itself with the last digit, counts the tries, and sends a new one when you ask.

**Use it for** signing in, confirming a number or a payment.
**Not for** a password.

```tsx
<CodeCheck
  to="+49 ••• ••• 42 18"
  onCheck={(code) => api.check(code)}
  onResend={() => api.sendCode()}
/>
```

It is as wide as its parent and as high as what is in it.

## What it does

- You can paste the whole code, and a phone offers it above the keys.
- It counts down until a new code can be asked for.
- A wrong code says how many tries are left. After three it asks for a new one.

## Changing it

- `length` is how many digits, `wait` how many seconds until a new code.
- `onCheck` gives true or false, and rejects when it couldn't be checked. That doesn't cost a try.
- `onSignOut` is called from the last page.

Cards, buttons and keys come from `foundation/kit`, so a change there reaches all the large components.

## Accessibility

One text field with one name, not six. What is wrong is read out.
