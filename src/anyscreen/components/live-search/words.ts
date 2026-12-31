/** Small letters without accents, so that "tomas" finds "Tomás". */
export const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Cuts a text where the words of the search begin a word in it, for marking them. */
export function marked(text: string, search: string): { text: string; hit: boolean }[] {
  const words = plain(search).split(/\s+/).filter(Boolean);
  const low = [...text].map((c) => plain(c) || ' ').join('');
  const hits = Array<boolean>(text.length).fill(false);
  if (low.length === text.length) {
    for (const w of words) for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) if (i === 0 || /[^a-z0-9]/.test(low[i - 1])) hits.fill(true, i, i + w.length);
  }
  const parts: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = parts[parts.length - 1];
    if (last && last.hit === hits[i]) last.text += text[i];
    else parts.push({ text: text[i], hit: hits[i] });
  }
  return parts;
}

/** Every word of the search has to begin a word in the text. */
export function fits(text: string, search: string) {
  const all = plain(text).split(/[^a-z0-9]+/);
  return plain(search).split(/\s+/).filter(Boolean).every((w) => all.some((x) => x.startsWith(w)));
}
