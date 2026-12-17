import { StyleSheet, View, type ViewProps } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { pastelTiles, useAppTheme, type PastelTone } from '@/shared/theme';
import { Sphere3D } from '../Sphere3D';

export interface PastelTileProps extends ViewProps {
  tone: PastelTone;
  /** Render a plain View with the caller's own style instead (e.g. a solid-accent highlight tile). */
  off?: boolean;
}

/** Navy-on-pastel text colours for a tile's label/sub-line (light mode). Dark tiles: `tileInk(true)`. */
export const PASTEL_INK = { text: '#2A0F14', muted: '#7A5A55' } as const;

/**
 * A stat tile. Light (Red & Gold): the raised white-to-cream card with a warm
 * hairline and the Figma card art: a small gold ball and a ruby sphere peeking
 * in at the bottom-right. Dark keeps the deep tones (`PASTEL_TILES_DARK`).
 * Text inside should use `tileInk(theme.isDark)`.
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
  const t = pastelTiles(theme.isDark)[tone];
  if (!theme.isDark) {
    // Android draws the elevation lift outside the clip; iOS drops it (overflow
    // hidden keeps the ruby sphere inside the rounded corner).
    return (
      <LinearGradient colors={[t.from, t.to]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[{ borderRadius: 20 }, style, styles.face]} {...rest}>
        <Sphere3D size={11} style={{ right: 40, bottom: 7 }} />
        <Sphere3D size={44} tone="ruby" style={{ right: -20, bottom: -20 }} />
        {children}
      </LinearGradient>
    );
  }
  return (
    <LinearGradient colors={[t.from, t.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 20 }, style, { borderWidth: 0 }]} {...rest}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  // Figma "Card": a warm hairline and a soft wine-tinted lift.
  face: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3E0D5',
    shadowColor: '#7A0C22',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 3,
  },
});
