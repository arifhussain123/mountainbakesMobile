import { StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { primaryGradient, useAppTheme } from '@/shared/theme';

export interface AccentFillProps {
  borderRadius: number;
}

/**
 * The default accent's gradient, laid behind a primary button's content:
 * saffron (#FF8A3D → #F2542D) in light, Midnight Violet in dark. Only for the
 * default accent — any other accent keeps the parent's flat `theme.colors.primary`
 * fill, so this renders nothing.
 */
export function AccentFill({ borderRadius }: AccentFillProps) {
  const theme = useAppTheme();
  if (theme.accent !== 'orange') return null;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[...primaryGradient(theme.isDark)]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius }]}
    />
  );
}

/** The soft glow under a primary button. Call sites set `shadowColor: theme.colors.primary` after it, so it follows the accent and mode. */
export const ACCENT_GLOW = {
  shadowColor: '#F2542D',
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.32,
  shadowRadius: 14,
  elevation: 6,
} as const;
