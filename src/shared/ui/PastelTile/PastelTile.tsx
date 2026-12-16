import { StyleSheet, View, type ViewProps } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { pastelTiles, TILE_GLOW_DARK, useAppTheme, type PastelTone } from '@/shared/theme';
import { GlowBloom } from '../GlowBloom';

export interface PastelTileProps extends ViewProps {
  tone: PastelTone;
  /** Render a plain View with the caller's own style instead (e.g. a solid-accent highlight tile). */
  off?: boolean;
}

/** Navy-on-pastel text colours for a tile's label/sub-line (light mode). Dark tiles: `tileInk(true)`. */
export const PASTEL_INK = { text: '#171A35', muted: 'rgba(23, 26, 53, 0.62)' } as const;

/**
 * A 2026-redesign stat tile: a pastel gradient (mint / aqua / amber / lilac /
 * pink) with no border. Dark mode (Midnight Violet) draws every tone as the
 * same glowing tile instead (Figma Theme/Card Glow, the web's `mb-tile`): a
 * navy-to-violet gradient with a violet bloom and a gradient edge
 * (`GlowBloom`). Text inside should use `tileInk(theme.isDark)`.
 */
export function PastelTile({ tone, off, style, children, ...rest }: PastelTileProps) {
  const theme = useAppTheme();
  if (off) {
    return (
      <View style={style} {...rest}>
        {children}
      </View>
    );
  }
  if (theme.isDark) {
    const flat = StyleSheet.flatten(style) ?? {};
    const radius = typeof flat.borderRadius === 'number' ? flat.borderRadius : 20;
    return (
      <LinearGradient
        colors={[...TILE_GLOW_DARK]}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[{ borderRadius: 20 }, style, { borderWidth: 0 }]}
        {...rest}>
        <GlowBloom variant="tile" radius={radius} />
        {children}
      </LinearGradient>
    );
  }
  const t = pastelTiles(theme.isDark)[tone];
  return (
    <LinearGradient colors={[t.from, t.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 20 }, style, { borderWidth: 0 }]} {...rest}>
      {children}
    </LinearGradient>
  );
}
