import {Wallet as WalletIcon} from 'lucide-react';
import {useMemo} from 'react';
import {DigitLocale, TYPE_META, Transaction, Wallet} from '../types/ledger';
import {formatCount, formatCurrency, formatMonthLabel} from '../utils/formatters';

interface ReportsViewProps {
  transactions: Transaction[];
  wallets: Wallet[];
  digitLocale: DigitLocale;
  hideBalances: boolean;
}

export function ReportsView({
  transactions,
  wallets,
  digitLocale,
  hideBalances,
}: ReportsViewProps) {
  const {walletBalances, expenseByCat, incomeByCat, monthlySummary} = useMemo(() => {
    const wBalances = new Map<string, number>();
    for (const w of wallets) {
      wBalances.set(w.id, w.initialBalance || 0);
    }

    const expCats = new Map<string, number>();
    const incCats = new Map<string, number>();
    const months = new Map<string, {income: number; expense: number; loan: number; repaid: number}>();

    for (const tx of transactions) {
      const sign = TYPE_META[tx.type].affectsBalance;
      wBalances.set(tx.walletId, (wBalances.get(tx.walletId) || 0) + sign * tx.amount);

      if (tx.type === 'expense') {
        expCats.set(tx.category, (expCats.get(tx.category) || 0) + tx.amount);
      } else if (tx.type === 'income') {
        incCats.set(tx.category, (incCats.get(tx.category) || 0) + tx.amount);
      }

      const ym = tx.date.slice(0, 7);
      const mEntry = months.get(ym) || {income: 0, expense: 0, loan: 0, repaid: 0};
      if (tx.type === 'income') mEntry.income += tx.amount;
      if (tx.type === 'expense') mEntry.expense += tx.amount;
      if (tx.type === 'loan_taken') mEntry.loan += tx.amount;
      if (tx.type === 'loan_repaid') mEntry.repaid += tx.amount;
      months.set(ym, mEntry);
    }

    const sortedExp = Array.from(expCats.entries()).sort((a, b) => b[1] - a[1]);
    const sortedInc = Array.from(incCats.entries()).sort((a, b) => b[1] - a[1]);
    const sortedMonths = Array.from(months.entries()).sort((a, b) =>
      b[0].localeCompare(a[0])
    );

    return {
      walletBalances: wBalances,
      expenseByCat: sortedExp,
      incomeByCat: sortedInc,
      monthlySummary: sortedMonths,
    };
  }, [transactions, wallets]);

  const totalExpense = expenseByCat.reduce((sum, [, val]) => sum + val, 0);
  const totalIncome = incomeByCat.reduce((sum, [, val]) => sum + val, 0);

  return (
    <div className="space-y-5">
      {/* Wallet Balances */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-4">
          ওয়ালেট অনুযায়ী ব্যালেন্স
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {wallets.map((w) => {
            const bal = walletBalances.get(w.id) || 0;
            return (
              <div
                key={w.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{backgroundColor: w.color}}
                  >
                    <WalletIcon className="w-5 h-5" />
                  </span>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {w.name}
                  </p>
                </div>
                <p
                  className={`text-base font-bold tabular-nums shrink-0 ${
                    bal >= 0
                      ? 'text-slate-900 dark:text-white'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatCurrency(bal, digitLocale, {masked: hideBalances})}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Category Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Expense Breakdown */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              খরচের খাতসমূহ
            </h2>
            <span className="text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {formatCurrency(totalExpense, digitLocale, {masked: hideBalances})}
            </span>
          </div>

          {expenseByCat.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              এখনও কোনো খরচের তথ্য নেই
            </p>
          ) : (
            <div className="space-y-3.5">
              {expenseByCat.map(([cat, amount]) => {
                const pct = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0;
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {cat}
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(amount, digitLocale, {masked: hideBalances})}{' '}
                        <span className="text-xs text-slate-400">
                          ({formatCount(pct, digitLocale)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-500"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Income Breakdown */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              আয়ের খাতসমূহ
            </h2>
            <span className="text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatCurrency(totalIncome, digitLocale, {masked: hideBalances})}
            </span>
          </div>

          {incomeByCat.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              এখনও কোনো আয়ের তথ্য নেই
            </p>
          ) : (
            <div className="space-y-3.5">
              {incomeByCat.map(([cat, amount]) => {
                const pct = totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0;
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {cat}
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(amount, digitLocale, {masked: hideBalances})}{' '}
                        <span className="text-xs text-slate-400">
                          ({formatCount(pct, digitLocale)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0B5D4E] dark:bg-emerald-500"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Monthly Summary Table */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-4">
          মাসভিত্তিক আয়, ব্যয় ও ঋণের সারাংশ
        </h2>
        {monthlySummary.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
            তথ্য যোগ করলে মাসভিত্তিক হিসাব এখানে দেখা যাবে
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">মাস</th>
                  <th className="py-2.5 px-3 font-semibold text-right">আয়</th>
                  <th className="py-2.5 px-3 font-semibold text-right">মোট খরচ</th>
                  <th className="py-2.5 px-3 font-semibold text-right">ঋণ</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">ঋণ পরিশোধ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthlySummary.map(([ym, row]) => (
                  <tr key={ym} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatMonthLabel(ym, digitLocale)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {formatCurrency(row.income, digitLocale, {masked: hideBalances})}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                      {formatCurrency(row.expense, digitLocale, {masked: hideBalances})}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                      {formatCurrency(row.loan, digitLocale, {masked: hideBalances})}
                    </td>
                    <td className="py-3 pl-3 text-right tabular-nums font-semibold text-indigo-700 dark:text-indigo-400 whitespace-nowrap">
                      {formatCurrency(row.repaid, digitLocale, {masked: hideBalances})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
