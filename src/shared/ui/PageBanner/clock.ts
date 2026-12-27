const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The shop's clock: Asia/Karachi is UTC+5 all year, whatever the phone is set to. Read it with the UTC getters. */
function shopTime(now: Date): Date {
  return new Date(now.getTime() + 5 * 60 * 60 * 1000);
}

/** 'Saturday 26 December · 7:50 PM' */
export function bannerClock(now: Date): string {
  const d = shopTime(now);
  const h = d.getUTCHours();
  const minutes = String(d.getUTCMinutes()).padStart(2, '0');
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${h % 12 || 12}:${minutes} ${h < 12 ? 'AM' : 'PM'}`;
}

/** 'Good evening', by the shop's clock. */
export function bannerGreeting(now: Date): string {
  const h = shopTime(now).getUTCHours();
  return h >= 4 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening';
}

/** A random photo out of `count`, never the one shown last (-1 = none yet). */
export function pickPhoto(last: number, count: number, random: () => number = Math.random): number {
  if (last < 0) return Math.floor(random() * count);
  return (last + 1 + Math.floor(random() * (count - 1))) % count;
}
