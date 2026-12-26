/**
 * The gradients, stat tiles and shadows that don't fit `ThemeColors`' flat-token
 * shape. Source: the ERP Figma file's Branch section (deep teal and champagne),
 * the same values as the website.
 */

/** Primary buttons, the active tab and FABs, top-left → bottom-right. */
export const PRIMARY_GRADIENT = ['#12807A', '#0B5D5A'] as const;

/** Hero/total cards (Sales today, Cash in hand…): deep teal, 145°. White text on it. */
export const HERO_GRADIENT = ['#12807A', '#0D6965', '#084F4C'] as const;

/** The highlight colour on a teal hero (discounts, difference), and expense bars. */
export const CHAMPAGNE = '#E2C382';
export const CHAMPAGNE_GRADIENT = ['#E2C382', '#D8B26A'] as const;

/** Horizontal share bars, left → right. */
export const BAR_GRADIENT = ['#0E6B66', '#4AA9A1'] as const;
/** Upright bars that are not selected, top → bottom. */
export const TINT_BAR_GRADIENT = ['#B9DEDA', '#A0D0CA'] as const;

/** Frosted chips nested inside a hero card (white-on-violet). */
export const HERO_CHIP = {
  fill: 'rgba(255, 255, 255, 0.16)',
  border: 'rgba(255, 255, 255, 0.22)',
  text: '#FFFFFF',
  textMuted: 'rgba(255, 255, 255, 0.80)',
} as const;

/** Stat tiles: plain white cards. Five entries so `toneFor` still works. */
export const PASTEL_TILES = [
  { from: '#FFFFFF', to: '#FFFFFF' },
  { from: '#FFFFFF', to: '#FFFFFF' },
  { from: '#FFFFFF', to: '#FFFFFF' },
  { from: '#FFFFFF', to: '#FFFFFF' },
  { from: '#FFFFFF', to: '#FFFFFF' },
] as const;

/** Dark mode's stat tiles: the plain dark card. */
export const PASTEL_TILES_DARK = [
  { from: '#10201E', to: '#10201E' },
  { from: '#10201E', to: '#10201E' },
  { from: '#10201E', to: '#10201E' },
  { from: '#10201E', to: '#10201E' },
  { from: '#10201E', to: '#10201E' },
] as const;

/** The tile set for a mode. */
export function pastelTiles(isDark: boolean) {
  return isDark ? PASTEL_TILES_DARK : PASTEL_TILES;
}

/** Label/value ink on a stat tile. */
export function tileInk(isDark: boolean): { text: string; muted: string } {
  return isDark ? { text: '#E9F3F1', muted: '#A9BDBA' } : { text: '#11211F', muted: '#556664' };
}

export type PastelTone = 0 | 1 | 2 | 3 | 4;

/** A stable tone for a label, so the same stat always gets the same colour. */
export function toneFor(key: string): PastelTone {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) | 0;
  return (Math.abs(h) % PASTEL_TILES.length) as PastelTone;
}

/** Inactive bottom-tab icons/labels (light mode). */
export const NAV_INK = '#556664';

/** Inactive bottom-tab icons/labels in dark mode. */
export const NAV_INK_DARK = '#8CA19E';

/** The selected filter chip in dark mode. */
export const VIOLET_CHIP_GRADIENT = ['#1C8C84', '#0B5D5A'] as const;

/** Soft shadow for light-mode cards. */
export const SOFT_SHADOW = {
  shadowColor: '#11211F',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.05,
  shadowRadius: 12,
  elevation: 1,
} as const;
