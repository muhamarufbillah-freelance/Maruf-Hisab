import {LedgerState, Transaction, TransactionType, Wallet} from '../types/ledger';

const STORAGE_KEY = 'maruf_hisab_khata_state_v1';
const MIRROR_KEY = 'maruf_hisab_khata_mirror_v1';
const IDB_NAME = 'MarufHisabKhataDB';
const IDB_VERSION = 1;
const IDB_STORE = 'ledger_store';
const IDB_KEY = 'primary_state';

export const EMPTY_CUSTOM_CATEGORIES: Record<TransactionType, string[]> = {
  income: [],
  expense: [],
  loan_taken: [],
  loan_repaid: [],
  loan_given: [],
  loan_collected: [],
};

function normalizeState(raw: Partial<LedgerState>): LedgerState {
  return {
    version: 1,
    hasInitialized: true,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    wallets: Array.isArray(raw.wallets) && raw.wallets.length > 0 ? raw.wallets : DEFAULT_WALLETS,
    transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
    customCategories: {
      ...EMPTY_CUSTOM_CATEGORIES,
      ...(raw.customCategories || {}),
    },
    settings: {
      userName: raw.settings?.userName || 'মারুফ',
      digitLocale: raw.settings?.digitLocale === 'en' ? 'en' : 'bn',
      hideBalances: Boolean(raw.settings?.hideBalances),
      darkMode: Boolean(raw.settings?.darkMode),
    },
  };
}

export const USER_PROFILE_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-12-13_at_8.55.17_PM__1__c360ad8c.jpeg';

export const DEFAULT_WALLETS: Wallet[] = [
  {id: 'cash', name: 'নগদ টাকা', icon: 'cash', initialBalance: 0, color: '#0B5D4E'},
  {id: 'bkash', name: 'বিকাশ / নগদ', icon: 'mobile', initialBalance: 0, color: '#D946EF'},
  {id: 'bank', name: 'ব্যাংক একাউন্ট', icon: 'bank', initialBalance: 0, color: '#0284C7'},
];

