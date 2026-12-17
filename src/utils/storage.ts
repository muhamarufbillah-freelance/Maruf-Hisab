import {
  DEFAULT_AVATAR_URL,
  DeleteSectionKey,
  LedgerState,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/ledger';
import {normalizeDigits} from './formatters';

const PRIMARY_LS_KEY = 'maruf_hisab_khata_v1';
const MIRROR_LS_KEY = 'maruf_hisab_khata_mirror_v1';
const IDB_NAME = 'MarufHisabKhataDB';
const IDB_STORE = 'ledger_store';
const IDB_RECORD_KEY = 'main_state';

export const DEFAULT_DELETE_PIN = '1234';

function daysAgoIso(days: number, hour = 11, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createInitialWallets(): Wallet[] {
  return [
    {
      id: 'w-cash',
      name: 'নগদ ক্যাশ',
      type: 'cash',
      openingBalance: 12500,
      color: '#0B5D4E',
    },
    {
      id: 'w-bkash',
      name: 'বিকাশ',
      type: 'bkash',
      openingBalance: 8400,
      color: '#E2136E',
    },
    {
      id: 'w-nagad',
      name: 'নগদ',
      type: 'nagad',
      openingBalance: 5200,
      color: '#F26522',
    },
    {
      id: 'w-bank',
      name: 'ব্যাংক অ্যাকাউন্ট',
      type: 'bank',
      openingBalance: 35000,
      color: '#2563EB',
    },
  ];
}

export function createSampleTransactions(): Transaction[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'tx-sample-1',
      type: 'income',
      amount: 32000,
      title: 'মাসিক বেতন ও ভাতা',
      category: 'বেতন',
      walletId: 'w-bank',
      note: 'চলতি মাসের মূল বেতন',
      date: daysAgoIso(12, 10, 15),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-2',
      type: 'income',
      amount: 9500,
      title: 'ফ্রিল্যান্স ডিজাইন প্রজেক্ট',
      category: 'ফ্রিল্যান্স',
      walletId: 'w-bkash',
      note: 'ক্লায়েন্ট পেমেন্ট',
      date: daysAgoIso(6, 17, 40),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-3',
      type: 'expense',
      amount: 12000,
      title: 'বাসা ভাড়া পরিশোধ',
      category: 'বাসা ভাড়া',
      walletId: 'w-bank',
      date: daysAgoIso(10, 12, 0),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-4',
      type: 'expense',
      amount: 2450,
      title: 'সাপ্তাহিক বাজার ও মুদি',
      category: 'বাজার ও খাবার',
      walletId: 'w-cash',
      date: daysAgoIso(3, 18, 20),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-5',
      type: 'expense',
      amount: 680,
      title: 'মোবাইল ও ওয়াইফাই বিল',
      category: 'বিল ও রিচার্জ',
      walletId: 'w-nagad',
      date: daysAgoIso(1, 14, 10),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-6',
      type: 'loan_taken',
      amount: 8000,
      title: 'দোকানের মালামালের জন্য ঋণ',
      category: 'ব্যক্তিগত ঋণ',
      walletId: 'w-cash',
      person: 'করিম ভাই',
      note: 'মাসের শেষে ফেরত দেওয়ার শর্তে',
      date: daysAgoIso(9, 16, 0),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-7',
      type: 'loan_repaid',
      amount: 3000,
      title: 'আংশিক ঋণ পরিশোধ',
      category: 'ঋণ পরিশোধ',
      walletId: 'w-bkash',
      person: 'করিম ভাই',
      date: daysAgoIso(2, 19, 5),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-8',
      type: 'loan_given',
      amount: 4000,
      title: 'জরুরি প্রয়োজনে ধার দেওয়া',
      category: 'বন্ধুকে ধার',
      walletId: 'w-nagad',
      person: 'রাকিব',
      date: daysAgoIso(5, 13, 25),
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'tx-sample-9',
      type: 'loan_received',
      amount: 1500,
      title: 'পাওনা টাকার আংশিক আদায়',
      category: 'পাওনা আদায়',
      walletId: 'w-bkash',
      person: 'রাকিব',
      date: daysAgoIso(0, 10, 45),
      createdAt: nowIso,
      isSample: true,
    },
  ];
}

export function createDefaultState(): LedgerState {
  return {
    profile: {
      name: 'মারুফ হাসান',
      subtitle: 'ব্যক্তিগত ও ব্যবসার স্মার্ট হিসাব খাতা',
      avatarUrl: DEFAULT_AVATAR_URL,
    },
    wallets: createInitialWallets(),
    transactions: createSampleTransactions(),
    customCategories: {},
    settings: {
      darkMode: false,
      hideBalances: false,
      numberFormat: 'bn',
      deletePin: DEFAULT_DELETE_PIN,
    },
    lastSavedAt: new Date().toISOString(),
  };
}

