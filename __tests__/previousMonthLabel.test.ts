import { previousMonthLabel } from '../src/shared/utils';

/** Production Stock's month-wise carry is named after the month it closes. */
describe('previousMonthLabel', () => {
  it('names the month before the date', () => {
    expect(previousMonthLabel('2026-12-14')).toBe('Nov 2026');
    expect(previousMonthLabel('2026-03-01')).toBe('Feb 2026');
  });
  it('rolls January back to December of the year before', () => {
    expect(previousMonthLabel('2027-01-01')).toBe('Dec 2026');
  });
});
