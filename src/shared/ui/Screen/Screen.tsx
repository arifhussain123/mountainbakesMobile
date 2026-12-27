import { StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/shared/theme';
import { ScreenGlow } from './ScreenGlow';

export interface ScreenProps extends Omit<ViewProps, 'style'> {
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
  /** Styles the outer safe-area container (background, edge padding overrides). */
  style?: ViewProps['style'];
  /** Styles the content wrapper that holds `children` — use this to center/pad content. */
  contentStyle?: ViewProps['style'];
}

/**
 * The plain canvas every screen shares. A drop-in replacement for a plain `SafeAreaView` — same children
 * API, so existing screens adopt it without restructuring their layout.
 */
export function Screen({ edges, style, contentStyle, children, ...rest }: ScreenProps) {
  const theme = useAppTheme();

  return (
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: theme.colors.background }, style]} {...rest}>
      {theme.isDark ? <ScreenGlow /> : null}
      <View style={[styles.content, contentStyle]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
});
