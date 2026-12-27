import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type DimensionValue } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Defs, Line, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';
import { Icon } from '@/shared/ui';
import { DonutRing } from './DonutRing';
import { axisMax, compact, KIND_OPTIONS, smoothPath, topPoint, type GraphKind, type GraphPoint, type GraphSettings } from '../graphModel';

export interface SalesGraphStat {
  id: string;
  label: string;
  value: string;
}

export interface SalesGraphCardProps {
  title: string;
  total: string;
  /** "4.6% less than yesterday by this time". */
  change: string | null;
  /** This period's sales against the other one's, drawn as a ring. */
  ring?: { pct: number; label: string } | null;
  stats: SalesGraphStat[];
  points: GraphPoint[];
  names: { value: string; top: string; before: string | null };
  settings: GraphSettings;
  onKindChange: (kind: GraphKind) => void;
  onOpenSettings: () => void;
  onExport: () => void;
  exporting: boolean;
  money: (n: number) => string;
  /** The graph's own state: the figures above it are drawn from another answer. */
  state: 'loading' | 'failed' | 'ready';
  onRetry: () => void;
}

/**
 * The dark sales card (Figma "New Graphs"): the period's sales, then the graph
 * by hour or by day. Dark, so the glowing columns stand out on it, and the same in light and dark mode.
 */
