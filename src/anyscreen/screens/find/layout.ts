import type { ImageSourcePropType } from 'react-native';

export type Item = {
  id: string;
  title: string;
  /** One quiet line under the title. */
  place: string;
  /** At the other end of that line: "3 left". */
  aside?: string;
  source: ImageSourcePropType;
  /** In pixels. The page has to know the shape before the picture is there. */
  width: number;
  height: number;
  /** The filters it belongs to. */
  tags: readonly string[];
};

/** Title and line under a photograph, with the space around them. */
export const WORDS = 96;
/** One line of the index. */
export const ROW = 88;
/** The room a photograph has in the index, whatever its shape. */
export const THUMB = { width: 92, height: 68 };

/** How far from the top each photograph stands on the wall, and how high it is, at the full width of the page. */
export function wall(items: readonly Pick<Item, 'id' | 'width' | 'height'>[], page: number) {
  const places = new Map<string, { y: number; height: number }>();
  let y = 0;
  for (const item of items) {
    const height = Math.round((page * item.height) / item.width);
    places.set(item.id, { y, height });
    y += height + WORDS;
  }
  return places;
}

/** How much a photograph shrinks on its way into the index. It keeps its shape. */
export function shrink(width: number, height: number) {
  return Math.min(THUMB.width / width, THUMB.height / height);
}

/** The filters that are in use, with how many items each has, by name, so that a new item doesn't move them. */
export function tagsOf(items: readonly Pick<Item, 'tags'>[]) {
  const counts = new Map<string, number>();
  for (const { tags } of items) for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([value, count]) => ({ value, label: value, count }));
}
