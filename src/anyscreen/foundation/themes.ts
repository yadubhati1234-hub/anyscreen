import type { Theme } from './theme';

/** A theme in light and dark: neutral surfaces with a trace of the colour's warmth or coolness, and the colour itself where it counts. */
export type Palette = {
  slug: string;
  name: string;
  /** The colour to show in a list of themes. */
  swatch: string;
  light: Theme;
  dark: Theme;
};

/** These mean the same in every theme: a price that rose, a payment that failed, a battery that runs low. */
export const signs = { good: '#117a43', bad: '#cf222e', warn: '#a85a00', scrim: 'rgba(0,0,0,0.38)' };
export const signsAtNight = { good: '#3ccb7a', bad: '#ff6464', warn: '#ffb13d', scrim: 'rgba(0,0,0,0.62)' };

/** What every component looks like until somebody picks a colour. */
export const black: Palette = {
  slug: 'black',
  name: 'Black',
  swatch: '#0a0a0a',
  light: {
    dark: false, ground: '#ffffff', canvas: '#f4f4f4', raised: '#ffffff', well: '#f0f0f0', press: '#e3e3e3', line: 'rgba(10,10,10,0.1)',
    ink: '#0a0a0a', quiet: '#5f5f5f', faint: '#b0b0b0', tint: '#0a0a0a', wash: 'rgba(10,10,10,0.07)',
    slab: '#070707', onSlab: '#ffffff', gloss: '#070707', onGloss: '#ffffff', ...signs,
  },
  dark: {
    dark: true, ground: '#0a0a0a', canvas: '#0a0a0a', raised: '#181818', well: '#1c1c1c', press: '#2b2b2b', line: 'rgba(255,255,255,0.12)',
    ink: '#ffffff', quiet: '#a3a3a3', faint: '#5a5a5a', tint: '#ffffff', wash: 'rgba(255,255,255,0.14)',
    slab: '#ffffff', onSlab: '#0a0a0a', gloss: '#070707', onGloss: '#ffffff', ...signsAtNight,
  },
};

/** Navy by day, ice blue at night. */
export const midnight: Palette = {
  slug: 'midnight',
  name: 'Midnight',
  swatch: '#16307f',
  light: {
    dark: false, ground: '#ffffff', canvas: '#f3f4f6', raised: '#ffffff', well: '#eeeff2', press: '#e2e4e8', line: 'rgba(15,17,20,0.09)',
    ink: '#0f1114', quiet: '#64686f', faint: '#b2b4b9', tint: '#16307f', wash: 'rgba(22,48,127,0.09)',
    slab: '#16307f', onSlab: '#ffffff', gloss: '#16307f', onGloss: '#ffffff', ...signs,
  },
  dark: {
    dark: true, ground: '#090a0c', canvas: '#090a0c', raised: '#17181c', well: '#1b1d21', press: '#282a2f', line: 'rgba(246,247,248,0.1)',
    ink: '#f6f7f8', quiet: '#a1a5ab', faint: '#575b62', tint: '#a3bbff', wash: 'rgba(163,187,255,0.15)',
    slab: '#a3bbff', onSlab: '#0a1330', gloss: '#a3bbff', onGloss: '#0a1330', ...signsAtNight,
  },
};

/** Electric blue. */
export const cobalt: Palette = {
  slug: 'cobalt',
  name: 'Cobalt',
  swatch: '#0b57ff',
  light: {
    dark: false, ground: '#ffffff', canvas: '#f3f4f6', raised: '#ffffff', well: '#eeeff2', press: '#e2e4e8', line: 'rgba(15,17,20,0.09)',
    ink: '#0f1114', quiet: '#64686f', faint: '#b2b4b9', tint: '#0b57ff', wash: 'rgba(11,87,255,0.09)',
    slab: '#0b57ff', onSlab: '#ffffff', gloss: '#0b57ff', onGloss: '#ffffff', ...signs,
  },
  dark: {
    dark: true, ground: '#090a0c', canvas: '#090a0c', raised: '#17181c', well: '#1b1d21', press: '#282a2f', line: 'rgba(246,247,248,0.1)',
    ink: '#f6f7f8', quiet: '#a1a5ab', faint: '#575b62', tint: '#7aa5ff', wash: 'rgba(122,165,255,0.15)',
    slab: '#2563ff', onSlab: '#ffffff', gloss: '#2563ff', onGloss: '#ffffff', ...signsAtNight,
  },
};

