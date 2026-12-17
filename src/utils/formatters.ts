import {DigitLocale} from '../types/ledger';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatCurrency(
  amount: number,
  locale: DigitLocale = 'bn',
  options?: {showSign?: boolean; masked?: boolean}
): string {
  if (options?.masked) {
    return '৳ •••••';
  }
  const absVal = Math.abs(Math.round(amount));
  // Indian/Bangladeshi grouping (1,00,000)
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(absVal);

  const numStr = locale === 'bn' ? toBengaliDigits(formatted) : formatted;
  const sign =
    options?.showSign && amount !== 0 ? (amount > 0 ? '+' : '-') : amount < 0 ? '-' : '';

  return `${sign}৳${numStr}`;
}

export function formatCount(value: number, locale: DigitLocale = 'bn'): string {
  const str = String(value);
  return locale === 'bn' ? toBengaliDigits(str) : str;
}

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export function formatMonthLabel(yearMonth: string, locale: DigitLocale = 'bn'): string {
  if (yearMonth === 'all') {
    return 'সব সময়';
  }
  const [yStr, mStr] = yearMonth.split('-');
  const mIndex = Number(mStr) - 1;
  const monthName = BN_MONTHS[mIndex] ?? mStr;
  const yearText = locale === 'bn' ? toBengaliDigits(yStr) : yStr;
  return `${monthName} ${yearText}`;
}

export function formatBanglaDateTime(isoDate: string, locale: DigitLocale = 'bn'): string {
  const dateObj = new Date(isoDate);
  if (Number.isNaN(dateObj.getTime())) {
    return isoDate;
  }

  const now = new Date();
  const isToday =
    dateObj.getFullYear() === now.getFullYear() &&
    dateObj.getMonth() === now.getMonth() &&
    dateObj.getDate() === now.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    dateObj.getFullYear() === yesterday.getFullYear() &&
    dateObj.getMonth() === yesterday.getMonth() &&
    dateObj.getDate() === yesterday.getDate();

  const day = dateObj.getDate();
  const month = BN_MONTHS[dateObj.getMonth()];
  const hours = dateObj.getHours();
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  const hour12 = hours % 12 || 12;

  let period = 'সকাল';
  if (hours >= 12 && hours < 16) period = 'দুপুর';
  else if (hours >= 16 && hours < 18) period = 'বিকাল';
  else if (hours >= 18 && hours < 21) period = 'সন্ধ্যা';
  else if (hours >= 21 || hours < 4) period = 'রাত';

  const timeRaw = `${hour12}:${minutes}`;
  const timeText = locale === 'bn' ? toBengaliDigits(timeRaw) : timeRaw;

  if (isToday) {
    return `আজ · ${period} ${timeText}`;
  }
  if (isYesterday) {
    return `গতকাল · ${period} ${timeText}`;
  }

  const dayText = locale === 'bn' ? toBengaliDigits(day) : String(day);
  return `${dayText} ${month} · ${period} ${timeText}`;
}

export function getBanglaGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) return 'শুভ সকাল!';
  if (hour >= 12 && hour < 16) return 'শুভ দুপুর!';
  if (hour >= 16 && hour < 18) return 'শুভ বিকাল!';
  if (hour >= 18 && hour < 21) return 'শুভ সন্ধ্যা!';
  return 'শুভ রাত্রি!';
}

export function getCurrentYearMonth(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getLocalDateTimeInputValue(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}
