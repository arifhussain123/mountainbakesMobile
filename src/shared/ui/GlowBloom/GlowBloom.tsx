import { useId, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, ClipPath, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

export type GlowVariant = 'panel' | 'tile' | 'hero';

type EdgeStop = readonly [color: string, opacity: number, offset: number];
interface GlowSpec {
  /** Top-right bloom: colour, peak opacity, radius in dp. */
  bloom: readonly [string, number, number];
  /** Bottom-left bloom. */
  low: readonly [string, number, number];
  /** The 1dp edge, top-left → bottom-right. */
  edge: readonly EdgeStop[];
}

/**
 * Midnight Violet's glowing cards (Figma Theme/Card Glow, Card Featured and
 * Panel Art; the web's `mb-tile` / `mb-hero` / card rules), after the Dribbble
 * reference: a violet bloom in the top-right corner, a faint pink one at the
 * bottom-left and a gradient edge that is brightest at the top-left.
 */
export const GLOW: Record<GlowVariant, GlowSpec> = {
  panel: {
    bloom: ['#9D7BFF', 0.16, 300],
    low: ['#E879F9', 0.05, 260],
    edge: [['#A78BFA', 0.55, 0], ['#2B2660', 1, 0.3], ['#2B2660', 1, 0.75], ['#6D4AFF', 0.45, 1]],
  },
  tile: {
    bloom: ['#9D7BFF', 0.42, 180],
    low: ['#E879F9', 0.12, 150],
    edge: [['#B49CFF', 0.75, 0], ['#3A3180', 0.6, 0.45], ['#2B2660', 0.6, 0.7], ['#8B5CF6', 0.55, 1]],
  },
  hero: {
    bloom: ['#FFFFFF', 0.22, 190],
    low: ['#E879F9', 0.22, 160],
    edge: [['#DCCFFF', 0.9, 0], ['#9C7BFF', 0.45, 0.5], ['#6D4AFF', 0.3, 1]],
  },
};

export interface GlowBloomProps {
  variant: GlowVariant;
  /** The host's corner radius, so the blooms and edge follow its shape. */
  radius: number;
  /**
   * The host's border width. An absolute child sits inside the border, so the
   * layer is pulled out by this much to cover the border box (the host's own
   * border should then be transparent: the layer draws the edge).
   */
  inset?: number;
}

/**
 * The glow layer: put it as the FIRST child of the card, so the content draws
 * over it. It is absolutely positioned and ignores touches, so it does not
 * change the card's layout. It measures itself once (onLayout) and draws in
 * real dp, so the blooms stay round on wide panels and the edge is exactly 1dp.
 */
export function GlowBloom({ variant, radius, inset = 0 }: GlowBloomProps) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spec = GLOW[variant];

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || Math.abs(size.w - width) > 0.5 || Math.abs(size.h - height) > 0.5) setSize({ w: width, h: height });
  };

  const box = inset ? { top: -inset, left: -inset, right: -inset, bottom: -inset } : null;
  return (
    <View pointerEvents="none" onLayout={onLayout} style={[StyleSheet.absoluteFill, box]}>
      {size && size.w > 0 && size.h > 0 ? (
        <Svg width={size.w} height={size.h}>
          <Defs>
            <ClipPath id={`c${id}`}>
              <Rect x={0} y={0} width={size.w} height={size.h} rx={radius} ry={radius} />
            </ClipPath>
            <RadialGradient id={`b${id}`} cx={size.w} cy={0} r={spec.bloom[2]} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={spec.bloom[0]} stopOpacity={spec.bloom[1]} />
              <Stop offset="0.45" stopColor={spec.bloom[0]} stopOpacity={spec.bloom[1] * 0.3} />
              <Stop offset="1" stopColor={spec.bloom[0]} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`l${id}`} cx={0} cy={size.h} r={spec.low[2]} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={spec.low[0]} stopOpacity={spec.low[1]} />
              <Stop offset="1" stopColor={spec.low[0]} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id={`e${id}`} x1={0} y1={0} x2={size.w} y2={size.h} gradientUnits="userSpaceOnUse">
              {spec.edge.map(([color, opacity, offset]) => (
                <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
              ))}
            </LinearGradient>
          </Defs>
          <Circle cx={size.w} cy={0} r={spec.bloom[2]} fill={`url(#b${id})`} clipPath={`url(#c${id})`} />
          <Circle cx={0} cy={size.h} r={spec.low[2]} fill={`url(#l${id})`} clipPath={`url(#c${id})`} />
          <Rect
            x={0.5}
            y={0.5}
            width={size.w - 1}
            height={size.h - 1}
            rx={Math.max(0, radius - 0.5)}
            ry={Math.max(0, radius - 0.5)}
            fill="none"
            stroke={`url(#e${id})`}
            strokeWidth={1}
          />
        </Svg>
      ) : null}
    </View>
  );
}
