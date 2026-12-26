import type { useAppTheme } from '@/shared/theme';

export const PAYMENT_LABEL: Record<string, string> = {
  cash: 'Cash',
  easypaisa: 'Easypaisa',
  foodpanda: 'Foodpanda',
  bank_account: 'Bank',
  // Production's counter only: no money is taken.
  staff: 'Staff',
};

/** Color-coded per payment method, matched against `src/shared/theme/colors.ts` tokens. */
export function paymentMethodColor(theme: ReturnType<typeof useAppTheme>, method: string): string {
  switch (method) {
    case 'cash':
      return theme.colors.success;
    case 'easypaisa':
      return theme.colors.info;
    case 'foodpanda':
      return theme.colors.danger;
    case 'bank_account':
      return theme.colors.violet;
    default:
      return theme.colors.textSecondary;
  }
}