function buildStarterTransactions(): Transaction[] {
  const now = Date.now();
  const today = new Date();
  const fmt = (daysAgo: number, hour: number, minute: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day}T${hh}:${mm}`;
  };

  return [
    {
      id: 'sample-1',
      type: 'income',
      amount: 35000,
      title: 'মাসিক বেতন ও বোনাস',
      category: 'বেতন',
      walletId: 'bank',
      date: fmt(2, 11, 30),
      note: 'চলতি মাসের বেতন জমা',
      isSample: true,
      createdAt: now - 400000,
      updatedAt: now - 400000,
    },
    {
      id: 'sample-2',
      type: 'expense',
      amount: 2450,
      title: 'সাপ্তাহিক কাঁচাবাজার ও গ্রোসারি',
      category: 'বাজার ও খাবার',
      walletId: 'cash',
      date: fmt(1, 18, 15),
      note: 'চাল, ডাল, সবজি ও মাছ',
      isSample: true,
      createdAt: now - 300000,
      updatedAt: now - 300000,
    },
    {
      id: 'sample-3',
      type: 'loan_taken',
      amount: 10000,
      title: 'ব্যবসায়িক কাজের জন্য ধার',
      category: 'ব্যক্তিগত ধার',
      walletId: 'bkash',
      personName: 'রাকিব হাসান',
      date: fmt(1, 14, 20),
      note: 'মাস শেষে ফেরত দেওয়ার শর্তে',
      isSample: true,
      createdAt: now - 200000,
      updatedAt: now - 200000,
    },
    {
      id: 'sample-4',
      type: 'loan_repaid',
      amount: 4000,
      title: 'রাকিব ভাইকে আংশিক পরিশোধ',
      category: 'আংশিক পরিশোধ',
      walletId: 'bkash',
      personName: 'রাকিব হাসান',
      date: fmt(0, 16, 45),
      note: 'বিকাশ সেন্ড মানি',
      isSample: true,
      createdAt: now - 100000,
      updatedAt: now - 100000,
    },
    {
      id: 'sample-5',
      type: 'income',
      amount: 8500,
      title: 'ফ্রিল্যান্স ডিজাইন প্রজেক্ট',
      category: 'ফ্রিল্যান্সিং',
      walletId: 'bkash',
      date: fmt(0, 19, 10),
      note: 'ক্লায়েন্ট পেমেন্ট',
      isSample: true,
      createdAt: now - 50000,
      updatedAt: now - 50000,
    },
    {
      id: 'sample-6',
      type: 'expense',
      amount: 1200,
      title: 'বিদ্যুৎ ও ইন্টারনেট বিল',
      category: 'বিল ও রিচার্জ',
      walletId: 'bkash',
      date: fmt(0, 20, 5),
      note: 'মাসিক ইউটিলিটি বিল',
      isSample: true,
      createdAt: now - 25000,
      updatedAt: now - 25000,
    },
  ];
}

export function createInitialState(withSampleData = true): LedgerState {
  return {
    version: 1,
    hasInitialized: true,
    updatedAt: Date.now(),
    wallets: DEFAULT_WALLETS,
    transactions: withSampleData ? buildStarterTransactions() : [],
    customCategories: {...EMPTY_CUSTOM_CATEGORIES},
    settings: {
      userName: 'মারুফ',
      digitLocale: 'bn',
      hideBalances: false,
      darkMode: false,
    },
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveStateToIDB(state: LedgerState): Promise<void> {
  try {
    const db = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // IndexedDB unavailable in private mode; localStorage remains active
  }
}

export async function loadStateFromIDB(): Promise<LedgerState | null> {
  try {
    const db = await openIDB();
    const result = await new Promise<LedgerState | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as LedgerState) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export function loadStateSync(): LedgerState {
  for (const key of [STORAGE_KEY, MIRROR_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LedgerState>;
        if (parsed && Array.isArray(parsed.transactions) && Array.isArray(parsed.wallets)) {
          return normalizeState(parsed);
        }
      }
    } catch {
      // Try mirror or fall back
    }
  }
  const fresh = createInitialState(true);
  persistStateSync(fresh);
  return fresh;
}

export function persistStateSync(state: LedgerState): void {
  const serialized = JSON.stringify(state);
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
    localStorage.setItem(MIRROR_KEY, serialized);
  } catch {
    // Ignore quota errors on localStorage; IndexedDB handles larger payloads
  }
  void saveStateToIDB(state);
}

export async function hydrateLatestState(): Promise<LedgerState | null> {
  void requestPersistentStorage();
  const idbRaw = await loadStateFromIDB();
  const idbState = idbRaw ? normalizeState(idbRaw) : null;
  let lsState: LedgerState | null = null;
  for (const key of [STORAGE_KEY, MIRROR_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LedgerState>;
        if (parsed && Array.isArray(parsed.transactions)) {
          lsState = normalizeState(parsed);
          break;
        }
      }
    } catch {
      lsState = null;
    }
  }

  if (idbState && (!lsState || idbState.updatedAt > lsState.updatedAt)) {
    const serialized = JSON.stringify(idbState);
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
      localStorage.setItem(MIRROR_KEY, serialized);
    } catch {
      // ignore
    }
    return idbState;
  }

  if (lsState && (!idbState || lsState.updatedAt > idbState.updatedAt)) {
    void saveStateToIDB(lsState);
  }
  return null;
}

export function exportStateAsJSON(state: LedgerState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `maruf-hisab-khata-backup-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportTransactionsAsCSV(
  transactions: Transaction[],
  wallets: Wallet[]
): void {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const headers = ['তারিখ', 'ধরণ', 'শিরোনাম', 'ক্যাটাগরি', 'ওয়ালেট', 'ব্যক্তি', 'পরিমাণ (৳)', 'নোট'];
  const rows = transactions.map((t) => [
    t.date.replace('T', ' '),
    t.type,
    `"${(t.title || '').replace(/"/g, '""')}"`,
    `"${(t.category || '').replace(/"/g, '""')}"`,
    `"${(walletMap.get(t.walletId) || t.walletId).replace(/"/g, '""')}"`,
    `"${(t.personName || '').replace(/"/g, '""')}"`,
    String(t.amount),
    `"${(t.note || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `maruf-hisab-khata-${dateTag}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateImportedState(data: unknown): LedgerState | null {
  if (!data || typeof data !== 'object') return null;
  const candidate = data as Partial<LedgerState>;
  if (!Array.isArray(candidate.transactions) || !Array.isArray(candidate.wallets)) {
    return null;
  }
  return normalizeState({
    ...candidate,
    updatedAt: Date.now(),
  });
}
