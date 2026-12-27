import { StyleSheet, View, type ViewProps } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useAppTheme } from '@/shared/theme';
import { HERO_CHIP, HERO_GRADIENT } from '@/shared/theme/design';

export type HeroSurfaceProps = ViewProps;

/** The hero/total card: the deep teal gradient, the same in light and dark. Text on it is white (`HERO_CHIP` for nested tiles). */
export function HeroSurface({ style, children, ...rest }: HeroSurfaceProps) {
  const theme = useAppTheme();
  const radius = 20;

  const { outer, inner } = splitStyle(style);
  return (
    <View style={[styles.shadow, theme.isDark && styles.shadowDark, { borderRadius: radius }, outer]} {...rest}>
      <LinearGradient
        colors={[...HERO_GRADIENT]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.clip, { borderRadius: radius, padding: theme.spacing.lg }, inner]}>
        {children}
      </LinearGradient>
    </View>
  );
}

/** Text colours for content on a hero: white on the teal gradient, in both modes. */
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
    shadowColor: '#084744',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 3,
  },
  shadowDark: { shadowColor: '#000000', shadowOpacity: 0.45 },
  clip: { overflow: 'hidden' },
});
