import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useAppTheme } from '@/shared/theme';
import { Icon, type IconName } from '../Icon';

/** Quiet teal tints, with one champagne, so neighbouring rows differ. */
const THUMBS = [
  ['#E4F1EF', '#D3E9E6'],
  ['#D9ECEA', '#C3E0DC'],
  ['#FBF3E1', '#F3E3C0'],
  ['#E0EEF2', '#CDE1E7'],
  ['#EDF3F2', '#DDE8E6'],
] as const;

/** Dark mode: the same cycle, deep. */
const THUMBS_DARK = [
  ['#17403C', '#12322F'],
  ['#1B4A46', '#153A37'],
  ['#4A3B1C', '#392D15'],
  ['#1B424B', '#15343B'],
  ['#213532', '#1A2A28'],
] as const;

export interface ListThumbProps {
  /** Initials ("CP") — or pass `icon`. */
  text?: string;
  icon?: IconName;
  /** Row index; picks the pastel so consecutive rows alternate colours. */
  index?: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** A 44pt rounded-square list thumbnail: soft tint with initials or an icon. */
export function ListThumb({ text, icon, index = 0, size = 44, style }: ListThumbProps) {
  const theme = useAppTheme();
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.34) };
  const ink = theme.isDark ? theme.colors.text : '#084744';
  const content = icon ? (
    <Icon name={icon} size={Math.round(size * 0.45)} color={ink} />
  ) : (
    <Text style={[styles.text, { color: ink }]} numberOfLines={1}>
      {text}
    </Text>
  );
  const set = theme.isDark ? THUMBS_DARK : THUMBS;
  const c = set[Math.abs(index) % set.length];
  return (
    <LinearGradient colors={[c[0], c[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.base, theme.isDark ? styles.liftDark : styles.lift, box, style]}>
      {content}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  lift: { shadowColor: '#11211F', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 },
  liftDark: { shadowColor: '#000000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 2 },
  text: { fontSize: 14, fontWeight: '600' },
});
