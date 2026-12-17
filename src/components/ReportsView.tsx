import React, {useMemo} from 'react';
import {Transaction, Wallet} from '../types/ledger';
import {formatMonthLabel, formatTaka} from '../utils/formatters';
import {getWalletBalance} from '../utils/storage';

interface ReportsViewProps {
  transactions: Transaction[];
  wallets: Wallet[];
  numberFormat: 'bn' | 'en';
  hideBalances: boolean;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  transactions,
  wallets,
  numberFormat,
  hideBalances,
}) => {
  const {expenseByCategory, incomeByCategory, monthlyRows, totalExpense, totalIncome} = useMemo(() => {
    const expMap = new Map<string, number>();
    const incMap = new Map<string, number>();
    const monthMap = new Map<string, {income: number; expense: number}>();
    let expSum = 0;
    let incSum = 0;

    for (const tx of transactions) {
      const ym = tx.date.slice(0, 7);
      const mRow = monthMap.get(ym) || {income: 0, expense: 0};

      if (tx.type === 'expense') {
        expMap.set(tx.category, (expMap.get(tx.category) || 0) + tx.amount);
        expSum += tx.amount;
        mRow.expense += tx.amount;
      } else if (tx.type === 'income') {
        incMap.set(tx.category, (incMap.get(tx.category) || 0) + tx.amount);
        incSum += tx.amount;
        mRow.income += tx.amount;
      }
      monthMap.set(ym, mRow);
    }

    const toSortedList = (m: Map<string, number>) =>
      Array.from(m.entries())
        .map(([category, amount]) => ({category, amount}))
        .sort((a, b) => b.amount - a.amount);

    const rows = Array.from(monthMap.entries())
      .map(([month, data]) => ({month, ...data}))
      .sort((a, b) => b.month.localeCompare(a.month));

    return {
      expenseByCategory: toSortedList(expMap),
      incomeByCategory: toSortedList(incMap),
      monthlyRows: rows,
      totalExpense: expSum,
      totalIncome: incSum,
    };
  }, [transactions]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">বিস্তারিত রিপোর্ট</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          ওয়ালেট স্থিতি, খাতভিত্তিক খরচ এবং মাসিক তুলনা
        </p>
      </div>

      {/* Wallet balances */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#141D1A]">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">ওয়ালেট অনুযায়ী ব্যালেন্স</h3>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {wallets.map((w) => {
            const bal = getWalletBalance(w, transactions);
            return (
              <div
                key={w.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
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
                <p className="font-mono-num mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  {formatTaka(bal, numberFormat, hideBalances)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expense Breakdown */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#141D1A]">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">খাত অনুযায়ী খরচ</h3>
        {expenseByCategory.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">এখনো কোনো খরচের হিসাব নেই।</p>
        ) : (
          <div className="mt-3 space-y-3">
            {expenseByCategory.map((item) => {
              const pct = totalExpense > 0 ? Math.round((item.amount / totalExpense) * 100) : 0;
              return (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {item.category}
                    </span>
                    <span className="font-mono-num font-bold text-rose-600 dark:text-rose-400">
                      {formatTaka(item.amount, numberFormat, hideBalances)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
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
      </div>

      {/* Income Breakdown */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#141D1A]">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">উৎস অনুযায়ী আয়</h3>
        {incomeByCategory.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">এখনো কোনো আয়ের হিসাব নেই।</p>
        ) : (
          <div className="mt-3 space-y-3">
            {incomeByCategory.map((item) => {
              const pct = totalIncome > 0 ? Math.round((item.amount / totalIncome) * 100) : 0;
              return (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {item.category}
                    </span>
                    <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                      {formatTaka(item.amount, numberFormat, hideBalances)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Monthly Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#141D1A]">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">মাসিক আয়-ব্যয়ের সারাংশ</h3>
        {monthlyRows.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">মাসিক ডাটা পাওয়া যায়নি।</p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {monthlyRows.map((row) => {
              const net = row.income - row.expense;
              return (
                <div key={row.month} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      {formatMonthLabel(row.month, numberFormat)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      আয় {formatTaka(row.income, numberFormat, hideBalances)} · ব্যয়{' '}
                      {formatTaka(row.expense, numberFormat, hideBalances)}
                    </p>
                  </div>
                  <span
                    className={`font-mono-num font-bold ${
                      net >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatTaka(net, numberFormat, hideBalances, true)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
