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
 * 2026 redesign — "lavender 3D" light theme (Figma file dTwAoYFfccfAV8o3fjwq9m;
 * generator + mockups in `design UIandUX/redesign-2026/`, tokens from its
 * common.py "v5 colour" block). Lavender canvas, white cards with a faint
 * violet border, midnight-navy text, violet accent for data series. The hero
 * gradient, pastel stat tiles and 3D shapes live in `design.ts`.
 */
const lightBase: BaseTokens = {
  background: '#F5F3FE',
  surface: '#FFFFFF',
  cardFill: '#FFFFFF',
  cardBorder: '#ECE8FB',
  text: '#171A35',
  textSecondary: '#5B6080',
  textMuted: '#5B6080',
  textFaint: '#8E92AD',
  textLabel: '#A9ACC4',
  border: '#E6E1FA',
  success: '#12A26B',
  warning: '#C27A0A',
  danger: '#E5484D',
  secondary: '#6C5CE7',
  info: '#3D7BFA',
  infoAlt: '#5B8DEF',
  violet: '#8E7CFF',
  orange: '#FF8A3D',
  lavender: '#C9BFF0',
  overlay: 'rgba(23, 26, 53, 0.45)',
};

/**
 * Midnight Violet (2026-12-16) — the dark theme, and the app's default look.
 * Same palette as the web ERP's dark theme (frontend/src/app/globals.css
 * `.dark`, from the Figma ERP file 5cjCYJZul139DiQeFqXtgN): indigo canvas,
 * navy-violet cards with a violet hairline, lavender-white text, violet
 * primary (#8255F6). Replaced the 2026-11 midnight-navy dark (#0E0F1F / #1A1B33).
 */
const darkBase: BaseTokens = {
  background: '#0D0B26',
  surface: '#17143D',
  cardFill: '#17143D',
  cardBorder: '#2B2660',
  text: '#F1EEFF',
  textSecondary: '#A49FCB',
  textMuted: '#A49FCB',
  textFaint: '#857FB5',
  textLabel: '#6C669C',
  border: '#2B2660',
  success: '#3DD68C',
  warning: '#F5B544',
  danger: '#FF6B7A',
  secondary: '#A78BFA',
  info: '#7AA5FF',
  infoAlt: '#608CFF',
  violet: '#C4B5FD',
  orange: '#FF8A5C',
  lavender: '#C9BFF0',
  overlay: 'rgba(5, 3, 26, 0.66)',
};

/**
 * The default accent in dark mode: Midnight Violet's violet, not saffron
 * (the web does the same with `.dark[data-accent='orange']`). An accent the
 * user picked themselves keeps its own colour in both modes.
 */
// #8255F6, not the web's #8457F7: the same violet to the eye, but white on it clears 4.5:1 (4.59).
export const DARK_DEFAULT_ACCENT = { hex: '#8255F6', pressedHex: '#6D3FE6', onAccentText: '#FFFFFF' } as const;

export type ThemeMode = 'light' | 'dark';

/** Merges the mode's fixed base palette with the chosen accent's primary/primaryPressed/primaryText (the default accent is violet in dark — see `DARK_DEFAULT_ACCENT`). The one function every theme in this app is built from. */
export function buildColors(mode: ThemeMode, accent: AccentId): ThemeColors {
  const base = mode === 'dark' ? darkBase : lightBase;
  const a = mode === 'dark' && accent === 'orange' ? DARK_DEFAULT_ACCENT : ACCENTS[accent];
  return { ...base, primary: a.hex, primaryPressed: a.pressedHex, primaryText: a.onAccentText };
}

/** Default-accent (orange) palettes — kept for any call site that still wants a fixed theme object rather than going through `useTheme()`/`buildColors`. */
export const lightColors: ThemeColors = buildColors('light', 'orange');
export const darkColors: ThemeColors = buildColors('dark', 'orange');

/**
 * Several Hero cards (Dashboard/Branch Closing/Daily Sale Record/Sales) nest
 * a small dark "chip" tile INSIDE their accent-colored hero background —
 * `mountainbakesBranch.html`'s own design, a fixed near-black fill regardless
 * of theme mode or accent (it's a contrast device against the hero's own
 * background, not a themed surface). Before light mode existed, those tiles'
 * own text safely read `theme.colors.text`/`textSecondary`, because dark
 * mode's `text` tokens are light-on-dark already — the same code would have
 * put light-mode's DARK `text` token on this same dark fill, illegible. These
 * three values are what that text actually needs: fixed, light, independent
 * of `mode` — not a 4th mode-driven tier.
 */
export const ON_DARK_CHIP = {
  // 2026 redesign: frosted white instead of a near-black chip — heroes are now a violet
  // gradient (light) or the flat accent (dark), and white-on-frosted reads on both.
  fill: 'rgba(255, 255, 255, 0.16)',
  text: '#FFFFFF',
  textMuted: 'rgba(255, 255, 255, 0.80)',
} as const;
