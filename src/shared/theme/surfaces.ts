import type { ViewStyle } from 'react-native';
import type { ThemeColors } from './colors';

/** Just what these helpers read — avoids importing `Theme` from the provider (no cycle). */
interface ThemeLike {
  isDark: boolean;
  colors: ThemeColors;
}

/** Pale teal for the mockup's `card tint` / tinted inner box (light mode). */
export const TINT_FILL = '#EEF6F5';

/** Deep teal for selected chips and the current pager page (light mode). */
export const MIDNIGHT_FILL = '#0B5D5A';

/** Dark mode's tinted inset panel and its selected chip. */
export const TINT_FILL_DARK = '#1E2A27';
export const VIOLET_FILL = '#AEA7FE';

/**
 * The mockup's `card tint` / `background:T['tint']` pale teal inset panel in
 * light mode; in dark mode `darkFill` (default: the dark teal tint).
 */
export function tintFill(theme: ThemeLike, darkFill: string = TINT_FILL_DARK): string {
  return theme.isDark ? darkFill : TINT_FILL;
}

/** The selected-chip / active-page fill: deep teal (light), lavender (dark). Text on it: `midnightInk`. */
export function midnightFill(theme: ThemeLike): string {
  return theme.isDark ? VIOLET_FILL : MIDNIGHT_FILL;
}

/** Text on `midnightFill`. */
export function midnightInk(theme: ThemeLike): string {
  return theme.isDark ? '#07110E' : '#FFFFFF';
}

/** `card flat` — a Card without its lift, for rows in a list. */
export const FLAT_CARD: ViewStyle = { shadowOpacity: 0, elevation: 0 };

/** The soft lift under round icon buttons and pastel tiles (light mode). */
export const SOFT_LIFT: ViewStyle = { shadowColor: '#11211F', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 12, elevation: 3 };

/**
 * Dark mode's extra surface tiers — straight from the mockups' DARK_CSS
 * (`design UIandUX/redesign-2026/common.py`, build: `MB_THEME=dark python3
 * branch.py branch.html`). Light mode doesn't need these: its inputs, sheets
 * and bars are plain white/pale teal `ThemeColors` values.
 */
export const DARK_SURFACES = {
  /** `.input`, `.search`, `.stepper`, `.check`, `.photo` — a recessed well, darker than the card. */
  input: '#101716',
  /** Border of the checkbox / dashed photo box. */
  control: '#4A5C57',
  /** `.iconbtn`, `.btn.secondary` — one step lighter than the card. */
  raised: '#24302D',
  /** `.seg .on` — the raised option inside a segmented control. */
  segOn: '#A7FED9',
  /** `.sheet` — bottom sheets and pop-up panels. */
  sheet: '#111817',
  /** `.drawer` — the side menu panel. */
  drawer: '#0D1312',
  /** `.tabbar` — the bottom tab bar. */
  tabbar: '#18211F',
  /** `.footer` — sticky form footers. */
  footer: 'rgba(13, 19, 18, 0.95)',
  /** `berrySoft` — idle chart bars, `pill.brand`, the brand tooltip pill. */
  brandSoft: '#1D3A32',
  /** Ink on `brandSoft`. */
  brandInk: '#A7FED9',
  /** `primarySoft` — the avatar circle, `btn.soft`. */
  primarySoft: '#1B2B27',
  /** `.card.tint` — tinted inset card (gradient + border). */
  tintCard: ['#1B2B27', '#18211F'] as readonly [string, string],
  tintCardBorder: '#34433F',
  /** `.navi.on` — the active drawer row. */
  navOn: ['#A7FED9', '#7DF5C6'] as readonly [string, string],
  /** `.btn.dark` — the "dark" button. */
  darkButton: ['#A7FED9', '#7DF5C6'] as readonly [string, string],
} as const;

/** An input / search / stepper well: white (light), recessed dark (dark). */
export function inputFill(theme: ThemeLike): string {
  return theme.isDark ? DARK_SURFACES.input : theme.colors.cardFill;
}

/** Bottom sheets and pop-up panels: off-white (light), deep teal-black (dark). */
export function sheetFill(theme: ThemeLike): string {
  return theme.isDark ? DARK_SURFACES.sheet : '#F9FBFB';
}