export function normalizeState(raw: Partial<LedgerState> | null | undefined): LedgerState {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const pinRaw = normalizeDigits(String(raw.settings?.deletePin ?? '')).replace(/\D/g, '');
  const validPin = pinRaw.length === 4 ? pinRaw : DEFAULT_DELETE_PIN;

  return {
    profile: {
      name: raw.profile?.name?.trim() || def.profile.name,
      subtitle: raw.profile?.subtitle?.trim() || def.profile.subtitle,
      avatarUrl: raw.profile?.avatarUrl || DEFAULT_AVATAR_URL,
    },
    wallets:
      Array.isArray(raw.wallets) && raw.wallets.length > 0 ? raw.wallets : def.wallets,
    transactions: Array.isArray(raw.transactions) ? raw.transactions : def.transactions,
    customCategories:
      raw.customCategories && typeof raw.customCategories === 'object'
        ? raw.customCategories
        : {},
    settings: {
      darkMode: Boolean(raw.settings?.darkMode),
      hideBalances: Boolean(raw.settings?.hideBalances),
      numberFormat: raw.settings?.numberFormat === 'en' ? 'en' : 'bn',
      deletePin: validPin,
    },
    lastSavedAt: raw.lastSavedAt || new Date().toISOString(),
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readFromIndexedDB(): Promise<LedgerState | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_RECORD_KEY);
      req.onsuccess = () => resolve(req.result ? normalizeState(req.result) : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function writeToIndexedDB(state: LedgerState): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, IDB_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Fallback is handled by primary + mirror localStorage
  }
}

export async function requestPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
}

export async function loadLedgerState(): Promise<LedgerState> {
  void requestPersistentStorage();
  const idbData = await readFromIndexedDB();
  if (idbData) {
    try {
      const serialized = JSON.stringify(idbData);
      localStorage.setItem(PRIMARY_LS_KEY, serialized);
      localStorage.setItem(MIRROR_LS_KEY, serialized);
    } catch {
      // Ignore storage quota errors
    }
    return idbData;
  }

  for (const key of [PRIMARY_LS_KEY, MIRROR_LS_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = normalizeState(JSON.parse(raw));
        await writeToIndexedDB(parsed);
        return parsed;
      }
    } catch {
      // Try next storage layer
    }
  }

  const initial = createDefaultState();
  await saveLedgerState(initial);
  return initial;
}

export async function saveLedgerState(state: LedgerState): Promise<void> {
  const stamped: LedgerState = {
    ...state,
    lastSavedAt: new Date().toISOString(),
  };
  try {
    const serialized = JSON.stringify(stamped);
    localStorage.setItem(PRIMARY_LS_KEY, serialized);
    localStorage.setItem(MIRROR_LS_KEY, serialized);
  } catch {
    // Ignore localStorage quota failure
  }
  await writeToIndexedDB(stamped);
}

export function getWalletBalance(
  wallet: Wallet,
  transactions: Transaction[]
): number {
  let balance = wallet.openingBalance;
  for (const tx of transactions) {
    if (tx.walletId !== wallet.id) continue;
    if (
      tx.type === 'income' ||
      tx.type === 'loan_taken' ||
      tx.type === 'loan_received'
    ) {
      balance += tx.amount;
    } else {
      balance -= tx.amount;
    }
  }
  return balance;
}

export function applySectionDeletion(
  state: LedgerState,
  sections: DeleteSectionKey[]
): LedgerState {
  if (sections.length === 0) return state;

  const sectionSet = new Set(sections);
  let nextTransactions = [...state.transactions];
  let nextCustomCategories = {...state.customCategories};

  if (sectionSet.has('all_transactions')) {
    nextTransactions = [];
  } else {
    const txTypesToDelete = new Set<TransactionType>();
    const candidateTypes: TransactionType[] = [
      'income',
      'expense',
      'loan_taken',
      'loan_repaid',
      'loan_given',
      'loan_received',
    ];
    for (const t of candidateTypes) {
      if (sectionSet.has(t)) {
        txTypesToDelete.add(t);
      }
    }

    nextTransactions = nextTransactions.filter((tx) => {
      if (sectionSet.has('sample_only') && tx.isSample) return false;
      if (txTypesToDelete.has(tx.type)) return false;
      return true;
    });
  }

  if (sectionSet.has('custom_categories')) {
    nextCustomCategories = {};
  }

  return {
    ...state,
    transactions: nextTransactions,
    customCategories: nextCustomCategories,
    lastSavedAt: new Date().toISOString(),
  };
}

export function exportLedgerJSON(state: LedgerState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `maruf-hisab-khata-backup-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsCSV(
  transactions: Transaction[],
  wallets: Wallet[],
  filenamePrefix = 'maruf-hisab-khata'
): void {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const headers = ['তারিখ', 'ধরন', 'শিরোনাম', 'ক্যাটাগরি', 'ওয়ালেট', 'ব্যক্তি', 'পরিমাণ (টাকা)', 'নোট'];
  const typeLabelMap: Record<TransactionType, string> = {
    income: 'আয়',
    expense: 'ব্যয়',
    loan_taken: 'ঋণ নেওয়া',
    loan_repaid: 'ঋণ পরিশোধ',
    loan_given: 'ধার দেওয়া',
    loan_received: 'পাওনা আদায়',
  };

  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    escapeCsv(new Date(tx.date).toLocaleString('bn-BD')),
    escapeCsv(typeLabelMap[tx.type]),
    escapeCsv(tx.title),
    escapeCsv(tx.category),
    escapeCsv(walletMap.get(tx.walletId) || 'অন্যান্য'),
    escapeCsv(tx.person || ''),
    escapeCsv(tx.amount),
    escapeCsv(tx.note || ''),
  ]);

  const bom = '\uFEFF';
  const csvContent = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([bom + csvContent], {type: 'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${filenamePrefix}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