/** Purple, close to blue. */
export const violet: Palette = {
  slug: 'violet',
  name: 'Violet',
  swatch: '#5b3df2',
  light: {
    dark: false, ground: '#ffffff', canvas: '#f4f4f6', raised: '#ffffff', well: '#efeff2', press: '#e4e3e8', line: 'rgba(16,16,20,0.09)',
    ink: '#101014', quiet: '#67666e', faint: '#b4b3b9', tint: '#5b3df2', wash: 'rgba(91,61,242,0.09)',
    slab: '#5b3df2', onSlab: '#ffffff', gloss: '#5b3df2', onGloss: '#ffffff', ...signs,
  },
  dark: {
    dark: true, ground: '#0a0a0c', canvas: '#0a0a0c', raised: '#18181b', well: '#1d1d21', press: '#2a292e', line: 'rgba(247,246,248,0.1)',
    ink: '#f7f6f8', quiet: '#a4a4ab', faint: '#5a5a61', tint: '#a996ff', wash: 'rgba(169,150,255,0.15)',
    slab: '#7555ff', onSlab: '#ffffff', gloss: '#7555ff', onGloss: '#ffffff', ...signsAtNight,
  },
};

/** Deep green by day, a bright one at night. */
export const forest: Palette = {
  slug: 'forest',
  name: 'Forest',
  swatch: '#0a7a48',
  light: {
    dark: false, ground: '#ffffff', canvas: '#f3f5f4', raised: '#ffffff', well: '#edf0ef', press: '#e0e5e3', line: 'rgba(13,18,16,0.09)',
    ink: '#0d1210', quiet: '#616a66', faint: '#b0b6b3', tint: '#0a7a48', wash: 'rgba(10,122,72,0.09)',
    slab: '#0a7a48', onSlab: '#ffffff', gloss: '#0a7a48', onGloss: '#ffffff', ...signs,
  },
  dark: {
    dark: true, ground: '#080b0a', canvas: '#080b0a', raised: '#151917', well: '#1a1f1c', press: '#262c29', line: 'rgba(245,247,246,0.1)',
    ink: '#f5f7f6', quiet: '#9fa7a3', faint: '#555d59', tint: '#3ddc8e', wash: 'rgba(61,220,142,0.15)',
    slab: '#2bd07f', onSlab: '#03150c', gloss: '#2bd07f', onGloss: '#03150c', ...signsAtNight,
  },
};

/** Red wine, and raspberry at night. */
export const burgundy: Palette = {
  slug: 'burgundy',
  name: 'Burgundy',
  swatch: '#a11235',
  light: {
    dark: false, ground: '#ffffff', canvas: '#f6f4f4', raised: '#ffffff', well: '#f2eeef', press: '#e8e2e3', line: 'rgba(20,15,16,0.09)',
    ink: '#140f10', quiet: '#6e6566', faint: '#b9b2b3', tint: '#a11235', wash: 'rgba(161,18,53,0.09)',
    slab: '#a11235', onSlab: '#ffffff', gloss: '#a11235', onGloss: '#ffffff', ...signs,
  },
  dark: {
    dark: true, ground: '#0c090a', canvas: '#0c090a', raised: '#1b1717', well: '#211c1c', press: '#2e2829', line: 'rgba(248,246,246,0.1)',
    ink: '#f8f6f6', quiet: '#aba2a3', faint: '#615859', tint: '#ff809d', wash: 'rgba(255,128,157,0.15)',
    slab: '#d9305a', onSlab: '#ffffff', gloss: '#d9305a', onGloss: '#ffffff', ...signsAtNight,
  },
};

/** Burnt orange. */
export const ember: Palette = {
  slug: 'ember',
  name: 'Ember',
  swatch: '#d64206',
  light: {
    dark: false, ground: '#ffffff', canvas: '#f6f4f3', raised: '#ffffff', well: '#f1efed', press: '#e7e3e0', line: 'rgba(20,16,13,0.09)',
    ink: '#14100d', quiet: '#6e6661', faint: '#b9b3b0', tint: '#c23c05', wash: 'rgba(214,66,6,0.09)',
    slab: '#d64206', onSlab: '#ffffff', gloss: '#d64206', onGloss: '#ffffff', ...signs,
  },
  dark: {
    dark: true, ground: '#0c0a08', canvas: '#0c0a08', raised: '#1b1715', well: '#211c1a', press: '#2e2926', line: 'rgba(248,246,245,0.1)',
    ink: '#f8f6f5', quiet: '#aaa39f', faint: '#615955', tint: '#ff8a55', wash: 'rgba(255,138,85,0.15)',
    slab: '#ff6a2c', onSlab: '#1d0a02', gloss: '#ff6a2c', onGloss: '#1d0a02', ...signsAtNight,
  },
};

/** In the order a picker shows them. */
export const themes: readonly Palette[] = [black, midnight, cobalt, violet, forest, burgundy, ember];
