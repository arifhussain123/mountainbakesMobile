import { StyleSheet, View, type ViewProps } from 'react-native';
import { useAppTheme } from '@/shared/theme';
import { GlowBloom } from '../GlowBloom';

export interface CardProps extends ViewProps {}

/**
 * The one card chrome every section uses — the translucent "glass card" from
 * the design files (`rgba(255,255,255,.05)` fill, `rgba(255,255,255,.08)`
 * border, radius 16), not a flat solid surface. It reads correctly whether or
 * not the screen behind it has `Screen`'s gradient glow.
 *
 * Dark mode (Midnight Violet): a glowing panel, like the web's cards and the
 * Figma "Panel Art": a violet bloom top-right, a faint pink one bottom-left and
 * a gradient edge, all drawn by `GlowBloom`, plus a soft violet halo. The
 * border keeps its width (so nothing moves) but turns transparent, because the
 * glow layer draws the edge; a caller's own `borderColor` still wins.
 */
export function Card({ style, children, ...rest }: CardProps) {
  const theme = useAppTheme();
  const flat = StyleSheet.flatten(style) ?? {};
  const radius = typeof flat.borderRadius === 'number' ? flat.borderRadius : theme.radii.lg;
  const borderWidth = typeof flat.borderWidth === 'number' ? flat.borderWidth : 1;
  return (
    <View
      style={[
        styles.base,
        theme.cardShadow,
        theme.isDark && styles.haloDark,
        {
          backgroundColor: theme.colors.cardFill,
          // radii.lg is 22 since the 2026 redesign (white cards, faint violet border, soft violet lift).
          borderRadius: theme.radii.lg,
          borderColor: theme.isDark ? 'transparent' : theme.colors.cardBorder,
          padding: theme.spacing.lg,
        },
        style,
      ]}
      {...rest}>
      {theme.isDark ? <GlowBloom variant="panel" radius={radius} inset={borderWidth} /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 1 },
  haloDark: { shadowColor: '#7C4DFF', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20 },
});
