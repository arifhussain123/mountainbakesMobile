import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/shared/theme';

export type PillKind = 'neutral' | 'warn' | 'ok' | 'bad' | 'brand' | 'berry';

export interface PillProps {
  label: string;
  kind?: PillKind;
}

/** The redesign's plain `pill()` (no status dot): a 24pt soft-tinted tag — a category, "Due 12 Oct", "Rs. 20 over". Use `StatusBadge` for statuses. */
export function Pill({ label, kind = 'neutral' }: PillProps) {
  const theme = useAppTheme();
  const ink: Record<PillKind, string> = {
    neutral: theme.colors.textSecondary,
    warn: theme.colors.warning,
    ok: theme.colors.success,
    bad: theme.colors.danger,
    brand: theme.isDark ? '#C9BEFF' : '#D01131',
    berry: theme.isDark ? theme.colors.violet : '#6C5CE7',
  };
  const lightFill: Record<PillKind, string> = {
    neutral: '#F8F2EE',
    warn: '#FFF3DC',
    ok: '#E1F7EE',
    bad: '#FDE8E8',
    brand: '#FCF3EE',
    berry: '#EEEBFD',
  };
  const color = ink[kind];
  return (
    <View style={[styles.pill, { backgroundColor: theme.isDark ? `${color}1F` : lightFill[kind] }]}>
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { height: 24, paddingHorizontal: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  text: { fontSize: 11, fontWeight: '600' },
});
