import { ACCENTS, type AccentId } from './accents';

export interface ThemeColors {
  background: string;
  /** Solid card fallback — prefer `cardFill`/`cardBorder` for the translucent glass-card look. */
  surface: string;
  /** Translucent card fill over the background glow — `rgba(255,255,255,.05)` in the design files. */
  cardFill: string;
  /** Translucent card border — `rgba(255,255,255,.08)` in the design files. */
  cardBorder: string;
  /** Accent-driven — see `accents.ts`. The only tokens that change when the user picks a different accent. */
  primary: string;
  primaryText: string;
  /** Darker accent for a pressed pill-button state. */
  primaryPressed: string;
  text: string;
  /**
   * `#A39A92` (dark) — the existing one-tier-down text color, used everywhere
   * already built (subtitles, helper text, captions). Left AS IS rather than
   * remapped to the design files' own `secondary` (`#CFC6BE`) tier, so no
   * existing screen's text shifts tone from this rename alone.
   */
  textSecondary: string;
  /** Alias of `textSecondary` — same value, named for the design files' own "muted" tier. */
  textMuted: string;
  /** One tier dimmer than `textSecondary`/`textMuted` (ids, timestamps). */
  textFaint: string;
  /** The dimmest label text (section eyebrows, screen numbers). */
  textLabel: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
  /** Chart/series purple — secondary data series (e.g. Easypaisa vs Cash). Accent-independent — see `accents.ts`'s header note. */
  secondary: string;
  /** Informational banners/badges, distinct from `primary`. */
  info: string;
  /** Second info/blue series color used alongside `info` in multi-series charts. */
  infoAlt: string;
  violet: string;
  orange: string;
  /** Light lavender — distinct from `secondary`'s chart purple; the Stock grid's "Previous" tile dot. */
  lavender: string;
  overlay: string;
}

/** Everything EXCEPT the three accent-driven tokens — see `buildColors`. */
type BaseTokens = Omit<ThemeColors, 'primary' | 'primaryText' | 'primaryPressed'>;

/**
 * Deep teal and champagne (2026-12-26; the ERP Figma file, Branch section, same
 * tokens as the website): a cool off-white canvas, flat white cards with a thin
 * hairline, near-black green text, one deep teal accent. Gradients live in
 * `design.ts`.
 */
const lightBase: BaseTokens = {
  background: '#F5F8F8',
  surface: '#FFFFFF',
  cardFill: '#FFFFFF',
  cardBorder: '#E1E9E8',
  text: '#11211F',
  textSecondary: '#556664',
  textMuted: '#556664',
  textFaint: '#647572',
  textLabel: '#8FA09E',
  border: '#E1E9E8',
  success: '#0A6B4A',
  warning: '#8A5A00',
  danger: '#B42332',
  secondary: '#084744',
  info: '#1F6470',
  infoAlt: '#3A9A92',
  violet: '#0B5D5A',
  orange: '#D8B26A',
  lavender: '#A3D3CD',
  overlay: 'rgba(17, 33, 31, 0.45)',
};

/** "Night Mint" (2026-12-28, Figma page 228:105), the app's default look: near-black, green-grey cards, bright mint. */
const darkBase: BaseTokens = {
  background: '#070B0C',
  surface: '#18211F',
  cardFill: '#18211F',
  cardBorder: '#26322F',
  text: '#FFFFFF',
  textSecondary: '#A9B8B4',
  textMuted: '#A9B8B4',
  textFaint: '#8D9D98',
  textLabel: '#7F908B',
  border: '#34433F',
  success: '#12E2A3',
  warning: '#FFD479',
  danger: '#FF8A80',
  secondary: '#AEA7FE',
  info: '#7DD0FF',
  infoAlt: '#7DD0FF',
  violet: '#AEA7FE',
  orange: '#FFD479',
  lavender: '#AEA7FE',
  overlay: 'rgba(0, 0, 0, 0.68)',
};

export type ThemeMode = 'light' | 'dark';

/** Merges the mode's fixed base palette with the chosen accent's primary/primaryPressed/primaryText. The one function every theme in this app is built from. */
export function buildColors(mode: ThemeMode, accent: AccentId): ThemeColors {
  const base = mode === 'dark' ? darkBase : lightBase;
  const a = ACCENTS[accent];
  const dark = mode === 'dark' ? a.dark : undefined;
  return { ...base, primary: dark?.hex ?? a.hex, primaryPressed: dark?.pressedHex ?? a.pressedHex, primaryText: dark?.onAccentText ?? a.onAccentText };
}

/** Default-accent (orange) palettes — kept for any call site that still wants a fixed theme object rather than going through `useTheme()`/`buildColors`. */
export const lightColors: ThemeColors = buildColors('light', 'orange');
export const darkColors: ThemeColors = buildColors('dark', 'orange');

/** A tile nested inside a hero card. The hero is light mint in both modes, so its text is always dark. */
export const ON_DARK_CHIP = {
  fill: 'rgba(7, 17, 14, 0.08)',
  text: '#07110E',
  textMuted: 'rgba(7, 17, 14, 0.72)',
} as const;
