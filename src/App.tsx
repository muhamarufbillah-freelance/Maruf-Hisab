import {
  ArrowRight,
  BarChart3,
  HandCoins,
  History,
  Home,
  Lock,
  Plus,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {DashboardHero, DashboardMetrics} from './components/DashboardHero';
import {HistoryView} from './components/HistoryView';
import {LoanLedgerView} from './components/LoanLedgerView';
import {ReportsView} from './components/ReportsView';
import {ShortcutGrid} from './components/ShortcutGrid';
import {TopHeader} from './components/TopHeader';
import {TransactionModal} from './components/TransactionModal';
import {WalletBackupModal} from './components/WalletBackupModal';
import {
  ActiveTab,
  AppSettings,
  CATEGORIES_BY_TYPE,
  LedgerState,
  TYPE_META,
  Transaction,
  TransactionType,
} from './types/ledger';
import {formatCount, formatCurrency, getCurrentYearMonth} from './utils/formatters';
import {
  hydrateLatestState,
  loadStateSync,
  persistStateSync,
} from './utils/storage';

const WALLET_PALETTE = ['#0B5D4E', '#0284C7', '#7C3AED', '#D97706', '#DB2777'];

export default function App() {
  const [state, setState] = useState<LedgerState>(() => loadStateSync());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedWalletId, setSelectedWalletId] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentYearMonth()
  );

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [prefillPerson, setPrefillPerson] = useState<string | undefined>(undefined);
  const [prefillAmount, setPrefillAmount] = useState<number | undefined>(undefined);

  // Settings / Wallet / Backup modal state
  const [backupModalOpen, setBackupModalOpen] = useState(false);

  // Hydrate newer state from IndexedDB if available
  useEffect(() => {
    let mounted = true;
    hydrateLatestState().then((newer) => {
      if (mounted && newer) {
        setState(newer);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

  const updateState = (updater: (prev: LedgerState) => LedgerState) => {
    setState((prev) => {
      const next = {
        ...updater(prev),
        updatedAt: Date.now(),
      };
      persistStateSync(next);
      return next;
    });
  };

  // Available months sorted descending
  const availableMonths = useMemo(() => {
    const set = new Set<string>([getCurrentYearMonth()]);
    for (const tx of state.transactions) {
      if (tx.date && tx.date.length >= 7) {
        set.add(tx.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [state.transactions]);

  // Unique person names & titles for smart autocomplete
  const {existingPeople, existingTitles} = useMemo(() => {
    const pSet = new Set<string>();
    const tSet = new Set<string>();
    for (const tx of state.transactions) {
      if (tx.personName?.trim()) pSet.add(tx.personName.trim());
      if (tx.title?.trim()) tSet.add(tx.title.trim());
    }
    return {
      existingPeople: Array.from(pSet).sort(),
      existingTitles: Array.from(tSet).slice(0, 30),
    };
  }, [state.transactions]);

  // Transactions filtered by wallet
  const walletTransactions = useMemo(() => {
    if (selectedWalletId === 'all') return state.transactions;
    return state.transactions.filter((t) => t.walletId === selectedWalletId);
  }, [state.transactions, selectedWalletId]);

  // Transactions filtered by wallet + month
  const periodTransactions = useMemo(() => {
    if (selectedMonth === 'all') return walletTransactions;
    return walletTransactions.filter((t) => t.date.startsWith(selectedMonth));
  }, [walletTransactions, selectedMonth]);

  // Per-wallet balances
  const walletBalances = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of state.wallets) {
      map.set(w.id, w.initialBalance || 0);
    }
    for (const tx of state.transactions) {
      const sign = TYPE_META[tx.type].affectsBalance;
      map.set(tx.walletId, (map.get(tx.walletId) || 0) + sign * tx.amount);
    }
    return map;
  }, [state.wallets, state.transactions]);

  // Computed Dashboard Metrics + Smart Insights
  const {metrics, smartInsights} = useMemo(() => {
    const initialSum = state.wallets
      .filter((w) => selectedWalletId === 'all' || w.id === selectedWalletId)
      .reduce((sum, w) => sum + (w.initialBalance || 0), 0);

    let totalBalance = initialSum;
    let todayNet = 0;
    let todayIncome = 0;
    let todayExpense = 0;

    const now = new Date();
    const todayPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;

    let allTimeLoanTaken = 0;
    let allTimeLoanRepaid = 0;
    let allTimeLoanGiven = 0;
    let allTimeLoanCollected = 0;

    for (const tx of walletTransactions) {
      const sign = TYPE_META[tx.type].affectsBalance;
      totalBalance += sign * tx.amount;
      if (tx.date.startsWith(todayPrefix)) {
        todayNet += sign * tx.amount;
        if (tx.type === 'income') todayIncome += tx.amount;
        if (tx.type === 'expense') todayExpense += tx.amount;
      }
      if (tx.type === 'loan_taken') allTimeLoanTaken += tx.amount;
      if (tx.type === 'loan_repaid') allTimeLoanRepaid += tx.amount;
      if (tx.type === 'loan_given') allTimeLoanGiven += tx.amount;
      if (tx.type === 'loan_collected') allTimeLoanCollected += tx.amount;
    }

    let totalIncome = 0;
    let totalExpense = 0;
    let totalLoanTaken = 0;
    let totalLoanRepaid = 0;
    let totalLoanGiven = 0;
    let totalLoanCollected = 0;
    const expCatMap = new Map<string, number>();

    for (const tx of periodTransactions) {
      if (tx.type === 'income') totalIncome += tx.amount;
      if (tx.type === 'expense') {
        totalExpense += tx.amount;
        expCatMap.set(tx.category, (expCatMap.get(tx.category) || 0) + tx.amount);
      }
      if (tx.type === 'loan_taken') totalLoanTaken += tx.amount;
      if (tx.type === 'loan_repaid') totalLoanRepaid += tx.amount;
      if (tx.type === 'loan_given') totalLoanGiven += tx.amount;
      if (tx.type === 'loan_collected') totalLoanCollected += tx.amount;
    }

    const daysElapsed = Math.max(1, now.getDate());
    const dailyAvgExpense = Math.round(totalExpense / daysElapsed);
    const expenseRatioPct =
      totalIncome > 0
        ? Math.min(100, Math.round((totalExpense / totalIncome) * 100))
        : totalExpense > 0
        ? 100
        : 0;

    let topExpenseCategory = '';
    let topExpenseAmount = 0;
    for (const [cat, amt] of expCatMap.entries()) {
      if (amt > topExpenseAmount) {
        topExpenseAmount = amt;
        topExpenseCategory = cat;
      }
    }

    return {
      metrics: {
        totalBalance,
        todayNet,
        totalIncome,
        totalExpense,
        totalLoanTaken,
        totalLoanRepaid,
        remainingDebt: Math.max(0, allTimeLoanTaken - allTimeLoanRepaid),
        totalLoanGiven,
        totalLoanCollected,
        remainingReceivable: Math.max(0, allTimeLoanGiven - allTimeLoanCollected),
        entryCount: periodTransactions.length,
      },
      smartInsights: {
        todayIncome,
        todayExpense,
        dailyAvgExpense,
        expenseRatioPct,
        topExpenseCategory,
        topExpenseAmount,
      },
    };
  }, [state.wallets, selectedWalletId, walletTransactions, periodTransactions]);

  const hasSampleData = useMemo(
    () => state.transactions.some((t) => t.isSample),
    [state.transactions]
  );

  // Handlers
  const openCreateModal = (
    type: TransactionType = 'expense',
    person?: string,
    amount?: number
  ) => {
    setEditingTx(null);
    setTxModalType(type);
    setPrefillPerson(person);
    setPrefillAmount(amount);
    setTxModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalType(tx.type);
    setPrefillPerson(undefined);
    setPrefillAmount(undefined);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
    newCustomCategory?: string
  ) => {
    const now = Date.now();
    updateState((prev) => {
      let nextCustomCategories = prev.customCategories;
      if (newCustomCategory) {
        const builtIns = CATEGORIES_BY_TYPE[data.type] || [];
        const existingCustoms = prev.customCategories?.[data.type] || [];
        if (
          !builtIns.includes(newCustomCategory) &&
          !existingCustoms.includes(newCustomCategory)
        ) {
          nextCustomCategories = {
            ...prev.customCategories,
            [data.type]: [...existingCustoms, newCustomCategory],
          };
        }
      }

      if (existingId) {
        return {
          ...prev,
          customCategories: nextCustomCategories,
          transactions: prev.transactions.map((t) =>
            t.id === existingId ? {...t, ...data, updatedAt: now} : t
          ),
        };
      }

      const newTx: Transaction = {
        ...data,
        id: `tx-${now}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...prev,
        customCategories: nextCustomCategories,
        transactions: [newTx, ...prev.transactions],
      };
    });
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    updateState((prev) => ({
      ...prev,
      settings: {...prev.settings, ...partial},
    }));
  };

  const handleAddWallet = (name: string) => {
    const id = `wallet-${Date.now()}`;
    const color = WALLET_PALETTE[state.wallets.length % WALLET_PALETTE.length];
    updateState((prev) => ({
      ...prev,
      wallets: [
        ...prev.wallets,
        {id, name, icon: 'savings', initialBalance: 0, color},
      ],
    }));
  };

  const handleClearSampleData = () => {
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => !t.isSample),
    }));
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-28 transition-colors">
      <TopHeader
        userName={state.settings.userName}
        darkMode={state.settings.darkMode}
        onGoHome={() => setActiveTab('home')}
        onToggleDarkMode={() =>
          handleUpdateSettings({darkMode: !state.settings.darkMode})
        }
        onOpenSettings={() => setBackupModalOpen(true)}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-5">
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Hero Dashboard */}
            <DashboardHero
              metrics={metrics}
              wallets={state.wallets}
              selectedWalletId={selectedWalletId}
              onSelectWallet={setSelectedWalletId}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              onSelectMonth={setSelectedMonth}
              hideBalances={state.settings.hideBalances}
              onToggleHideBalances={() =>
                handleUpdateSettings({hideBalances: !state.settings.hideBalances})
              }
              digitLocale={state.settings.digitLocale}
            />

            {/* Quick Action Shortcuts */}
            <ShortcutGrid
              onAddTransaction={(type) => openCreateModal(type)}
              onOpenHistory={() => setActiveTab('history')}
              onOpenLoans={() => setActiveTab('loans')}
              onOpenReports={() => setActiveTab('reports')}
              onOpenWallets={() => setBackupModalOpen(true)}
            />

            {/* Smart Financial Insights & Wallet Snapshot (No raw transactions feed on Home) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Smart Cashflow & Spending Health */}
              <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0B5D4E] dark:text-emerald-400 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      স্মার্ট হিসাব বিশ্লেষণ
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B5D4E] dark:text-emerald-400">
                    <Lock className="w-3 h-3" />
                    <span>ডাটা সুরক্ষিত</span>
                  </span>
                </div>

                {/* Income vs Expense Ratio Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 dark:text-slate-400">
                      আয়ের তুলনায় খরচ
                    </span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCount(smartInsights.expenseRatioPct, state.settings.digitLocale)}% খরচ হয়েছে
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        smartInsights.expenseRatioPct > 85
                          ? 'bg-rose-500'
                          : smartInsights.expenseRatioPct > 60
                          ? 'bg-amber-500'
                          : 'bg-[#0B5D4E] dark:bg-emerald-500'
                      }`}
                      style={{width: `${smartInsights.expenseRatioPct}%`}}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      আজকের আয়
                    </p>
                    <p className="mt-1 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(
                        smartInsights.todayIncome,
                        state.settings.digitLocale,
                        {masked: state.settings.hideBalances}
                      )}
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      আজকের খরচ
                    </p>
                    <p className="mt-1 text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                      {formatCurrency(
                        smartInsights.todayExpense,
                        state.settings.digitLocale,
                        {masked: state.settings.hideBalances}
                      )}
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      দৈনিক গড় ব্যয়
                    </p>
                    <p className="mt-1 text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(
                        smartInsights.dailyAvgExpense,
                        state.settings.digitLocale,
                        {masked: state.settings.hideBalances}
                      )}
                    </p>
                  </div>
                </div>

                {smartInsights.topExpenseCategory && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    সর্বোচ্চ খরচের খাত:{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {smartInsights.topExpenseCategory}
                    </span>{' '}
                    (
                    <span className="tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                      {formatCurrency(
                        smartInsights.topExpenseAmount,
                        state.settings.digitLocale,
                        {masked: state.settings.hideBalances}
                      )}
                    </span>
                    )
                  </p>
                )}
              </section>

              {/* Wallet Balances + Smart History & Loan Quick Actions */}
              <div className="space-y-4">
                <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      ওয়ালেট ব্যালেন্স
                    </h2>
                    <button
                      type="button"
                      onClick={() => setBackupModalOpen(true)}
                      className="text-xs font-semibold text-[#0B5D4E] dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      ওয়ালেট ও ব্যাকআপ
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {state.wallets.map((w) => {
                      const bal = walletBalances.get(w.id) || 0;
                      const isSelected = selectedWalletId === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() =>
                            setSelectedWalletId(isSelected ? 'all' : w.id)
                          }
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-[#0B5D4E] dark:border-emerald-500'
                              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-800 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
                              style={{backgroundColor: w.color}}
                            >
                              <WalletIcon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                              {w.name}
                            </span>
                          </div>
                          <p className="mt-2 text-sm sm:text-base font-bold tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(bal, state.settings.digitLocale, {
                              masked: state.settings.hideBalances,
                            })}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="flex items-center justify-between gap-2 px-4 min-h-[52px] rounded-2xl bg-[#0B5D4E] hover:bg-[#094D40] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <History className="w-4 h-4" />
                      <span>হিস্টোরি (১ সপ্তাহ / মাস)</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('loans')}
                    className="flex items-center justify-between gap-2 px-4 min-h-[52px] rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <HandCoins className="w-4 h-4" />
                      <span>
                        বাকি ঋণ:{' '}
                        {formatCurrency(
                          metrics.remainingDebt,
                          state.settings.digitLocale,
                          {masked: state.settings.hideBalances}
                        )}
                      </span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {hasSampleData && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  শুরুর নমুনা এন্ট্রি দেখানো হচ্ছে — আপনার নিজের সব হিসাব স্থায়ীভাবে সেভ থাকবে ও মুছা যাবে না।
                </p>
                <button
                  type="button"
                  onClick={handleClearSampleData}
                  className="text-xs font-semibold text-[#0B5D4E] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  নমুনা ডাটা সরান
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            transactions={state.transactions}
            wallets={state.wallets}
            digitLocale={state.settings.digitLocale}
            hideBalances={state.settings.hideBalances}
            onEdit={openEditModal}
            onQuickAdd={() => openCreateModal('expense')}
          />
        )}

        {activeTab === 'loans' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                ঋণ ও দেনা-পাওনা খাতা
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                কার কাছে কত ঋণ নেওয়া আছে, কত পরিশোধ করেছেন এবং পাওনার বিস্তারিত হিসাব
              </p>
            </div>

            <LoanLedgerView
              transactions={walletTransactions}
              digitLocale={state.settings.digitLocale}
              hideBalances={state.settings.hideBalances}
              onAddLoanAction={(type, person, amount) =>
                openCreateModal(type, person, amount)
              }
            />
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                আয়-ব্যয় ও ওয়ালেট রিপোর্ট
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                মাসভিত্তিক মোট খরচ, আয়, ঋণ এবং ওয়ালেটের বর্তমান স্থিতি
              </p>
            </div>

            <ReportsView
              transactions={state.transactions}
              wallets={state.wallets}
              digitLocale={state.settings.digitLocale}
              hideBalances={state.settings.hideBalances}
            />
          </div>
        )}
      </main>

      {/* Bottom Icon Navigation Dock */}
      <nav
        aria-label="নিচের আইকন নেভিগেশন"
        className="fixed bottom-0 left-0 right-0 md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-lg z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t md:border border-slate-200 dark:border-slate-800 md:rounded-2xl md:shadow-xl pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'home'
                ? 'text-[#0B5D4E] dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] mt-1 whitespace-nowrap">হোম</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'history'
                ? 'text-[#0B5D4E] dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="text-[10px] mt-1 whitespace-nowrap">হিস্টোরি</span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => openCreateModal('expense')}
              aria-label="নতুন হিসাব যোগ করুন"
              className="w-12 h-12 -mt-4 rounded-2xl bg-[#0B5D4E] hover:bg-[#094D40] text-white shadow-lg shadow-emerald-950/25 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('loans')}
            className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'loans'
                ? 'text-[#0B5D4E] dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <HandCoins className="w-5 h-5" />
            <span className="text-[10px] mt-1 whitespace-nowrap">ঋণ খাতা</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'reports'
                ? 'text-[#0B5D4E] dark:text-emerald-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px] mt-1 whitespace-nowrap">রিপোর্ট</span>
          </button>
        </div>
      </nav>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={txModalOpen}
        initialType={txModalType}
        editingTransaction={editingTx}
        prefillPersonName={prefillPerson}
        prefillAmount={prefillAmount}
        wallets={state.wallets}
        customCategories={state.customCategories}
        existingPeople={existingPeople}
        existingTitles={existingTitles}
        digitLocale={state.settings.digitLocale}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTransaction}
      />

      {/* Profile, Wallets & Offline Backup Modal */}
      <WalletBackupModal
        isOpen={backupModalOpen}
        state={state}
        onClose={() => setBackupModalOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onAddWallet={handleAddWallet}
        onRestoreState={(nextState) => {
          setState(nextState);
          persistStateSync(nextState);
        }}
        onClearSampleData={handleClearSampleData}
      />
    </div>
  );
}
