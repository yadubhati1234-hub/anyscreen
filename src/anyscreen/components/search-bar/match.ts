/** What a person means to type: without capitals and accents. `from[i]` is where letter `i` stood in the original. */
function plain(text: string) {
  let out = '';
  const from: number[] = [];
  let at = 0;
  for (const letter of text) {
    const bare = letter.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (let i = 0; i < bare.length; i++) from.push(at);
    out += bare;
    at += letter.length;
  }
  from.push(at);
  return { out, from };
}

const wordsOf = (query: string) => plain(query).out.split(/\s+/).filter(Boolean);

/**
 * Where `word` is in `text`: at the start of a word if it can be, or else inside one. -1 if it isn't there. One or two
 * letters are inside almost everything, so they only count at a start.
 */
function find(text: string, word: string) {
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    if (i === 0 || !/[\p{L}\p{N}]/u.test(text[i - 1])) return { at: i, starts: true };
  }
  return { at: word.length < 3 ? -1 : text.indexOf(word), starts: false };
}

export type Part = { text: string; typed: boolean };

/** Cuts `text` into what has been typed of it and what would be added. */
export function partsOf(text: string, query: string): Part[] {
  const { out, from } = plain(text);
  const typed = new Set<number>();
  for (const word of wordsOf(query)) {
    const { at } = find(out, word);
    if (at >= 0) for (let i = from[at]; i < from[at + word.length]; i++) typed.add(i);
  }
  const parts: Part[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = parts[parts.length - 1];
    if (last?.typed === typed.has(i)) last.text += text[i];
    else parts.push({ text: text[i], typed: typed.has(i) });
  }
  return parts;
}

/**
 * The entries of `list` that fit `query`, best first: those that begin with it, then those with a word that does, then
 * the rest. Every word typed has to be there. Two letters or less only count at the start of a word.
 */
export function rank<T>(list: readonly T[], query: string, textOf: (item: T) => string): T[] {
  const words = wordsOf(query);
  if (!words.length) return [...list];
  return list
    .map((item) => {
      const { out } = plain(textOf(item));
      let score = 0;
      for (const word of words) {
        const { at, starts } = find(out, word);
        if (at < 0) return null;
        score += starts ? (at === 0 ? 0 : 1) : 2;
      }
      return { item, score };
    })
    .filter((one) => one !== null)
    .sort((a, b) => a.score - b.score)
    .map((one) => one.item);
}
