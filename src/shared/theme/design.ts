/**
 * The gradients, stat tiles and shadows that don't fit `ThemeColors`' flat-token
 * shape. Source: the ERP Figma file, page "Mobile App – Night Mint".
 */

/** Text and icons on a mint surface. */
export const MINT_INK = '#07110E';

/** Primary buttons and FABs, top-left → bottom-right. Text on it: `colors.primaryText`. */
const PRIMARY_GRADIENT_LIGHT = ['#12807A', '#0B5D5A'] as const;
const PRIMARY_GRADIENT_DARK = ['#A7FED9', '#7DF5C6'] as const;
export function primaryGradient(isDark: boolean): string[] {
  return [...(isDark ? PRIMARY_GRADIENT_DARK : PRIMARY_GRADIENT_LIGHT)];
}

/** Hero/total cards (Sales today, Cash in hand…): bright mint fading to near-white, in both modes. `MINT_INK` text on it. */
export const HERO_GRADIENT = ['#A7FED9', '#CFFFEB', '#F2FFF9'] as const;

/** The highlight colour on a mint hero (discounts, difference). */
export const HERO_HIGHLIGHT = '#8A1F2A';

/** Expense bars. */
export const CHAMPAGNE = '#E2C382';
export const CHAMPAGNE_GRADIENT = ['#E2C382', '#D8B26A'] as const;

/** Horizontal share bars, left → right. */
export const BAR_GRADIENT = ['#12E2A3', '#A7FED9'] as const;
/** Upright bars that are not selected, top → bottom. */
export const TINT_BAR_GRADIENT = ['#B9DEDA', '#A0D0CA'] as const;

/** Frosted chips nested inside a hero card (dark text). */
export const HERO_CHIP = {
  fill: 'rgba(7, 17, 14, 0.08)',
  border: 'rgba(7, 17, 14, 0.14)',
  text: '#07110E',
  textMuted: 'rgba(7, 17, 14, 0.72)',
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
  { from: '#18211F', to: '#18211F' },
  { from: '#18211F', to: '#18211F' },
  { from: '#18211F', to: '#18211F' },
  { from: '#18211F', to: '#18211F' },
  { from: '#18211F', to: '#18211F' },
] as const;

/** The tile set for a mode. */
export function pastelTiles(isDark: boolean) {
  return isDark ? PASTEL_TILES_DARK : PASTEL_TILES;
}

/** Label/value ink on a stat tile. */
export function tileInk(isDark: boolean): { text: string; muted: string } {
  return isDark ? { text: '#FFFFFF', muted: '#A9B8B4' } : { text: '#11211F', muted: '#556664' };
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
export const NAV_INK_DARK = '#A9B8B4';

/** The selected filter chip in dark mode. */
export const VIOLET_CHIP_GRADIENT = ['#BDB7FF', '#AEA7FE'] as const;

/** Soft shadow for light-mode cards. */
export const SOFT_SHADOW = {
  shadowColor: '#11211F',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.05,
  shadowRadius: 12,
  elevation: 1,
} as const;
