/** Takes a text apart at commas, semicolons and line ends: what is finished, and what is still being written. */
export function cut(text: string): { done: string[]; rest: string } {
  const parts = text.split(/[,;\n\t]+/);
  const rest = parts.pop() ?? '';
  return { done: parts.map((p) => p.trim()).filter(Boolean), rest: rest.trimStart() };
}

const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/** Adds what isn't there yet, up to `most`. `twice` is the first one that was there already. */
export function add(tags: readonly string[], more: readonly string[], most = Infinity): { tags: string[]; twice: string | null } {
  const all = [...tags];
  let twice: string | null = null;
  for (const tag of more) {
    const old = all.find((t) => same(t, tag));
    if (old) twice ??= old;
    else if (all.length < most) all.push(tag);
  }
  return { tags: all, twice };
}

/** Suggestions that go with what is written, those that begin with it first. */
export function fitting(suggestions: readonly string[], tags: readonly string[], text: string, count = 4): string[] {
  const want = text.trim().toLocaleLowerCase();
  const left = suggestions.filter((s) => !tags.some((t) => same(t, s)));
  if (!want) return left.slice(0, count);
  const at = (s: string) => s.toLocaleLowerCase().indexOf(want);
  return left.filter((s) => at(s) >= 0 && !same(s, want)).sort((a, b) => Math.min(1, at(a)) - Math.min(1, at(b))).slice(0, count);
}
