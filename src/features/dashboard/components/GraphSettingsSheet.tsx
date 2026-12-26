import { forwardRef, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useAppTheme } from '@/shared/theme';
import { FormBottomSheet, PrimaryButton, SecondaryButton, SegmentedControl } from '@/shared/ui';
import { compareOptions, DEFAULT_GRAPH, KIND_OPTIONS, SPAN_OPTIONS, withSpan, type GraphSettings } from '../graphModel';

const SWITCHES = [
  { key: 'markTop', label: 'Mark the highest' },
  { key: 'grid', label: 'Show grid lines' },
  { key: 'values', label: 'Show every value' },
] as const;

export interface GraphSettingsFormProps {
  value: GraphSettings;
  onApply: (next: GraphSettings) => void;
}

/** The choices themselves. Nothing changes until Apply. */
export function GraphSettingsForm({ value, onApply }: GraphSettingsFormProps) {
  const theme = useAppTheme();
  const [draft, setDraft] = useState(value);
  const set = (part: Partial<GraphSettings>) => setDraft((d) => ({ ...d, ...part }));
  const label = [styles.label, { color: theme.colors.textSecondary }];

  return (
    <View style={styles.form}>
      <View>
        <Text style={label}>Graph type</Text>
        <SegmentedControl options={KIND_OPTIONS} value={draft.kind} onChange={(kind) => set({ kind })} />
      </View>
      <View>
        <Text style={label}>Show</Text>
        <SegmentedControl options={SPAN_OPTIONS} value={draft.span} onChange={(span) => setDraft((d) => withSpan(d, span))} />
      </View>
      <View>
        <Text style={label}>Compare with</Text>
        <SegmentedControl options={compareOptions(draft.span)} value={draft.compare} onChange={(compare) => set({ compare })} />
      </View>
      <View>
        {SWITCHES.map((s) => (
          <View key={s.key} style={[styles.switchRow, { borderTopColor: theme.colors.border }]}>
            <Text style={[styles.switchText, { color: theme.colors.text }]}>{s.label}</Text>
            <Switch
              value={draft[s.key]}
              onValueChange={(on) => set({ [s.key]: on })}
              accessibilityLabel={s.label}
              trackColor={{ true: theme.colors.primary, false: theme.colors.cardBorder }}
            />
          </View>
        ))}
      </View>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <SecondaryButton label="Reset" onPress={() => setDraft(DEFAULT_GRAPH)} />
        </View>
        <View style={styles.button}>
          <PrimaryButton label="Apply" onPress={() => onApply(draft)} />
        </View>
      </View>
    </View>
  );
}

export interface GraphSettingsSheetProps extends GraphSettingsFormProps {
  onRequestClose: () => void;
}

export const GraphSettingsSheet = forwardRef<BottomSheetModal, GraphSettingsSheetProps>(({ value, onApply, onRequestClose }, ref) => (
  <FormBottomSheet ref={ref} title="Graph settings" onRequestClose={onRequestClose} snapPoints={['78%']}>
    {/* A new key when the graph itself was changed, so the sheet never opens on old choices. */}
    <GraphSettingsForm
      key={JSON.stringify(value)}
      value={value}
      onApply={(next) => {
        onApply(next);
        onRequestClose();
      }}
    />
  </FormBottomSheet>
));

const styles = StyleSheet.create({
  form: { gap: 16, paddingTop: 4 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500', marginBottom: 6 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, borderTopWidth: 1 },
  switchText: { fontSize: 15, lineHeight: 20 },
  buttons: { flexDirection: 'row', gap: 10 },
  button: { flex: 1 },
});
