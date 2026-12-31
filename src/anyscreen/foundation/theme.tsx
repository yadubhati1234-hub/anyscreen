import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { alpha, readableOn } from './colour';
import { readAs } from './paletteFrom';
import { black, type Palette } from './themes';

export type Theme = {
  dark: boolean;
  /** The app's own colour, when it has one. See `ThemeScope`. */
  accent?: string;
  /** Charts tell their kinds apart by shades of the theme's colour alone, without the company it keeps. */
  single?: boolean;
  /** The page: white, or nearly black at night. */
  ground: string;
  /** The page where its content lies on cards of `raised`: lists of settings, a home screen, a feed. */
  canvas: string;
  /** Cards, sheets and menus: whatever lies above the page. */
  raised: string;
  /** Recessed areas: tracks, fields, placeholders. */
  well: string;
  /** A row or well while a finger is on it. */
  press: string;
  /** Hairlines. */
  line: string;
  /** Text and the strongest marks. */
  ink: string;
  /** Secondary text. Readable on every surface above. */
  quiet: string;
  /** Placeholder and disabled marks. Never the only sign of something the person must know. */
  faint: string;
  /** The theme's colour as text or an icon, on any surface: a link, the open tab, the number that counts. */
  tint: string;
  /** A breath of that colour, as a bed for something in `tint`. */
  wash: string;
  /** The main action's surface, see `Slab`, and whatever is on, picked or measured. */
  slab: string;
  /** Text and marks on `slab`. */
  onSlab: string;
  /** What solid objects are made of, see `Lacquer`. */
  gloss: string;
  /** Text and marks on `gloss`. */
  onGloss: string;
  /** Rose, arrived, paid. Like the next two it stays the same in every theme, and a word or a sign says it too. */
  good: string;
  /** Fell, failed, will be deleted. */
  bad: string;
  /** Needs a look. */
  warn: string;
  /** Laid over the page behind a sheet or menu. */
  scrim: string;
};

export const { light, dark } = black;

const Scope = createContext<Theme | null>(null);
const PaletteScope = createContext<Palette>(black);

/** Follows the phone's light or dark setting, unless a `ThemeScope` above says otherwise. */
export function useTheme(): Theme {
  const scoped = useContext(Scope);
  const system = useColorScheme();
  return scoped ?? (system === 'dark' ? dark : light);
}

/** Both sides of the colour that is on, light and dark. */
export const usePalette = () => useContext(PaletteScope);

type ThemeScopeProps = {
  /** One of `themes`, one made with `paletteFrom`, or a pair of your own. Every component inside takes its colours from it. */
  palette?: Palette;
  /**
   * Your colour, as a hex value. Buttons, links and whatever is on take it, in light and dark, and the text on it turns
   * black or white, whichever reads better. The page stays as it is.
   */
  accent?: string;
  /** Force light or dark below this point. */
  scheme?: 'light' | 'dark';
  /** Your own values, laid over the scheme's. */
  theme?: Partial<Theme>;
  children: ReactNode;
};

/** Changes the colours of every Anyscreen component inside it. */
export function ThemeScope({ palette, accent, scheme, theme, children }: ThemeScopeProps) {
  const above = useTheme();
  const outer = useContext(PaletteScope);
  const pair = palette ?? outer;
  const value = useMemo(() => {
    // A palette brings its own objects, so it takes over from an accent further up.
    const colour = accent ?? (palette ? undefined : above.accent);
    const base = palette || scheme ? pair[(scheme ? scheme === 'dark' : above.dark) ? 'dark' : 'light'] : above;
    return { ...base, ...(colour ? made(colour, base) : null), ...theme };
  }, [above, pair, palette, accent, scheme, theme]);
  return (
    <PaletteScope.Provider value={pair}>
      <Scope.Provider value={value}>{children}</Scope.Provider>
    </PaletteScope.Provider>
  );
}

function made(accent: string, { ground, dark }: Theme) {
  const on = readableOn(accent);
  const tint = readAs(accent, ground);
  return { accent, tint, wash: alpha(tint, dark ? 0.15 : 0.09), slab: accent, onSlab: on, gloss: accent, onGloss: on };
}
