import { StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { PRIMARY_GRADIENT, useAppTheme } from '@/shared/theme';

export interface AccentFillProps {
  borderRadius: number;
}

/**
 * The 2026 redesign's teal gradient (#12807A → #0B5D5A), laid behind a
 * primary button's content, in light and dark. Only for the default teal
 * accent — any other accent keeps the parent's flat `theme.colors.primary`
 * fill, so this renders nothing.
 */
export function AccentFill({ borderRadius }: AccentFillProps) {
  const theme = useAppTheme();
  if (theme.accent !== 'orange') return null;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[...PRIMARY_GRADIENT]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius }]}
    />
  );
}

/** The soft shadow under a primary button. */
export const ACCENT_GLOW = {
  shadowColor: '#0B5D5A',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.18,
  shadowRadius: 8,
  elevation: 2,
} as const;
