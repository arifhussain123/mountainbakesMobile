import { StyleSheet, View, type ViewProps } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { HERO_GRADIENT, pastelTiles, useAppTheme, type PastelTone } from '@/shared/theme';

export interface PastelTileProps extends ViewProps {
  tone: PastelTone;
  /** Render a plain View with the caller's own style instead (e.g. a solid-accent highlight tile). */
  off?: boolean;
  /** The one leading figure of a group: teal, with white text (`HERO_CHIP`) inside. */
  strong?: boolean;
}

/** Text colours for a tile's label/sub-line (light mode). Dark tiles: `tileInk(true)`. */
export const PASTEL_INK = { text: '#11211F', muted: '#556664' } as const;

/** A stat tile: a flat card with a thin hairline. Text inside should use `tileInk(theme.isDark)`. */
export function PastelTile({ tone, off, strong, style, children, ...rest }: PastelTileProps) {
  const theme = useAppTheme();
  if (off) {
    return (
      <View style={style} {...rest}>
        {children}
      </View>
    );
  }
  const t = pastelTiles(theme.isDark)[tone];
  const faceBorder = theme.isDark ? theme.colors.cardBorder : '#E1E9E8';
  if (strong) {
    return (
      <LinearGradient colors={[...HERO_GRADIENT]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.base, style]} {...rest}>
        {children}
      </LinearGradient>
    );
  }
  return (
    <View style={[styles.base, style, styles.face, { backgroundColor: t.from, borderColor: faceBorder }]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: 20 },
  face: { borderWidth: 1, shadowColor: '#11211F', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 1 },
});
