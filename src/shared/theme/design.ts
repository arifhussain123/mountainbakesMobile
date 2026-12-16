/**
 * 2026 redesign ("lavender 3D") — the gradients, pastel tiles and 3D-shape
 * colours that don't fit `ThemeColors`' flat-token shape. Source: the Figma
 * file dTwAoYFfccfAV8o3fjwq9m / `design UIandUX/redesign-2026/common.py`.
 *
 * Both modes use the hero gradient, primary gradient and spheres; the tiles,
 * thumbnails and nav ink have a `_DARK` twin (the mockups' DARK_CSS).
 */

/** Primary buttons, the active tab bubble, FABs: saffron, top-left → bottom-right. */
export const PRIMARY_GRADIENT = ['#FF8A3D', '#F2542D'] as const;

/** Midnight Violet's primary gradient (dark mode's default accent, #8255F6): top-left → bottom-right. */
export const PRIMARY_GRADIENT_DARK = ['#A07EFF', '#7446EE'] as const;

/** The primary gradient for a mode: saffron (light), violet (dark). */
export function primaryGradient(isDark: boolean): readonly [string, string] {
  return isDark ? PRIMARY_GRADIENT_DARK : PRIMARY_GRADIENT;
}

/** Hero/total cards (Sales today, Cash in hand…): violet, 145°. White text on it. */
export const HERO_GRADIENT = ['#A594FF', '#7F6BF2', '#5B48D8'] as const;

/**
 * Midnight Violet's glowing cards (dark mode only; Figma Theme/Card Featured and
 * Theme/Card Glow, the Dribbble reference's highlighted cards). The bright hero,
 * and the navy-to-violet stat tile that replaces the deep pastels in dark mode.
 * Blooms and edges: `GlowBloom`.
 */
export const HERO_GRADIENT_DARK = ['#8B63FF', '#6A43EE', '#4B2BC4'] as const;
export const TILE_GLOW_DARK = ['#2A2170', '#1D1856', '#16123F'] as const;

/** Frosted chips nested inside a hero card (white-on-violet). */
export const HERO_CHIP = {
  fill: 'rgba(255, 255, 255, 0.16)',
  border: 'rgba(255, 255, 255, 0.22)',
  text: '#FFFFFF',
  textMuted: 'rgba(255, 255, 255, 0.80)',
} as const;

/** Pastel stat tiles — cycle through these (dark navy text on all of them). */
export const PASTEL_TILES = [
  { from: '#C9F4DA', to: '#9FE3BC' }, // mint
  { from: '#C6F4F7', to: '#9EE6EE' }, // aqua
  { from: '#FFDDA0', to: '#FFC266' }, // amber
  { from: '#DCD3FF', to: '#BCAEFF' }, // lilac
  { from: '#FBD3F6', to: '#F3A9EC' }, // pink
] as const;

/** Dark mode's stat tiles: the same five hues, deep and muted (white text on all). */
export const PASTEL_TILES_DARK = [
  { from: '#164A33', to: '#0F3324' }, // mint
  { from: '#124650', to: '#0C3139' }, // aqua
  { from: '#5A3F12', to: '#3E2B0B' }, // amber
  { from: '#3B2C86', to: '#291F66' }, // lilac
  { from: '#5A2453', to: '#3E173A' }, // pink
] as const;

/** The tile set for a mode. */
export function pastelTiles(isDark: boolean) {
  return isDark ? PASTEL_TILES_DARK : PASTEL_TILES;
}

/** Label/value ink on a stat tile: navy on pastel (light), white on the deep tiles (dark). */
export function tileInk(isDark: boolean): { text: string; muted: string } {
  return isDark ? { text: '#FFFFFF', muted: 'rgba(255, 255, 255, 0.62)' } : { text: '#171A35', muted: 'rgba(23, 26, 53, 0.62)' };
}

export type PastelTone = 0 | 1 | 2 | 3 | 4;

/** A stable tone for a label, so the same stat always gets the same colour. */
export function toneFor(key: string): PastelTone {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) | 0;
  return (Math.abs(h) % PASTEL_TILES.length) as PastelTone;
}

/** 3D sphere/ball colour stops: highlight → body → shade. */
export const SPHERES = {
  saffron: ['#FFE9C2', '#FFAD4D', '#F2542D', '#B8321A'],
  lilac: ['#FFFFFF', '#D6CCFF', '#8E7CFF', '#5B48D8'],
  mint: ['#F2FFF7', '#A8EBC4', '#3FBF7F', '#1E8C5A'],
  gold: ['#FFF0A8', '#FFC92E', '#E5A400', '#B37E00'],
} as const;

export type SphereTone = keyof typeof SPHERES;

/** Warm taupe for inactive bottom-tab icons/labels (light mode). */
export const NAV_INK = '#7A685C';

/** Inactive bottom-tab icons/labels in dark mode. */
export const NAV_INK_DARK = '#8F89C0';

/** The selected filter chip in dark mode: a violet pill (light uses midnight navy). */
export const VIOLET_CHIP_GRADIENT = ['#9672FF', '#6A3FE6'] as const;

/** Violet-tinted soft shadow for light-mode cards. */
export const SOFT_SHADOW = {
  shadowColor: '#4C3CAA',
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.08,
  shadowRadius: 18,
  elevation: 3,
} as const;
