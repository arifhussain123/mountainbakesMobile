import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  // Redesign `.body`: 20pt side gutters, 16pt between blocks.
  body: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
  stack: { gap: 12 },
  offline: { marginHorizontal: 20, marginBottom: 8 },
  periodRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  periodSeg: { flex: 1, minWidth: 0 },
  grid3: { flexDirection: 'row', gap: 8 },
  smallSeg: { width: 130 },
  center: { textAlign: 'center' },
  gapTop: { marginTop: 12 },
  subline: { marginTop: -8 },
});
