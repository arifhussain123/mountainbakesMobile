import { StyleSheet, View, type ViewProps } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useAppTheme } from '@/shared/theme';
import { HERO_CHIP, HERO_GRADIENT, HERO_GRADIENT_DARK } from '@/shared/theme/design';
import { GlowBloom } from '../GlowBloom';
import { Sphere3D } from '../Sphere3D';

export interface HeroSurfaceProps extends ViewProps {
  /** Hide the decorative 3D balls (e.g. a very short hero). */
  plain?: boolean;
}

/**
 * The 2026 redesign's hero/total card: violet gradient, a glossy saffron
 * sphere peeking out of the top-right corner and a small lilac ball at the
 * bottom-right. Text on it is white (`HERO_CHIP` for nested tiles).
 *
 * Dark mode (Midnight Violet) is the brighter "featured" violet from the
 * Figma file and the web's `mb-hero`: the spheres give way to a white bloom
 * top-right, a pink one bottom-left and a gradient edge (`GlowBloom`), with a
 * violet glow under the card.
 */
export function HeroSurface({ plain, style, children, ...rest }: HeroSurfaceProps) {
  const theme = useAppTheme();
  const radius = 28;

  const { outer, inner } = splitStyle(style);
  return (
    <View style={[styles.shadow, theme.isDark && styles.shadowDark, { borderRadius: radius }, outer]} {...rest}>
      <LinearGradient
        colors={[...(theme.isDark ? HERO_GRADIENT_DARK : HERO_GRADIENT)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.clip, { borderRadius: radius, padding: theme.spacing.lg }, inner]}>
        {theme.isDark ? (
          <GlowBloom variant="hero" radius={radius} />
        ) : plain ? null : (
          <>
            <Sphere3D size={118} tone="saffron" style={{ right: -38, top: -44 }} />
            <Sphere3D size={40} tone="lilac" style={{ right: -10, bottom: -12 }} />
          </>
        )}
        {children}
      </LinearGradient>
    </View>
  );
}

/** Text colours for content on a hero: white on the violet gradient, in both modes. */
export function useHeroInk(): { ink: string; muted: string } {
  return { ink: HERO_CHIP.text, muted: HERO_CHIP.textMuted };
}

/**
 * Callers style a hero like a plain View. Padding and child layout (gap, direction,
 * alignment) belong on the inner gradient that holds the children; size, margins and
 * position stay on the outer shadow wrapper. A background colour is ignored (the
 * gradient is the background).
 */
const INNER_KEYS = new Set([
  'padding', 'paddingHorizontal', 'paddingVertical', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight',
  'paddingStart', 'paddingEnd', 'gap', 'rowGap', 'columnGap', 'flexDirection', 'flexWrap', 'alignItems', 'justifyContent', 'alignContent',
]);

function splitStyle(style: ViewProps['style']) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) {
    if (k === 'backgroundColor' || v == null) continue;
    (INNER_KEYS.has(k) ? inner : outer)[k] = v;
  }
  return { outer, inner };
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#5B48D8',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.32,
    shadowRadius: 22,
    elevation: 8,
  },
  shadowDark: { shadowColor: '#6D3FF0', shadowOpacity: 0.55, shadowRadius: 24 },
  clip: { overflow: 'hidden' },
});
