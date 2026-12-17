import React, {useMemo, useState} from 'react';
import {CheckCircle2, HandCoins, Plus} from 'lucide-react';
import {Transaction, TransactionType} from '../types/ledger';
import {formatTaka} from '../utils/formatters';

interface LoanLedgerViewProps {
  transactions: Transaction[];
  numberFormat: 'bn' | 'en';
  hideBalances: boolean;
  onQuickLoanAction: (type: TransactionType, personName?: string) => void;
}

interface PersonLoanSummary {
  person: string;
  taken: number;
  repaid: number;
  given: number;
  received: number;
}

export const LoanLedgerView: React.FC<LoanLedgerViewProps> = ({
  transactions,
  numberFormat,
  hideBalances,
  onQuickLoanAction,
}) => {
  const [tab, setTab] = useState<'debts' | 'receivables'>('debts');

  const peopleSummaries = useMemo(() => {
    const map = new Map<string, PersonLoanSummary>();

    for (const tx of transactions) {
      if (
        tx.type !== 'loan_taken' &&
        tx.type !== 'loan_repaid' &&
        tx.type !== 'loan_given' &&
        tx.type !== 'loan_received'
      ) {
        continue;
      }
      const key = (tx.person || 'অজানা ব্যক্তি').trim();
      const entry = map.get(key) || {
        person: key,
        taken: 0,
        repaid: 0,
        given: 0,
        received: 0,
      };
      if (tx.type === 'loan_taken') entry.taken += tx.amount;
      if (tx.type === 'loan_repaid') entry.repaid += tx.amount;
      if (tx.type === 'loan_given') entry.given += tx.amount;
      if (tx.type === 'loan_received') entry.received += tx.amount;
      map.set(key, entry);
    }

    return Array.from(map.values());
  }, [transactions]);

  const debtItems = useMemo(
    () => peopleSummaries.filter((p) => p.taken > 0 || p.repaid > 0),
    [peopleSummaries]
  );
  const receivableItems = useMemo(
    () => peopleSummaries.filter((p) => p.given > 0 || p.received > 0),
    [peopleSummaries]
  );

  const totalDebtRemaining = debtItems.reduce(
    (sum, p) => sum + Math.max(0, p.taken - p.repaid),
    0
  );
  const totalReceivableRemaining = receivableItems.reduce(
    (sum, p) => sum + Math.max(0, p.given - p.received),
    0
  );

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">ঋণ ও পাওনার খাতা</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ব্যক্তি অনুযায়ী বাকি ঋণ ও পাওনার হিসাব
          </p>
        </div>

        <button
          type="button"
          onClick={() => onQuickLoanAction(tab === 'debts' ? 'loan_taken' : 'loan_given')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D4E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#094c3f]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{tab === 'debts' ? 'নতুন ঋণ' : 'নতুন ধার'}</span>
        </button>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/30">
          <p className="text-xs font-medium text-amber-800 dark:text-amber-300">আমার দেনা বাকি</p>
          <p className="font-mono-num mt-1 text-lg font-bold text-amber-900 dark:text-amber-200">
            {formatTaka(totalDebtRemaining, numberFormat, hideBalances)}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/70 p-3.5 dark:border-sky-900/40 dark:bg-sky-950/30">
          <p className="text-xs font-medium text-sky-800 dark:text-sky-300">আমার পাওনা বাকি</p>
          <p className="font-mono-num mt-1 text-lg font-bold text-sky-900 dark:text-sky-200">
            {formatTaka(totalReceivableRemaining, numberFormat, hideBalances)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-[#141D1A]">
        <button
          type="button"
          onClick={() => setTab('debts')}
          className={`rounded-xl py-2 text-xs font-bold transition ${
            tab === 'debts'
              ? 'bg-[#0B5D4E] text-white'
              : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          নেওয়া ঋণ ও পরিশোধ
        </button>
        <button
          type="button"
          onClick={() => setTab('receivables')}
          className={`rounded-xl py-2 text-xs font-bold transition ${
            tab === 'receivables'
              ? 'bg-[#0B5D4E] text-white'
              : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          দেওয়া ধার ও আদায়
        </button>
      </div>

      {/* List */}
      {tab === 'debts' ? (
        debtItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#141D1A]">
            <HandCoins className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              কোনো ঋণের হিসাব নেই
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {debtItems.map((item) => {
              const remaining = Math.max(0, item.taken - item.repaid);
              const pct = item.taken > 0 ? Math.min(100, Math.round((item.repaid / item.taken) * 100)) : 100;
              return (
                <div
                  key={item.person}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#141D1A]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.person}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        মোট ঋণ: {formatTaka(item.taken, numberFormat, hideBalances)} · পরিশোধ:{' '}
                        {formatTaka(item.repaid, numberFormat, hideBalances)}
                      </p>
                    </div>
                    {remaining === 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" /> পরিশোধিত
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onQuickLoanAction('loan_repaid', item.person)}
                        className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-300"
                      >
                        পরিশোধ যোগ
                      </button>
                    )}
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                  <p className="font-mono-num mt-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                    বাকি: {formatTaka(remaining, numberFormat, hideBalances)}
                  </p>
                </div>
              );
            })}
          </div>
        )
      ) : receivableItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#141D1A]">
          <HandCoins className="mx-auto h-7 w-7 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            কোনো পাওনার হিসাব নেই
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {receivableItems.map((item) => {
            const remaining = Math.max(0, item.given - item.received);
            const pct = item.given > 0 ? Math.min(100, Math.round((item.received / item.given) * 100)) : 100;
            return (
              <div
                key={item.person}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#141D1A]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.person}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      মোট ধার: {formatTaka(item.given, numberFormat, hideBalances)} · আদায়:{' '}
                      {formatTaka(item.received, numberFormat, hideBalances)}
                    </p>
                  </div>
                  {remaining === 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" /> আদায় সম্পন্ন
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onQuickLoanAction('loan_received', item.person)}
                      className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      আদায় যোগ
                    </button>
                  )}
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{width: `${pct}%`}}
                  />
                </div>
                <p className="font-mono-num mt-2 text-xs font-bold text-sky-700 dark:text-sky-300">
                  পাওনা বাকি: {formatTaka(remaining, numberFormat, hideBalances)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
