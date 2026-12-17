export type TransactionType =
  | 'income'
  | 'expense'
  | 'loan_taken'
  | 'loan_repaid'
  | 'loan_given'
  | 'loan_collected';

export type DigitLocale = 'bn' | 'en';

export interface Wallet {
  id: string;
  name: string;
  icon: 'cash' | 'mobile' | 'bank' | 'savings';
  initialBalance: number;
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  category: string;
  walletId: string;
  date: string; // ISO string YYYY-MM-DDTHH:mm or YYYY-MM-DD
  note?: string;
  personName?: string; // For loan_taken, loan_repaid, loan_given, loan_collected
  isSample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  userName: string;
  digitLocale: DigitLocale;
  hideBalances: boolean;
  darkMode: boolean;
}

export interface LedgerState {
  version: number;
  hasInitialized: boolean;
  updatedAt: number;
  wallets: Wallet[];
  transactions: Transaction[];
  customCategories: Record<TransactionType, string[]>;
  settings: AppSettings;
}

export type ActiveTab = 'home' | 'history' | 'loans' | 'reports';

export interface CategoryOption {
  label: string;
  type: TransactionType;
}

export const CATEGORIES_BY_TYPE: Record<TransactionType, string[]> = {
  income: ['বেতন', 'ব্যবসা', 'ফ্রিল্যান্সিং', 'বিক্রয়', 'উপহার', 'অন্যান্য আয়'],
  expense: [
    'বাজার ও খাবার',
    'বাসা ভাড়া',
    'যাতায়াত',
    'বিল ও রিচার্জ',
    'চিকিৎসা',
    'শিক্ষা',
    'শপিং',
    'অন্যান্য খরচ',
  ],
  loan_taken: ['ব্যক্তিগত ধার', 'ব্যবসায়িক ঋণ', 'ব্যাংক ঋণ', 'জরুরি প্রয়োজন'],
  loan_repaid: ['ধার পরিশোধ', 'কিস্তি পরিশোধ', 'আংশিক পরিশোধ'],
  loan_given: ['বন্ধুকে ধার', 'দোকান বাকি', 'ব্যবসায়িক পাওনা'],
  loan_collected: ['পাওনা আদায়', 'বাকি আদায়'],
};

export const TYPE_META: Record<
  TransactionType,
  {
    label: string;
    shortLabel: string;
    sign: '+' | '-';
    affectsBalance: 1 | -1;
  }
> = {
  income: {
    label: 'আয়',
    shortLabel: 'আয়',
    sign: '+',
    affectsBalance: 1,
  },
  expense: {
    label: 'ব্যয় / খরচ',
    shortLabel: 'ব্যয়',
    sign: '-',
    affectsBalance: -1,
  },
  loan_taken: {
    label: 'ঋণ গ্রহণ',
    shortLabel: 'ঋণ',
    sign: '+',
    affectsBalance: 1,
  },
  loan_repaid: {
    label: 'ঋণ পরিশোধ',
    shortLabel: 'পরিশোধ',
    sign: '-',
    affectsBalance: -1,
  },
  loan_given: {
    label: 'ধার দেওয়া (পাওনা)',
    shortLabel: 'পাওনা',
    sign: '-',
    affectsBalance: -1,
  },
  loan_collected: {
    label: 'পাওনা আদায়',
    shortLabel: 'আদায়',
    sign: '+',
    affectsBalance: 1,
  },
};
