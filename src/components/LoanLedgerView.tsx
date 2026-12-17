import {BadgeCheck, HandCoins, Plus, UserCheck} from 'lucide-react';
import {useMemo, useState} from 'react';
import {DigitLocale, Transaction, TransactionType} from '../types/ledger';
import {formatCurrency} from '../utils/formatters';

interface LoanLedgerViewProps {
  transactions: Transaction[];
  digitLocale: DigitLocale;
  hideBalances: boolean;
  onAddLoanAction: (
    type: TransactionType,
    personName?: string,
    suggestedAmount?: number
  ) => void;
}

interface PersonLoanSummary {
  personName: string;
  principal: number;
  settled: number;
  remaining: number;
  lastDate: string;
  entriesCount: number;
}

export function LoanLedgerView({
  transactions,
  digitLocale,
  hideBalances,
  onAddLoanAction,
}: LoanLedgerViewProps) {
  const [mode, setMode] = useState<'debt' | 'receivable'>('debt');

  const {debtList, receivableList, totals} = useMemo(() => {
    const debtMap = new Map<string, PersonLoanSummary>();
    const recMap = new Map<string, PersonLoanSummary>();

    let totalDebtTaken = 0;
    let totalDebtRepaid = 0;
    let totalGiven = 0;
    let totalCollected = 0;

    for (const tx of transactions) {
      const person = (tx.personName || 'অজানা ব্যক্তি').trim();
      if (tx.type === 'loan_taken' || tx.type === 'loan_repaid') {
        const entry = debtMap.get(person) || {
          personName: person,
          principal: 0,
          settled: 0,
          remaining: 0,
          lastDate: tx.date,
          entriesCount: 0,
        };
        if (tx.type === 'loan_taken') {
          entry.principal += tx.amount;
          totalDebtTaken += tx.amount;
        } else {
          entry.settled += tx.amount;
          totalDebtRepaid += tx.amount;
        }
        entry.remaining = Math.max(0, entry.principal - entry.settled);
        if (tx.date > entry.lastDate) entry.lastDate = tx.date;
        entry.entriesCount += 1;
        debtMap.set(person, entry);
      } else if (tx.type === 'loan_given' || tx.type === 'loan_collected') {
        const entry = recMap.get(person) || {
          personName: person,
          principal: 0,
          settled: 0,
          remaining: 0,
          lastDate: tx.date,
          entriesCount: 0,
        };
        if (tx.type === 'loan_given') {
          entry.principal += tx.amount;
          totalGiven += tx.amount;
        } else {
          entry.settled += tx.amount;
          totalCollected += tx.amount;
        }
        entry.remaining = Math.max(0, entry.principal - entry.settled);
        if (tx.date > entry.lastDate) entry.lastDate = tx.date;
        entry.entriesCount += 1;
        recMap.set(person, entry);
      }
    }

    const sortFn = (a: PersonLoanSummary, b: PersonLoanSummary) =>
      b.remaining - a.remaining || b.principal - a.principal;

    return {
      debtList: Array.from(debtMap.values()).sort(sortFn),
      receivableList: Array.from(recMap.values()).sort(sortFn),
      totals: {
        totalDebtTaken,
        totalDebtRepaid,
        remainingDebt: Math.max(0, totalDebtTaken - totalDebtRepaid),
        totalGiven,
        totalCollected,
        remainingReceivable: Math.max(0, totalGiven - totalCollected),
      },
    };
  }, [transactions]);

  const activeList = mode === 'debt' ? debtList : receivableList;

  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {mode === 'debt' ? 'মোট নেওয়া ঋণ' : 'মোট দেওয়া ধার (পাওনা)'}
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {formatCurrency(
              mode === 'debt' ? totals.totalDebtTaken : totals.totalGiven,
              digitLocale,
              {masked: hideBalances}
            )}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {mode === 'debt' ? 'মোট ঋণ পরিশোধ' : 'মোট পাওনা আদায়'}
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(
              mode === 'debt' ? totals.totalDebtRepaid : totals.totalCollected,
              digitLocale,
              {masked: hideBalances}
            )}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {mode === 'debt' ? 'বর্তমান বাকি ঋণ' : 'বাকি পাওনা'}
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(
              mode === 'debt' ? totals.remainingDebt : totals.remainingReceivable,
              digitLocale,
              {masked: hideBalances}
            )}
          </p>
        </div>
      </div>

      {/* Main Card */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('debt')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'debt'
                  ? 'bg-white dark:bg-slate-900 text-[#0B5D4E] dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              আমার ঋণ (দেনা)
            </button>
            <button
              type="button"
              onClick={() => setMode('receivable')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'receivable'
                  ? 'bg-white dark:bg-slate-900 text-[#0B5D4E] dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              অন্যের কাছে পাওনা
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onAddLoanAction(mode === 'debt' ? 'loan_taken' : 'loan_given')
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B5D4E] hover:bg-[#094D40] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{mode === 'debt' ? 'নতুন ঋণ যোগ' : 'নতুন পাওনা যোগ'}</span>
          </button>
        </div>

        {activeList.length === 0 ? (
          <div className="py-10 text-center">
            <HandCoins className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {mode === 'debt'
                ? 'এই মুহূর্তে কোনো ঋণের হিসাব নেই'
                : 'কারো কাছে কোনো পাওনার হিসাব নেই'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeList.map((item) => {
              const pct =
                item.principal > 0
                  ? Math.min(100, Math.round((item.settled / item.principal) * 100))
                  : 100;
              const isCleared = item.remaining <= 0;

              return (
                <div
                  key={item.personName}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                        <UserCheck className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                          {item.personName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          মোট:{' '}
                          {formatCurrency(item.principal, digitLocale, {
                            masked: hideBalances,
                          })}
                          <span aria-hidden="true"> · </span>
                          {mode === 'debt' ? 'পরিশোধ:' : 'আদায়:'}{' '}
                          {formatCurrency(item.settled, digitLocale, {
                            masked: hideBalances,
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isCleared ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="sm:text-right">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isCleared ? 'অবস্থা' : 'বাকি আছে'}
                      </p>
                      <p
                        className={`text-base font-bold tabular-nums ${
                          isCleared
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isCleared
                          ? 'সম্পূর্ণ পরিশোধিত'
                          : formatCurrency(item.remaining, digitLocale, {
                              masked: hideBalances,
                            })}
                      </p>
                    </div>

                    {!isCleared && (
                      <button
                        type="button"
                        onClick={() =>
                          onAddLoanAction(
                            mode === 'debt' ? 'loan_repaid' : 'loan_collected',
                            item.personName,
                            item.remaining
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <BadgeCheck className="w-4 h-4" />
                        <span>{mode === 'debt' ? 'পরিশোধ করুন' : 'আদায় করুন'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
