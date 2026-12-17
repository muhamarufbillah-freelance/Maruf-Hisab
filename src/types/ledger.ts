export type TransactionType =
  | 'income'
  | 'expense'
  | 'loan_taken'
  | 'loan_repaid'
  | 'loan_given'
  | 'loan_received';

export type WalletType = 'cash' | 'bkash' | 'nagad' | 'bank';

export type ActiveTab = 'home' | 'history' | 'loans' | 'reports';

export type DeleteSectionKey =
  | 'income'
  | 'expense'
  | 'loan_taken'
  | 'loan_repaid'
  | 'loan_given'
  | 'loan_received'
  | 'sample_only'
  | 'custom_categories'
  | 'all_transactions';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  openingBalance: number;
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  category: string;
  walletId: string;
  person?: string;
  note?: string;
  date: string; // ISO string
  createdAt: string;
  isSample?: boolean;
}

export interface UserProfile {
  name: string;
  subtitle: string;
  avatarUrl: string;
}

export interface AppSettings {
  darkMode: boolean;
  hideBalances: boolean;
  numberFormat: 'bn' | 'en';
  deletePin: string;
}

export interface LedgerState {
  profile: UserProfile;
  wallets: Wallet[];
  transactions: Transaction[];
  customCategories: Partial<Record<TransactionType, string[]>>;
  settings: AppSettings;
  lastSavedAt: string;
}

export interface CategoryPreset {
  label: string;
  icon: string;
}

export const TRANSACTION_META: Record<
  TransactionType,
  {
    label: string;
    shortLabel: string;
    sign: '+' | '-';
    badgeBg: string;
    badgeText: string;
    amountColor: string;
  }
> = {
  income: {
    label: 'আয়',
    shortLabel: 'আয়',
    sign: '+',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    amountColor: 'text-emerald-600 dark:text-emerald-400',
  },
  expense: {
    label: 'ব্যয় / খরচ',
    shortLabel: 'খরচ',
    sign: '-',
    badgeBg: 'bg-rose-50 dark:bg-rose-950/50',
    badgeText: 'text-rose-700 dark:text-rose-300',
    amountColor: 'text-rose-600 dark:text-rose-400',
  },
  loan_taken: {
    label: 'ঋণ নেওয়া',
    shortLabel: 'ঋণ',
    sign: '+',
    badgeBg: 'bg-amber-50 dark:bg-amber-950/50',
    badgeText: 'text-amber-700 dark:text-amber-300',
    amountColor: 'text-amber-600 dark:text-amber-400',
  },
  loan_repaid: {
    label: 'ঋণ পরিশোধ',
    shortLabel: 'পরিশোধ',
    sign: '-',
    badgeBg: 'bg-teal-50 dark:bg-teal-950/50',
    badgeText: 'text-teal-700 dark:text-teal-300',
    amountColor: 'text-teal-600 dark:text-teal-400',
  },
  loan_given: {
    label: 'ধার দেওয়া',
    shortLabel: 'ধার',
    sign: '-',
    badgeBg: 'bg-sky-50 dark:bg-sky-950/50',
    badgeText: 'text-sky-700 dark:text-sky-300',
    amountColor: 'text-sky-600 dark:text-sky-400',
  },
  loan_received: {
    label: 'পাওনা আদায়',
    shortLabel: 'আদায়',
    sign: '+',
    badgeBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    amountColor: 'text-indigo-600 dark:text-indigo-400',
  },
};

export const CATEGORY_PRESETS: Record<TransactionType, string[]> = {
  income: ['বেতন', 'ব্যবসা', 'ফ্রিল্যান্স', 'বোনাস', 'বিক্রয়', 'উপহার', 'অন্যান্য আয়'],
  expense: [
    'বাজার ও খাবার',
    'বাসা ভাড়া',
    'যাতায়াত',
    'বিল ও রিচার্জ',
    'চিকিৎসা',
    'শপিং',
    'পরিবার',
    'অন্যান্য খরচ',
  ],
  loan_taken: ['ব্যক্তিগত ঋণ', 'বন্ধু থেকে ঋণ', 'ব্যবসায়িক ঋণ', 'ব্যাংক / এনজিও'],
  loan_repaid: ['ঋণ পরিশোধ', 'কিস্তি পরিশোধ', 'আংশিক পরিশোধ'],
  loan_given: ['বন্ধুকে ধার', 'আত্মীয়কে ধার', 'কাজের অগ্রিম'],
  loan_received: ['পাওনা ফেরত', 'আংশিক আদায়', 'সম্পূর্ণ আদায়'],
};

export const BANGLA_MONTHS = [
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

export const DEFAULT_AVATAR_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-13_at_8.55.17_PM__1__c360ad8c.jpeg';
