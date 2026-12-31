# Phone field

A phone number that writes itself the way its country does, with the digits still missing in a faint tone.

**Use it for** sign-up, delivery, a number to call back.
**Not for** a number people only read. Write it out as text.

```tsx
<PhoneField
  country={country}
  value={digits}
  first={['NO', 'SE', 'DK']}
  onChange={(phone) => {
    setCountry(phone.country);
    setDigits(phone.digits);
    setReady(phone.complete);
  }}
/>
```

## What makes it feel right

- The missing digits are there already, so people see how many are left.
- Paste a number with a plus in front, and the country changes by itself.
- Delete over a space, and the digit before it goes too.
- The line under it closes with the last digit.

## Changing it

- `full` in `onChange` is the number to store: "+4791234567".
- There are 38 countries in `countries.ts`. Add one with its code and its shape, or pass your own list.
- `complete` only counts digits. Whether anyone answers, only a text message can tell.
- `error` stands under the line. `words` also takes the texts for the search in the list of countries.

## Accessibility

The keyboard is the one for numbers, and the phone offers its own number. Each country in the list is read with its code, and says whether it is chosen.
