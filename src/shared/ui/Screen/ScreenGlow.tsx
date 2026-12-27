import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Night Mint's background light: a green glow at the top right and a faint maroon one lower left. Dark mode only. */
export function ScreenGlow() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="mbGlowMint" cx="95%" cy="0%" rx="85%" ry="42%">
            <Stop offset="0" stopColor="#0B5A4A" stopOpacity="0.75" />
            <Stop offset="1" stopColor="#0B5A4A" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="mbGlowMaroon" cx="0%" cy="62%" rx="60%" ry="30%">
            <Stop offset="0" stopColor="#7A1620" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#7A1620" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#mbGlowMint)" />
        <Rect width="100%" height="100%" fill="url(#mbGlowMaroon)" />
      </Svg>
    </View>
  );
}
