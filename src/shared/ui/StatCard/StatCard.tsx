import { StyleSheet, Text } from 'react-native';
import { tileInk, toneFor, useAppTheme, type PastelTone } from '@/shared/theme';
import { PastelTile } from '../PastelTile';

export interface StatCardProps {
  label: string;
  value: string;
  valueColor?: string;
  /** Tile colour. Defaults to a stable colour picked from `label`. */
  tone?: PastelTone;
}

/** A compact stat tile — used inside the Orders card, Stock Overview, etc. */
export function StatCard({ label, value, valueColor, tone }: StatCardProps) {
  const theme = useAppTheme();

  // 2026 redesign: a gradient tile (mint / aqua / amber / lilac / pink) with navy text in
  // light; in dark, PastelTile's glowing Midnight Violet tile with white text.
  const ink = tileInk(theme.isDark);
  return (
    <PastelTile tone={tone ?? toneFor(label)} style={[styles.card, styles.tile]}>
      <Text style={[theme.typography.label, { color: ink.muted }]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[theme.typography.cardTitle, { color: valueColor ?? ink.text, marginTop: 2 }]} numberOfLines={1}>
        {value}
      </Text>
    </PastelTile>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0 },
  tile: { borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10 },
});
