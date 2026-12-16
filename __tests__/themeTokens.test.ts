/**
 * @format
 */
import { buildColors, DARK_DEFAULT_ACCENT, darkColors, lightColors } from '@/shared/theme/colors';
import { ACCENT_LIST, ACCENTS, type AccentId } from '@/shared/theme/accents';

const ACCENT_IDS: AccentId[] = ['orange', 'blue', 'green', 'purple', 'rose'];

describe('buildColors', () => {
  it.each(ACCENT_IDS)('sets primary/primaryPressed/primaryText from the %s accent definition, in both modes', (id) => {
    for (const mode of ['light', 'dark'] as const) {
      // The default accent is Midnight Violet's violet in dark mode; every other case is the accent's own.
      const def = mode === 'dark' && id === 'orange' ? DARK_DEFAULT_ACCENT : ACCENTS[id];
      const colors = buildColors(mode, id);
      expect(colors.primary).toBe(def.hex);
      expect(colors.primaryPressed).toBe(def.pressedHex);
      expect(colors.primaryText).toBe(def.onAccentText);
    }
  });

  it('never changes a non-accent (data/chart) token when the accent changes — charts must mean the same thing in every accent', () => {
    const base = buildColors('dark', 'orange');
    for (const id of ACCENT_IDS) {
      const colors = buildColors('dark', id);
      expect(colors.secondary).toBe(base.secondary);
      expect(colors.info).toBe(base.info);
      expect(colors.infoAlt).toBe(base.infoAlt);
      expect(colors.violet).toBe(base.violet);
      expect(colors.orange).toBe(base.orange);
      expect(colors.lavender).toBe(base.lavender);
      expect(colors.success).toBe(base.success);
      expect(colors.warning).toBe(base.warning);
      expect(colors.danger).toBe(base.danger);
    }
  });

  it('never changes background/surface/text/border tokens when only the accent changes, within one mode', () => {
    for (const mode of ['light', 'dark'] as const) {
      const base = buildColors(mode, 'orange');
      for (const id of ACCENT_IDS) {
        const colors = buildColors(mode, id);
        expect(colors.background).toBe(base.background);
        expect(colors.surface).toBe(base.surface);
        expect(colors.text).toBe(base.text);
        expect(colors.textSecondary).toBe(base.textSecondary);
        expect(colors.border).toBe(base.border);
      }
    }
  });

  it('light and dark modes have different background/text/surface tokens (not just different accents)', () => {
    const light = buildColors('light', 'orange');
    const dark = buildColors('dark', 'orange');
    expect(light.background).not.toBe(dark.background);
    expect(light.text).not.toBe(dark.text);
    expect(light.surface).not.toBe(dark.surface);
  });

  it('dark mode is Midnight Violet (same tokens as the web ERP\'s dark theme)', () => {
    const dark = buildColors('dark', 'orange');
    expect(dark.background).toBe('#0D0B26');
    expect(dark.surface).toBe('#17143D');
    expect(dark.cardBorder).toBe('#2B2660');
    expect(dark.text).toBe('#F1EEFF');
    expect(dark.primary).toBe('#8255F6');
  });

  it('a picked accent keeps its own colour in dark mode (only the default turns violet)', () => {
    expect(buildColors('dark', 'blue').primary).toBe(ACCENTS.blue.hex);
    expect(buildColors('light', 'orange').primary).toBe(ACCENTS.orange.hex);
  });

  it('light mode is the 2026 redesign\'s lavender theme (same tokens as the web\'s phone view)', () => {
    const light = buildColors('light', 'orange');
    expect(light.background).toBe('#F5F3FE');
    expect(light.text).toBe('#171A35');
    expect(light.border).toBe('#E6E1FA');
  });
});

describe('lightColors / darkColors (orange-default fixed exports)', () => {
  it('are the orange-accent build for their respective mode', () => {
    expect(lightColors).toEqual(buildColors('light', 'orange'));
    expect(darkColors).toEqual(buildColors('dark', 'orange'));
  });
});

describe('ACCENT_LIST', () => {
  it('has exactly the 5 accents the web offers, in the web\'s own order', () => {
    expect(ACCENT_LIST.map((a) => a.id)).toEqual(['orange', 'blue', 'green', 'purple', 'rose']);
  });

  // Orange is the 2026 redesign's saffron with WHITE text (as designed) — 3.45:1, which clears
  // WCAG AA for large/bold text and UI components (3:1) but not body text. It is only used on bold
  // button/badge labels. Every other accent still has to clear full AA.
  it('every accent\'s onAccentText clears WCAG AA (>=4.5:1; orange >=3:1) contrast against its own hex', () => {
    const luminance = (hex: string): number => {
      const n = parseInt(hex.replace('#', ''), 16);
      const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (h1: string, h2: string): number => {
      const l1 = luminance(h1);
      const l2 = luminance(h2);
      const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
      return (hi + 0.05) / (lo + 0.05);
    };
    for (const def of ACCENT_LIST) {
      expect(contrast(def.hex, def.onAccentText)).toBeGreaterThanOrEqual(def.id === 'orange' ? 3 : 4.5);
    }
    expect(contrast(DARK_DEFAULT_ACCENT.hex, DARK_DEFAULT_ACCENT.onAccentText)).toBeGreaterThanOrEqual(4.5);
  });
});
