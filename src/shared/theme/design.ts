/**
 * 2026 redesign ("lavender 3D") — the gradients, pastel tiles and 3D-shape
 * colours that don't fit `ThemeColors`' flat-token shape. Source: the Figma
 * file dTwAoYFfccfAV8o3fjwq9m / `design UIandUX/redesign-2026/common.py`.
 *
 * Both modes use the hero gradient, primary gradient and spheres; the tiles,
 * thumbnails and nav ink have a `_DARK` twin (the mockups' DARK_CSS).
 */

/** Primary buttons, the active tab bubble, FABs: raised crimson, top-left → bottom-right. */
export const PRIMARY_GRADIENT = ['#F0455A', '#C8102E'] as const;

/** Hero/total cards (Sales today, Cash in hand…): violet, 145°. White text on it. */
export const HERO_GRADIENT = ['#E3263F', '#B8102C', '#7C0A20'] as const;

/** Frosted chips nested inside a hero card (white-on-violet). */
export const HERO_CHIP = {
  fill: 'rgba(255, 255, 255, 0.16)',
  border: 'rgba(255, 255, 255, 0.22)',
  text: '#FFFFFF',
  textMuted: 'rgba(255, 255, 255, 0.80)',
} as const;

/** Pastel stat tiles — cycle through these (dark navy text on all of them). */
export const PASTEL_TILES = [
  // Red & Gold: every light tile is the raised white-to-cream card (PastelTile
  // adds the gold ball and red sphere); five entries so `toneFor` still works.
  { from: '#FFFFFF', to: '#FFF4EC' },
  { from: '#FFFFFF', to: '#FFF4EC' },
  { from: '#FFFFFF', to: '#FFF4EC' },
  { from: '#FFFFFF', to: '#FFF4EC' },
  { from: '#FFFFFF', to: '#FFF4EC' },
] as const;

/** Dark mode's stat tiles: the same five hues, deep and muted (white text on all). */
export const PASTEL_TILES_DARK = [
  { from: '#164A33', to: '#0F3324' }, // mint
  { from: '#124650', to: '#0C3139' }, // aqua
  { from: '#5A3F12', to: '#3E2B0B' }, // amber
  { from: '#3A3175', to: '#28215A' }, // lilac
  { from: '#5A2453', to: '#3E173A' }, // pink
] as const;

/** The tile set for a mode. */
export function pastelTiles(isDark: boolean) {
  return isDark ? PASTEL_TILES_DARK : PASTEL_TILES;
}

/** Label/value ink on a stat tile: navy on pastel (light), white on the deep tiles (dark). */
export function tileInk(isDark: boolean): { text: string; muted: string } {
  return isDark ? { text: '#FFFFFF', muted: 'rgba(255, 255, 255, 0.62)' } : { text: '#2A0F14', muted: '#7A5A55' };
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
  saffron: ['#FFF8DC', '#FFD866', '#F0A818', '#A86400'], // gold (Figma "Switch Knob On")
  ruby: ['#FFFFFF', '#FF8A9A', '#E3263F', '#7C0A20'],
  mint: ['#F2FFF7', '#A8EBC4', '#3FBF7F', '#1E8C5A'],
  gold: ['#FFF0A8', '#FFC92E', '#E5A400', '#B37E00'],
} as const;

export type SphereTone = keyof typeof SPHERES;

/** Warm taupe for inactive bottom-tab icons/labels (light mode). */
export const NAV_INK = '#7A5A55';

/** Inactive bottom-tab icons/labels in dark mode. */
export const NAV_INK_DARK = '#8A8EB3';

/** The selected filter chip in dark mode: a violet pill (light uses midnight navy). */
export const VIOLET_CHIP_GRADIENT = ['#F0455A', '#A00D25'] as const;

/** Violet-tinted soft shadow for light-mode cards. */
export const SOFT_SHADOW = {
  shadowColor: '#7A0C22',
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.1,
  shadowRadius: 18,
  elevation: 3,
} as const;
