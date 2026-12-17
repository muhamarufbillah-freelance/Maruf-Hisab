import React, {useEffect, useMemo, useState} from 'react';
import {
  BarChart3,
  Clock,
  HandCoins,
  Home,
  Plus,
  Sparkles,
} from 'lucide-react';
import {DashboardHero} from './components/DashboardHero';
import {HistoryView} from './components/HistoryView';
import {LoanLedgerView} from './components/LoanLedgerView';
import {ReportsView} from './components/ReportsView';
import {ShortcutGrid} from './components/ShortcutGrid';
import {TopHeader} from './components/TopHeader';
import {TransactionModal} from './components/TransactionModal';
import {WalletBackupModal} from './components/WalletBackupModal';
import {usePWAInstall} from './hooks/usePWAInstall';
import {
  ActiveTab,
  DeleteSectionKey,
  LedgerState,
  Transaction,
  TransactionType,
  Wallet,
} from './types/ledger';
import {formatTaka, getCurrentYearMonth} from './utils/formatters';
import {
  applySectionDeletion,
  createDefaultState,
  getWalletBalance,
  loadLedgerState,
  saveLedgerState,
} from './utils/storage';

export function App() {
  const [state, setState] = useState<LedgerState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedWalletId, setSelectedWalletId] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalInitialType, setTxModalInitialType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const {isInstallable, isInstalled, install} = usePWAInstall();

  useEffect(() => {
    let active = true;
    void loadLedgerState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveLedgerState(state);
  }, [state, hydrated]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const availableMonths = useMemo(() => {
    const set = new Set<string>([getCurrentYearMonth()]);
    for (const tx of state.transactions) {
      if (tx.date && tx.date.length >= 7) {
        set.add(tx.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [state.transactions]);

  const knownPeople = useMemo(() => {
    const set = new Set<string>();
    for (const tx of state.transactions) {
      if (tx.person?.trim()) set.add(tx.person.trim());
    }
    return Array.from(set);
  }, [state.transactions]);

  const dashboardMetrics = useMemo(() => {
    const activeWallets =
      selectedWalletId === 'all'
        ? state.wallets
        : state.wallets.filter((w) => w.id === selectedWalletId);

    const totalBalance = activeWallets.reduce(
      (sum, w) => sum + getWalletBalance(w, state.transactions),
      0
    );

    const periodTxs = state.transactions.filter((tx) => {
      if (selectedWalletId !== 'all' && tx.walletId !== selectedWalletId) return false;
      if (selectedMonth !== 'all' && !tx.date.startsWith(selectedMonth)) return false;
      return true;
    });

    let incomeTotal = 0;
    let expenseTotal = 0;
    let loanTakenTotal = 0;
    let loanRepaidTotal = 0;
    let loanGivenTotal = 0;
    let loanReceivedTotal = 0;

    for (const tx of periodTxs) {
      if (tx.type === 'income') incomeTotal += tx.amount;
      if (tx.type === 'expense') expenseTotal += tx.amount;
      if (tx.type === 'loan_taken') loanTakenTotal += tx.amount;
      if (tx.type === 'loan_repaid') loanRepaidTotal += tx.amount;
      if (tx.type === 'loan_given') loanGivenTotal += tx.amount;
      if (tx.type === 'loan_received') loanReceivedTotal += tx.amount;
    }

    return {
      totalBalance,
      incomeTotal,
      expenseTotal,
      loanTakenTotal,
      loanRepaidTotal,
      loanRemaining: Math.max(0, loanTakenTotal - loanRepaidTotal),
      loanGivenTotal,
      loanReceivedTotal,
      receivableRemaining: Math.max(0, loanGivenTotal - loanReceivedTotal),
    };
  }, [state.wallets, state.transactions, selectedWalletId, selectedMonth]);

  const openAddModal = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setTxModalInitialType(type);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (
    payload: Omit<Transaction, 'id' | 'createdAt'>,
    editingId?: string,
    newCustomCategory?: string
  ) => {
    setState((prev) => {
      const nextCustom = {...prev.customCategories};
      if (newCustomCategory) {
        const list = nextCustom[payload.type] || [];
        if (!list.includes(newCustomCategory)) {
          nextCustom[payload.type] = [newCustomCategory, ...list];
        }
      }

      let nextTransactions: Transaction[];
      if (editingId) {
        nextTransactions = prev.transactions.map((tx) =>
          tx.id === editingId ? {...tx, ...payload, isSample: false} : tx
        );
      } else {
        const created: Transaction = {
          ...payload,
          id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
        };
        nextTransactions = [created, ...prev.transactions];
      }

      return {
        ...prev,
        transactions: nextTransactions,
        customCategories: nextCustom,
      };
    });
    setTxModalOpen(false);
    setEditingTx(null);
    showToast(editingId ? 'হিসাব আপডেট হয়েছে।' : 'নতুন হিসাব সংরক্ষিত হয়েছে।');
  };

  const handleDeleteTransactionsByIds = (ids: string[]) => {
    const idSet = new Set(ids);
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => !idSet.has(tx.id)),
    }));
    showToast(`${ids.length}টি এন্ট্রি পিন যাচাইয়ের মাধ্যমে মুছে ফেলা হয়েছে।`);
  };

  const handleDeleteSections = (sections: DeleteSectionKey[]) => {
    setState((prev) => applySectionDeletion(prev, sections));
    showToast('নির্বাচিত সেকশনের ডাটা মুছে ফেলা হয়েছে।');
  };

  const insightMessage = useMemo(() => {
    if (dashboardMetrics.incomeTotal === 0 && dashboardMetrics.expenseTotal === 0) {
      return 'নতুন আয় বা খরচ যোগ করতে নিচের (+) বাটনে ট্যাপ করুন।';
    }
    const net = dashboardMetrics.incomeTotal - dashboardMetrics.expenseTotal;
    if (net >= 0) {
      return `এই সময়ে আপনার সঞ্চয় ${formatTaka(
        net,
        state.settings.numberFormat,
        state.settings.hideBalances
      )}।`;
    }
    return `আয়ের চেয়ে ${formatTaka(
      Math.abs(net),
      state.settings.numberFormat,
      state.settings.hideBalances
    )} বেশি খরচ হয়েছে।`;
  }, [dashboardMetrics, state.settings.numberFormat, state.settings.hideBalances]);

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#111827] dark:bg-[#0D1311] dark:text-[#ECF3F0]">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col pb-24">
        <TopHeader
          profile={state.profile}
          darkMode={state.settings.darkMode}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          onToggleDarkMode={() =>
            setState((prev) => ({
              ...prev,
              settings: {...prev.settings, darkMode: !prev.settings.darkMode},
            }))
          }
          onInstallApp={() => {
            void install();
          }}
          onOpenSettings={() => setSettingsModalOpen(true)}
        />

        <main className="flex-1 space-y-5 px-4 pt-2 sm:px-6">
          {activeTab === 'home' && (
            <>
              <DashboardHero
                totalBalance={dashboardMetrics.totalBalance}
                incomeTotal={dashboardMetrics.incomeTotal}
                expenseTotal={dashboardMetrics.expenseTotal}
                loanTakenTotal={dashboardMetrics.loanTakenTotal}
                loanRepaidTotal={dashboardMetrics.loanRepaidTotal}
                loanRemaining={dashboardMetrics.loanRemaining}
                loanGivenTotal={dashboardMetrics.loanGivenTotal}
                loanReceivedTotal={dashboardMetrics.loanReceivedTotal}
                receivableRemaining={dashboardMetrics.receivableRemaining}
                wallets={state.wallets}
                selectedWalletId={selectedWalletId}
                selectedMonth={selectedMonth}
                availableMonths={availableMonths}
                hideBalances={state.settings.hideBalances}
                numberFormat={state.settings.numberFormat}
                onSelectWallet={setSelectedWalletId}
                onSelectMonth={setSelectedMonth}
                onToggleHideBalances={() =>
                  setState((prev) => ({
                    ...prev,
                    settings: {...prev.settings, hideBalances: !prev.settings.hideBalances},
                  }))
                }
              />

              <ShortcutGrid
                onQuickAdd={openAddModal}
                onNavigateTab={setActiveTab}
                onOpenSettings={() => setSettingsModalOpen(true)}
              />

              {/* Smart Insight */}
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900/40 dark:bg-emerald-950/30">
                <Sparkles className="h-4 w-4 shrink-0 text-[#0B5D4E] dark:text-emerald-400" />
                <p className="text-xs font-semibold text-emerald-950 dark:text-emerald-200">
                  {insightMessage}
                </p>
              </div>

              {/* Wallet Balances */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    ওয়ালেট সমূহ
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSettingsModalOpen(true)}
                    className="text-xs font-semibold text-[#0B5D4E] hover:underline dark:text-emerald-400"
                  >
                    পরিচালনা করুন
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {state.wallets.map((w) => {
                    const bal = getWalletBalance(w, state.transactions);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          setSelectedWalletId((prev) => (prev === w.id ? 'all' : w.id));
                        }}
                        className={`rounded-2xl border p-3.5 text-left transition ${
                          selectedWalletId === w.id
                            ? 'border-[#0B5D4E] bg-emerald-50/40 dark:border-emerald-500 dark:bg-emerald-950/30'
                            : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#141D1A]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{backgroundColor: w.color}}
                          />
                          <span className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {w.name}
                          </span>
                        </div>
                        <p className="font-mono-num mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                          {formatTaka(bal, state.settings.numberFormat, state.settings.hideBalances)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activeTab === 'history' && (
            <HistoryView
              transactions={state.transactions}
              wallets={state.wallets}
              numberFormat={state.settings.numberFormat}
              hideBalances={state.settings.hideBalances}
              deletePin={state.settings.deletePin}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onDeleteSelected={handleDeleteTransactionsByIds}
            />
          )}

          {activeTab === 'loans' && (
            <LoanLedgerView
              transactions={state.transactions}
              numberFormat={state.settings.numberFormat}
              hideBalances={state.settings.hideBalances}
              onQuickLoanAction={(type) => openAddModal(type)}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              transactions={state.transactions}
              wallets={state.wallets}
              numberFormat={state.settings.numberFormat}
              hideBalances={state.settings.hideBalances}
            />
          )}
        </main>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-emerald-700">
          {toast}
        </div>
      )}

      {/* Fixed Bottom Icon Dock */}
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#111916]/95"
      >
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-5 items-center px-2">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              activeTab === 'home'
                ? 'text-[#0B5D4E] dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Home className="h-5 w-5" />
            <span>হোম</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              activeTab === 'history'
                ? 'text-[#0B5D4E] dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Clock className="h-5 w-5" />
            <span>হিস্টোরি</span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => openAddModal('expense')}
              aria-label="নতুন হিসাব যোগ"
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B5D4E] text-white shadow-md transition hover:bg-[#094c3f] active:scale-95"
            >
              <Plus className="h-6 w-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('loans')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              activeTab === 'loans'
                ? 'text-[#0B5D4E] dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <HandCoins className="h-5 w-5" />
            <span>ঋণ খাতা</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              activeTab === 'reports'
                ? 'text-[#0B5D4E] dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>রিপোর্ট</span>
          </button>
        </div>
      </nav>

      {/* Transaction Add / Edit Modal */}
      <TransactionModal
        isOpen={txModalOpen}
        initialType={txModalInitialType}
        editingTransaction={editingTx}
        wallets={state.wallets}
        customCategories={state.customCategories}
        knownPeople={knownPeople}
        numberFormat={state.settings.numberFormat}
        deletePin={state.settings.deletePin}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        onDeleteTransaction={(id) => handleDeleteTransactionsByIds([id])}
      />

      {/* Settings, Wallet, Backup & Section Delete Modal */}
      <WalletBackupModal
        isOpen={settingsModalOpen}
        state={state}
        onClose={() => setSettingsModalOpen(false)}
        onUpdateProfile={(name, subtitle) =>
          setState((prev) => ({
            ...prev,
            profile: {...prev.profile, name, subtitle},
          }))
        }
        onToggleNumberFormat={(numberFormat) =>
          setState((prev) => ({
            ...prev,
            settings: {...prev.settings, numberFormat},
          }))
        }
        onUpdateDeletePin={(deletePin) =>
          setState((prev) => ({
            ...prev,
            settings: {...prev.settings, deletePin},
          }))
        }
        onAddWallet={(walletData: Omit<Wallet, 'id'>) =>
          setState((prev) => ({
            ...prev,
            wallets: [
              ...prev.wallets,
              {
                ...walletData,
                id: `w-${Date.now()}`,
              },
            ],
          }))
        }
        onUpdateWalletOpeningBalance={(walletId, openingBalance) =>
          setState((prev) => ({
            ...prev,
            wallets: prev.wallets.map((w) =>
              w.id === walletId ? {...w, openingBalance} : w
            ),
          }))
        }
        onImportState={(nextState) => {
          setState(nextState);
          showToast('ব্যাকআপ থেকে ডাটা রিস্টোর হয়েছে।');
        }}
        onDeleteSections={handleDeleteSections}
      />
    </div>
  );
}

export default App;
