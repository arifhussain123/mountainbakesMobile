import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSaveStoreSupplier, type StoreSupplier } from '@/api';
import { FormModal, useSubmission } from '@/features/purchasing';
import { designType, useAppTheme } from '@/shared/theme';
import { Checkbox, TextField, type TextFieldProps } from '@/shared/ui';
import { digits, supplierErrors, supplierForm, supplierInput, type SupplierTextKey } from '../utils/storeModel';

/** Add a supplier, or change one. Mount it only while open: the form starts from `supplier`. */
export function SupplierFormModal({ supplier, onClose, onSaved }: { supplier: StoreSupplier | null; onClose: () => void; onSaved: (s: StoreSupplier) => void }) {
  const theme = useAppTheme();
  const save = useSaveStoreSupplier();
  const submission = useSubmission('store_supplier');
  const [f, setF] = useState(() => supplierForm(supplier));
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const errors = tried ? supplierErrors(f) : {};

  const submit = async () => {
    setTried(true);
    if (Object.keys(supplierErrors(f)).length) return;
    setFailed(null);
    const input = supplierInput(f);
    const result = await submission.run(input, () => save.mutateAsync({ id: supplier?.id ?? null, input }));
    if (result.kind === 'done') onSaved(result.value);
    else if (result.kind === 'failed') setFailed(result.message);
  };
  const field = (k: SupplierTextKey, label: string, maxLength: number, extra?: Partial<TextFieldProps>) => (
    <TextField label={label} value={f[k]} maxLength={maxLength} error={errors[k]} onChangeText={(v) => setF((x) => ({ ...x, [k]: v }))} {...extra} />
  );
  const toggle = () => setF((x) => ({ ...x, active: !x.active }));

  return (
    <FormModal
      visible
      title={supplier ? `Change ${supplier.name}` : 'Add supplier'}
      subtitle="Only the name is needed. You can add the rest later."
      onClose={onClose}
      submitLabel="Save"
      onSubmit={() => void submit()}
      submitting={submission.pending}
      error={failed ?? (Object.keys(errors).length ? 'Check the fields marked in red.' : null)}>
      {field('name', 'Supplier name', 120, { required: true })}
      {field('contactPerson', 'Person to ask for', 120)}
      {field('phone', 'Phone', 30, { keyboardType: 'phone-pad' })}
      {field('whatsappNumber', 'WhatsApp', 30, { keyboardType: 'phone-pad', placeholder: '+923001234567' })}
      {field('address', 'Address', 300)}
      {field('paymentTerms', 'How we pay', 120, { placeholder: 'e.g. Cash on delivery' })}
      <TextField label="Days to deliver" value={f.days} keyboardType="number-pad" error={errors.days} onChangeText={(v) => setF((x) => ({ ...x, days: digits(v, 4) }))} />
      {field('email', 'Email', 120, { keyboardType: 'email-address', autoCapitalize: 'none' })}
      {field('category', 'What they sell', 60)}
      {field('ntn', 'NTN', 30)}
      {field('strn', 'STRN', 30)}
      {field('notes', 'Notes', 500, { multiline: true, height: 92, textAlignVertical: 'top' })}
      {supplier ? (
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: f.active }} onPress={toggle} style={styles.active}>
          <Checkbox checked={f.active} onChange={toggle} accessibilityLabel="We buy from this supplier" />
          <View style={styles.activeText}>
            <Text style={[designType.h3s, { color: theme.colors.text }]}>We buy from this supplier</Text>
            <Text style={[designType.sm, { color: theme.colors.textSecondary }]}>Untick to hide them when receiving and ordering, here and in WhatsApp Purchasing. Their history stays.</Text>
          </View>
        </Pressable>
      ) : null}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  active: { flexDirection: 'row', gap: 12, marginTop: 20 },
  activeText: { flex: 1, gap: 2 },
});
