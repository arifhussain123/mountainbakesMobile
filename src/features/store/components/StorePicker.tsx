import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { designType, inputFill, useAppTheme } from '@/shared/theme';
import { EmptyState, Icon, SearchBar } from '@/shared/ui';

export interface StorePickerOption {
  value: string;
  label: string;
  note?: string;
}

/** A field that opens a searchable full-screen list: the suppliers, or the Store's items. */
export function StorePicker({ label, placeholder, options, value, onChange, error, loading }: {
  label: string;
  placeholder: string;
  options: readonly StorePickerOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  loading?: boolean;
}) {
  const theme = useAppTheme();
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState('');
  const term = find.trim().toLowerCase();
  const rows = useMemo(() => options.filter((o) => o.label.toLowerCase().includes(term)), [options, term]);
  const chosen = options.find((o) => o.value === value)?.label;
  const close = () => { setOpen(false); setFind(''); };

  return (
    <View style={styles.wrap}>
      <Text style={[theme.typography.label, styles.label, { color: theme.colors.textSecondary }]}>
        {label}
        <Text style={{ color: theme.colors.danger }}> *</Text>
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen ?? placeholder}`}
        onPress={() => setOpen(true)}
        style={[styles.field, { borderColor: error ? theme.colors.danger : theme.colors.border, backgroundColor: inputFill(theme), borderRadius: theme.radii.lg }]}>
        <Text style={[designType.p, styles.fieldText, { color: chosen ? theme.colors.text : theme.colors.textFaint }]} numberOfLines={1}>
          {chosen ?? (loading ? 'Loading…' : placeholder)}
        </Text>
        <Icon name="chevron-down" size={16} color={theme.colors.textSecondary} />
      </Pressable>
      {error ? <Text accessibilityLiveRegion="polite" style={[theme.typography.label, { color: theme.colors.danger, marginTop: 4 }]}>{error}</Text> : null}

      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
          <View style={styles.head}>
            <Text accessibilityRole="header" style={[designType.h2, styles.fieldText, { color: theme.colors.text }]}>{placeholder}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.close}>
              <Icon name="close" color={theme.colors.text} />
            </Pressable>
          </View>
          <View style={styles.search}><SearchBar value={find} onChangeText={setFind} placeholder="Find by name" /></View>
          <FlatList
            data={rows}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<EmptyState title={loading ? 'Loading…' : 'Nothing matches'} />}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.value === value }}
                onPress={() => { onChange(item.value); close(); }}
                style={[styles.option, { borderBottomColor: theme.colors.border }]}>
                <View style={styles.fieldText}>
                  <Text style={[designType.h3s, { color: theme.colors.text }]}>{item.label}</Text>
                  {item.note ? <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>{item.note}</Text> : null}
                </View>
                {item.value === value ? <Icon name="check" size={18} color={theme.colors.primary} /> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 16 },
  label: { fontWeight: '700', marginBottom: 8 },
  field: { height: 52, borderWidth: 1, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  fieldText: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  search: { paddingHorizontal: 16, paddingVertical: 10 },
  option: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
