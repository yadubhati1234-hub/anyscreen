# Password field

A new password, and how long it would hold. The pins of the lock under it fall into line as it gets better.

**Use it for** sign-up and changing a password.
**Not for** signing in. Nobody needs a lesson there: take the text field with `secure`.

```tsx
<PasswordField value={password} onChangeText={setPassword} enough={3} />
```

## What makes it feel right

- It says "Guessed in 3 hours", not "Weak". People can do something with that.
- The pins stand like those in a lock. All of them are in line at the moment the password is good enough, and the lock beside them shuts.
- The advice is to write four words in a row, which is easier to keep than a word with a 3 in it.

## Changing it

- `enough` goes from 1 to 4. At 3 a guess takes more than fifty years.
- `say` writes the line under the field and gets the time and the score.
- `verdictOn(password)` gives the same answer without the field, for a button.
- It is an estimate, made on the phone. It knows about seventy common words. Check against leaked passwords on your server as well.

## Accessibility

The verdict is read out once the typing stops, not after every letter. Password managers offer a new password, and dots can be shown.