export function SalesGraphCard({ title, total, change, ring, stats, points, names, settings, onKindChange, onOpenSettings, onExport, exporting, money, state, onRetry }: SalesGraphCardProps) {
  const line = settings.kind === 'line';
  return (
    <LinearGradient colors={['#1F4338', '#18211F']} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 1 }} style={styles.card}>
      <View style={styles.top}>
        <View style={styles.topText}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {total}
          </Text>
          {change ? <Text style={styles.change}>{change}</Text> : null}
        </View>
        {ring ? (
          <View accessible accessibilityLabel={`${Math.round(ring.pct)} percent of ${ring.label} so far`}>
            <DonutRing size={92} stroke={9} track="#2C3A36" parts={[{ pct: ring.pct, color: '#12E2A3' }]}>
              <Text style={styles.ringPct}>{Math.round(ring.pct)}%</Text>
              <Text style={styles.ringNote} numberOfLines={1}>
                of {ring.label}
              </Text>
              <Text style={styles.ringNote}>so far</Text>
            </DonutRing>
          </View>
        ) : null}
      </View>
      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.id} style={styles.stat}>
            <Text style={styles.statLabel} numberOfLines={1}>
              {s.label}
            </Text>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {s.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.tools}>
        <View style={styles.switch} accessibilityRole="tablist">
          {KIND_OPTIONS.map((o) => {
            const on = o.value === settings.kind;
            return (
              <Pressable
                key={o.value}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => onKindChange(o.value)}
                hitSlop={4}
                style={[styles.switchItem, on && styles.white]}>
                <Text style={[styles.toolText, on ? styles.black : styles.whiteText]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.toolButtons}>
          <Pressable accessibilityRole="button" accessibilityLabel="Share sales report" onPress={onExport} disabled={exporting} hitSlop={4} style={[styles.toolIcon, styles.white]}>
            {exporting ? <ActivityIndicator size="small" color="#11211F" /> : <Icon name="send" size={16} color="#11211F" />}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Graph settings" onPress={onOpenSettings} hitSlop={4} style={[styles.toolIcon, styles.white]}>
            <Icon name="settings" size={16} color="#11211F" />
          </Pressable>
        </View>
      </View>

      {state === 'loading' ? (
        <View style={styles.empty}>
          <ActivityIndicator color="#FFFFFF" accessibilityLabel="Loading the graph" />
        </View>
      ) : state === 'failed' ? (
        <View style={styles.empty}>
          <Text style={styles.change}>The graph could not load</Text>
          <Pressable accessibilityRole="button" onPress={onRetry} style={[styles.retry, styles.white]}>
            <Text style={[styles.toolText, styles.black]}>Try again</Text>
          </Pressable>
        </View>
      ) : points.every((p) => !p.value && !p.before) ? (
        <View style={styles.empty}>
          <Text style={styles.change}>No sales yet.</Text>
        </View>
      ) : (
        <>
          <View style={styles.legend}>
            <Key color={line ? '#A7FED9' : '#12E2A3'} line={line} label={names.value} />
            {settings.markTop && !line ? <Key color="#AEA7FE" label={names.top} /> : null}
            {names.before ? <Key color="#7DD0FF" line label={names.before} /> : null}
          </View>
          <Plot points={points} settings={settings} before={names.before} money={money} label={title} />
        </>
      )}
    </LinearGradient>
  );
}

function Key({ color, line, label }: { color: string; line?: boolean; label: string }) {
  return (
    <View style={styles.key}>
      <View style={[line ? styles.keyLine : styles.keyBox, { backgroundColor: color }]} />
      <Text style={styles.keyText}>{label}</Text>
    </View>
  );
}

const HEIGHT = 170;
/** Room above the plot for the label of a full-height bar. */
const TOP = 26;
const AXIS = 34;
/** Room for a value over every point; past it the graph scrolls sideways. */
const VALUE_ROOM = 40;

/** A bar with round top corners. */
function barPath(x: number, w: number, top: number): string {
  const r = Math.min(5, w / 2, HEIGHT - top);
  return `M${x},${HEIGHT} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${HEIGHT} Z`;
}

function Plot({ points, settings, before, money, label }: { points: GraphPoint[]; settings: GraphSettings; before: string | null; money: (n: number) => string; label: string }) {
  const [room, setRoom] = useState(270);
  const [picked, setPicked] = useState<string | null>(null);
  const width = settings.values ? Math.max(room, points.length * VALUE_ROOM) : room;
  const step = width / points.length;
  const bar = Math.max(2, Math.min(24, step - 4));
  const max = axisMax(Math.max(0, ...points.map((p) => Math.max(p.value ?? 0, p.before ?? 0))));
  // An amount that exists is never drawn as nothing.
  const y = (n: number) => HEIGHT - (n > 0 ? Math.max(3, (n / max) * HEIGHT) : 0);
  const x = (i: number) => (i + 0.5) * step;
  const line = settings.kind === 'line';
  const top = topPoint(points);
  const chosen = points.find((p) => p.key === picked) ?? null;
  const marked = chosen ?? (settings.markTop && !settings.values ? top : null);
  const at = marked ? points.indexOf(marked) : -1;
  const now = points.flatMap((p, i) => (p.value === null ? [] : [{ x: x(i), y: y(p.value) }]));
  const other = points.flatMap((p, i) => (p.before === null ? [] : [{ x: x(i), y: y(p.before) }]));
  const nowPath = smoothPath(now);
  const every = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(width / 44))));
  const highest = (p: GraphPoint) => y(Math.max(p.value ?? 0, p.before ?? 0));
  // The label stays inside the graph at both ends.
  const side: { left?: DimensionValue; right?: DimensionValue; alignItems: 'flex-start' | 'center' | 'flex-end' } =
    x(at) < 60 ? { left: 0, alignItems: 'flex-start' } : x(at) > width - 60 ? { right: 0, alignItems: 'flex-end' } : { left: x(at) - 60, right: width - x(at) - 60, alignItems: 'center' };

  return (
    <View>
      <View style={styles.plotRow}>
        <View style={styles.axis} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {[4, 3, 2, 1, 0].map((i) => (
            <Text key={i} style={[styles.axisText, { top: TOP + HEIGHT - (HEIGHT / 4) * i - 8 }]}>
              {compact((max / 4) * i)}
            </Text>
          ))}
        </View>
        <ScrollView
          horizontal
          scrollEnabled={width > room}
          showsHorizontalScrollIndicator={false}
          onLayout={(e) => setRoom(Math.max(100, e.nativeEvent.layout.width))}
          style={styles.scroll}>
          <View accessibilityLabel={label} style={{ width, height: TOP + HEIGHT + 22 }}>
            <Svg width={width} height={HEIGHT} style={styles.svg}>
              <Defs>
                <SvgGradient id="mbBar" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#A7FED9" />
                  <Stop offset="1" stopColor="#12E2A3" stopOpacity="0.55" />
                </SvgGradient>
                <SvgGradient id="mbTop" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#CFCBFF" />
                  <Stop offset="1" stopColor="#AEA7FE" />
                </SvgGradient>
                <SvgGradient id="mbFade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#12E2A3" stopOpacity="0.35" />
                  <Stop offset="1" stopColor="#12E2A3" stopOpacity="0" />
                </SvgGradient>
              </Defs>
              {settings.grid ? [0, 1, 2, 3].map((i) => <Line key={i} x1="0" x2={width} y1={(HEIGHT / 4) * i + 0.5} y2={(HEIGHT / 4) * i + 0.5} stroke="#FFFFFF" strokeOpacity="0.12" />) : null}
              <Line x1="0" x2={width} y1={HEIGHT - 0.5} y2={HEIGHT - 0.5} stroke="#FFFFFF" strokeOpacity="0.25" />
              {line ? (
                <>
                  {other.length > 1 ? <Path d={smoothPath(other)} stroke="#7DD0FF" strokeWidth="2" strokeLinecap="round" fill="none" /> : null}
                  {now.length > 1 ? <Path d={`${nowPath} L${now[now.length - 1].x},${HEIGHT} L${now[0].x},${HEIGHT} Z`} fill="url(#mbFade)" /> : null}
                  <Path d={nowPath} stroke="#A7FED9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </>
              ) : (
                points.map((p, i) => (p.value ? <Path key={p.key} d={barPath(x(i) - bar / 2, bar, y(p.value))} fill={settings.markTop && p === top ? 'url(#mbTop)' : 'url(#mbBar)'} /> : null))
              )}
              {!line ? points.map((p, i) => (p.before ? <Rect key={p.key} x={x(i) - bar / 2 - 1} y={y(p.before) - 1.5} width={bar + 2} height="3" rx="1.5" fill="#7DD0FF" stroke="#07110E" strokeOpacity="0.5" strokeWidth="0.75" /> : null)) : null}
            </Svg>
            {settings.values
              ? points.map((p, i) =>
                  p.value ? (
                    <Text key={p.key} style={[styles.valueText, { left: x(i) - 24, top: TOP + highest(p) - 18 }]} accessible={false}>
                      {compact(p.value)}
                    </Text>
                  ) : null,
                )
              : null}
            {points.map((p, i) =>
              i % every === 0 ? (
                <Text key={p.key} style={[styles.xText, { left: x(i) - 24 }, i === 0 && points.length > 7 ? styles.xFirst : null, i === points.length - 1 && points.length > 7 ? styles.xLast : null]} accessible={false} numberOfLines={1}>
                  {p.label}
                </Text>
              ) : null,
            )}
            <View style={styles.touch}>
              {points.map((p) => (
                <Pressable
                  key={p.key}
                  accessibilityRole="button"
                  accessibilityLabel={[p.title, p.value === null ? 'still to come' : money(p.value), p.before !== null && before ? `${before} ${money(p.before)}` : ''].filter(Boolean).join(', ')}
                  onPress={() => setPicked((k) => (k === p.key ? null : p.key))}
                  style={[styles.touchItem, p === chosen && styles.touchOn]}
                />
              ))}
            </View>
            {marked && marked.value !== null ? (
              <>
                {line ? <View pointerEvents="none" style={[styles.dot, { left: x(at) - 6, top: TOP + y(marked.value) - 6 }]} /> : null}
                <View pointerEvents="none" style={[styles.tagRow, { top: TOP + highest(marked) - 28 }, side]}>
                  <Text style={styles.tag}>{money(marked.value)}</Text>
                </View>
              </>
            ) : null}
          </View>
        </ScrollView>
      </View>
      <Text style={styles.reading} accessibilityLiveRegion="polite">
        {chosen
          ? `${chosen.title}: ${chosen.value === null ? 'still to come' : money(chosen.value)}${chosen.before !== null && before ? ` · ${before} ${money(chosen.before)}` : ''}`
          : top
            ? `Highest: ${top.title}, ${money(top.value ?? 0)}`
            : 'No sales yet in this period'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: '#34433F' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  topText: { flex: 1, minWidth: 0 },
  ringPct: { fontSize: 17, lineHeight: 21, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  ringNote: { fontSize: 10, lineHeight: 13, color: '#A9B8B4', textAlign: 'center' },
  title: { fontSize: 14, lineHeight: 20, fontWeight: '500', color: '#A9B8B4' },
  big: { fontSize: 36, lineHeight: 42, fontWeight: '600', letterSpacing: -1, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  change: { fontSize: 13, lineHeight: 18, color: '#C4D2CE' },
  stats: { flexDirection: 'row', gap: 16 },
  stat: { flexShrink: 1, minWidth: 0, gap: 2 },
  statLabel: { fontSize: 12, lineHeight: 16, color: '#A9B8B4' },
  statValue: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  tools: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  switch: { flexDirection: 'row', borderRadius: 12, padding: 3, backgroundColor: 'rgba(255, 255, 255, 0.14)' },
  switchItem: { height: 34, paddingHorizontal: 14, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  toolButtons: { flexDirection: 'row', gap: 8 },
  toolIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  toolText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  white: { backgroundColor: '#FFFFFF' },
  whiteText: { color: '#FFFFFF' },
  black: { color: '#11211F' },
  retry: { height: 40, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  empty: { height: 160, alignItems: 'center', justifyContent: 'center', gap: 12 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyBox: { width: 11, height: 11, borderRadius: 3 },
  keyLine: { width: 14, height: 3, borderRadius: 2 },
  keyText: { fontSize: 12, lineHeight: 16, color: '#C4D2CE' },
  plotRow: { flexDirection: 'row' },
  axis: { width: AXIS, height: TOP + HEIGHT + 22 },
  axisText: { position: 'absolute', right: 6, fontSize: 11, lineHeight: 16, color: '#A9B8B4', fontVariant: ['tabular-nums'] },
  scroll: { flex: 1 },
  svg: { position: 'absolute', left: 0, top: TOP },
  valueText: { position: 'absolute', width: 48, textAlign: 'center', fontSize: 11, lineHeight: 16, fontWeight: '600', color: '#FFFFFF' },
  xText: { position: 'absolute', bottom: 0, width: 48, textAlign: 'center', fontSize: 11, lineHeight: 16, color: '#A9B8B4' },
  // The first label starts where the graph starts.
  xFirst: { left: 0, textAlign: 'left' },
  // The last label ends where the graph ends.
  xLast: { left: undefined, right: 0, textAlign: 'right' },
  touch: { position: 'absolute', left: 0, right: 0, top: 0, height: TOP + HEIGHT, flexDirection: 'row' },
  touchItem: { flex: 1, borderRadius: 6 },
  touchOn: { backgroundColor: 'rgba(255, 255, 255, 0.08)' },
  dot: { position: 'absolute', width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#07110E', backgroundColor: '#A7FED9' },
  tagRow: { position: 'absolute' },
  tag: { overflow: 'hidden', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: '#FFFFFF', color: '#11211F', fontSize: 11, lineHeight: 16, fontWeight: '600' },
  reading: { marginTop: 8, fontSize: 13, lineHeight: 18, color: '#C4D2CE' },
});
