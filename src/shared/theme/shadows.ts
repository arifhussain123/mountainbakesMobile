import type { ViewStyle } from 'react-native';

/** One subtle shadow style, used everywhere — CLAUDE.md Section 3: "avoid excessive shadows". */
export const cardShadow: ViewStyle = {
  // 2026 redesign: a soft, quiet lift.
  shadowColor: '#11211F',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.05,
  shadowRadius: 12,
  elevation: 1,
};
