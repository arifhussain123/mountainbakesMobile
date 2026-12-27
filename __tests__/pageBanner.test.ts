import { bannerClock, bannerGreeting, pickPhoto } from '@/shared/ui/PageBanner/clock';

describe('page banner', () => {
  it("shows the shop's date and time, not the phone's", () => {
    expect(bannerClock(new Date('2026-12-26T14:50:00Z'))).toBe('Saturday 26 December · 7:50 PM');
    expect(bannerClock(new Date('2026-12-26T19:05:00Z'))).toBe('Sunday 27 December · 12:05 AM');
  });

  it('greets by the time of day', () => {
    expect(bannerGreeting(new Date('2026-12-26T03:00:00Z'))).toBe('Good morning');
    expect(bannerGreeting(new Date('2026-12-26T07:00:00Z'))).toBe('Good afternoon');
    expect(bannerGreeting(new Date('2026-12-26T19:30:00Z'))).toBe('Good evening');
  });

  it('never picks the same photo twice in a row, and can reach all of them', () => {
    const seen = new Set<number>();
    let last = pickPhoto(-1, 8);
    for (let i = 0; i < 500; i += 1) {
      const next = pickPhoto(last, 8);
      expect(next).not.toBe(last);
      expect(next).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThan(8);
      seen.add(next);
      last = next;
    }
    expect(seen.size).toBe(8);
  });
});
