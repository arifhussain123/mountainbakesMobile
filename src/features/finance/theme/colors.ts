/**
 * financeApp.md Section 1.1 token table — a third, separate palette from
 * both `@/shared/theme` (Branch) and `@/theme` (Production's own rebuild), by
 * the same explicit per-module decision Production got. Finance's accent is
 * fixed — the spec never makes it a user setting the way
 * Production's does, so there is no `useAccentStore` equivalent here.
 */
export const colors = {
  bg: '#070B0C',
  bgGlowPurple: 'rgba(58,154,146,.12)',
  bgGlowTeal: 'rgba(58,154,146,.06)',
  text: '#F1F7F6',
  textSoft: '#C3D3D0',
  textMuted: '#8CA19E',
  textFaint: '#7F9491',
  textGhost: '#647572',
  // 2026 redesign: same teal as the shared theme; bands/legends retuned so they read on the
  // new white cards (light, the default) and still work on dark. Contrast: white on each band >= 4.8:1.
  accent: '#0B5D5A',
  onAccent: '#FFFFFF',
  income: '#34C38A',
  danger: '#FF5A5F',
  warning: '#F5B800',
  discrepancy: '#E2A35E',
  info: '#4B95A3',
  incomeHeader: '#0B5A4A',
  incomeBar: '#12A97D',
  incomeBarLegend: '#12A97D',
  receivedBar: '#9A92F2',
  expenseHeader: '#7A5C22',
  expenseBar: '#D8B26A',
  expenseBarLegend: '#D8B26A',
  navyCard: '#0E3B32',
  surface: 'rgba(255,255,255,.05)',
  surfaceBorder: 'rgba(255,255,255,.08)',
  divider: 'rgba(255,255,255,.06)',
} as const;

/** `color` must be a `#RRGGBB` hex literal — every token above already expressed as `rgba(...)` carries its own alpha and doesn't need this. */
export function tint(color: string, alpha: number): string {
  const hex = color.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
