import {BANGLA_MONTHS} from '../types/ledger';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function formatDigits(value: string | number, mode: 'bn' | 'en' = 'bn'): string {
  return mode === 'bn' ? toBanglaDigits(value) : String(value);
}

export function formatTaka(
  amount: number,
  mode: 'bn' | 'en' = 'bn',
  hidden = false,
  showPlus = false
): string {
  if (hidden) {
    return '৳ •••••';
  }
  const absVal = Math.abs(Math.round(amount * 100) / 100);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: Number.isInteger(absVal) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(absVal);

  const prefix = amount < 0 ? '-' : showPlus && amount > 0 ? '+' : '';
  const result = `${prefix}৳ ${formatted}`;
  return mode === 'bn' ? toBanglaDigits(result) : result;
}

export function formatMonthLabel(yearMonth: string, mode: 'bn' | 'en' = 'bn'): string {
  if (yearMonth === 'all') return 'সব মাস';
  const [yStr, mStr] = yearMonth.split('-');
  const monthIdx = Number(mStr) - 1;
  const monthName = BANGLA_MONTHS[monthIdx] || mStr;
  const yearLabel = mode === 'bn' ? toBanglaDigits(yStr) : yStr;
  return `${monthName} ${yearLabel}`;
}

export function formatBanglaDateTime(isoDate: string, mode: 'bn' | 'en' = 'bn'): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;

  const day = d.getDate();
  const month = BANGLA_MONTHS[d.getMonth()];
  const year = d.getFullYear();

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = hours >= 18 ? 'রাত' : hours >= 12 ? 'দুপুর' : hours >= 5 ? 'সকাল' : 'ভোর';
  hours = hours % 12 || 12;

  const raw = `${day} ${month} ${year} · ${period} ${hours}:${minutes}`;
  return mode === 'bn' ? toBanglaDigits(raw) : raw;
}

export function formatBanglaShortDate(isoDate: string, mode: 'bn' | 'en' = 'bn'): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const day = d.getDate();
  const month = BANGLA_MONTHS[d.getMonth()];
  const raw = `${day} ${month}`;
  return mode === 'bn' ? toBanglaDigits(raw) : raw;
}

export function getCurrentYearMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getLocalDateTimeInputValue(isoDate?: string): string {
  const d = isoDate ? new Date(isoDate) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export function getBanglaGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'শুভ সকাল';
  if (h >= 12 && h < 17) return 'শুভ দুপুর';
  if (h >= 17 && h < 20) return 'শুভ সন্ধ্যা';
  return 'শুভ রাত্রি';
}

export function evaluateAmountExpression(raw: string): number {
  const normalized = normalizeDigits(raw).replace(/[^0-9.+]/g, '');
  if (!normalized) return 0;
  const parts = normalized.split('+').filter(Boolean);
  let total = 0;
  for (const part of parts) {
    const val = parseFloat(part);
    if (!Number.isNaN(val) && Number.isFinite(val)) {
      total += val;
    }
  }
  return Math.round(total * 100) / 100;
}
