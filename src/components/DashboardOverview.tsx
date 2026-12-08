import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Building2,
  Calculator,
  FileScan,
  MessageSquareWarning,
  TrendingUp,
} from 'lucide-react';
import { pickText, UI_DICT } from '../data/i18n';
import { Building, Complaint, Invoice, Language, ThemeMode } from '../types';

export type WorkspaceTab = 'dashboard' | 'buildings' | 'ocr' | 'billing' | 'complaints' | 'admin';

interface DashboardOverviewProps {
  lang: Language;
  theme: ThemeMode;
  buildings: Building[];
  invoices: Invoice[];
  complaints: Complaint[];
  onNavigate: (tab: WorkspaceTab) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  lang,
  theme,
  buildings,
  invoices,
  complaints,
  onNavigate,
}) => {
  const isDark = theme === 'dark';

  const metrics = useMemo(() => {
    const baseBilled = 179400000;
    const baseCollected = 166530000;
    const liveBilled = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const liveCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalBilled = baseBilled + liveBilled;
    const totalCollected = baseCollected + liveCollected;
    const overdueBalance = Math.max(0, totalBilled - totalCollected);
    const rate = totalBilled > 0 ? ((totalCollected / totalBilled) * 100).toFixed(1) : '0.0';

    const paidCount = 214 + invoices.filter((i) => i.status === 'paid').length;
    const partialCount = 14 + invoices.filter((i) => i.status === 'partial').length;
    const unpaidCount = 12 + invoices.filter((i) => i.status === 'unpaid').length;
    const overdueCount = 6 + invoices.filter((i) => i.status === 'overdue').length;

    return { totalBilled, totalCollected, overdueBalance, rate, paidCount, partialCount, unpaidCount, overdueCount };
  }, [invoices]);

  const months = useMemo(() => {
    const names: Record<Language, string[]> = {
      ko: ['7월', '8월', '9월', '10월', '11월', '12월'],
      en: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      zh: ['7月', '8月', '9月', '10月', '11月', '12月'],
      ja: ['7月', '8月', '9月', '10月', '11月', '12月'],
    };
    const values = [
      { billed: 174, collected: 162 },
      { billed: 176, collected: 165 },
      { billed: 178, collected: 166 },
      { billed: 180, collected: 168 },
      { billed: 181, collected: 170 },
      { billed: Math.round(metrics.totalBilled / 1000000), collected: Math.round(metrics.totalCollected / 1000000) },
    ];
    return values.map((v, idx) => ({ label: names[lang][idx], ...v }));
  }, [lang, metrics.totalBilled, metrics.totalCollected]);

  const formatMoney = (val: number) => `${val.toLocaleString()} ${pickText(UI_DICT.currencyWon, lang)}`;

  return (
    <div className="w-full space-y-5">
      {/* Top 4 Executive KPI Cards (Full Width 4-Column Desktop, 2-Column Mobile) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="border-flow-card">
          <div className="border-flow-inner p-4 sm:p-5 h-full flex flex-col justify-between">
            <span className={`text-xs font-bold ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
              {pickText(UI_DICT.kpiBilled, lang)}
            </span>
            <div className={`text-2xl sm:text-3xl font-black tabular-nums mt-2 ${isDark ? 'kpi-metallic-dark' : 'kpi-metallic-light'}`}>
              {formatMoney(metrics.totalBilled)}
            </div>
          </div>
        </div>

        <div className="premium-glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <span className={`text-xs font-bold ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
            {pickText(UI_DICT.kpiCollected, lang)}
          </span>
          <div className="text-2xl sm:text-3xl font-black tabular-nums mt-2 text-[#0ABAB5]">
            {formatMoney(metrics.totalCollected)}
          </div>
        </div>

        <div className="premium-glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <span className={`text-xs font-bold ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
            {pickText(UI_DICT.kpiOverdue, lang)}
          </span>
          <div className="text-2xl sm:text-3xl font-black tabular-nums mt-2 text-[#FF6B00]">
            {formatMoney(metrics.overdueBalance)}
          </div>
        </div>

        <div className="premium-glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <span className={`text-xs font-bold ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
            {pickText(UI_DICT.kpiRate, lang)}
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className={`text-2xl sm:text-3xl font-black tabular-nums ${isDark ? 'kpi-metallic-dark' : 'kpi-metallic-light'}`}>
              {metrics.rate}%
            </span>
            <TrendingUp className="w-5 h-5 text-[#16A34A]" />
          </div>
        </div>
      </section>

      {/* Unit Status Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: pickText(UI_DICT.statusPaid, lang), count: metrics.paidCount, color: 'text-[#16A34A]' },
          { label: pickText(UI_DICT.statusPartial, lang), count: metrics.partialCount, color: 'text-[#0ABAB5]' },
          { label: pickText(UI_DICT.statusUnpaid, lang), count: metrics.unpaidCount, color: 'text-[#FF6B00]' },
          { label: pickText(UI_DICT.statusOverdue, lang), count: metrics.overdueCount, color: 'text-red-500' },
        ].map((item) => (
          <div key={item.label} className="premium-glass-card rounded-2xl p-3.5 sm:p-4 flex items-center justify-between">
            <span className="font-bold text-sm">{item.label}</span>
            <span className={`text-xl font-black tabular-nums ${item.color}`}>
              {item.count} {pickText(UI_DICT.unitCountSuffix, lang)}
            </span>
          </div>
        ))}
      </section>

      {/* Desktop Dense Chart + Quick Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Monthly Chart */}
        <section className="lg:col-span-8 premium-glass-card rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-base sm:text-lg">
              {pickText(UI_DICT.monthlyChartTitle, lang)}
            </h2>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#FF6B00] inline-block" />
                {pickText(UI_DICT.chartBilled, lang)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#0ABAB5] inline-block" />
                {pickText(UI_DICT.chartCollected, lang)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-56 pt-4">
            {months.map((m) => {
              const maxVal = 200;
              const billedH = Math.min(100, Math.round((m.billed / maxVal) * 100));
              const colH = Math.min(100, Math.round((m.collected / maxVal) * 100));
              return (
                <div key={m.label} className="h-full flex flex-col items-center justify-end gap-2">
                  <div className="w-full flex items-end justify-center gap-1 sm:gap-2 flex-1">
                    <div
                      title={`${m.billed}M`}
                      style={{ height: `${billedH}%` }}
                      className="w-3 sm:w-5 rounded-t-md bg-[#FF6B00] transition-all"
                    />
                    <div
                      title={`${m.collected}M`}
                      style={{ height: `${colH}%` }}
                      className="w-3 sm:w-5 rounded-t-md bg-[#0ABAB5] transition-all"
                    />
                  </div>
                  <span className="text-xs font-bold tabular-nums">{m.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="lg:col-span-4 premium-glass-card rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-3">
          <h2 className="font-display font-extrabold text-base sm:text-lg">
            {pickText(UI_DICT.quickActions, lang)}
          </h2>
          <div className="grid grid-cols-1 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => onNavigate('ocr')}
              className={`min-h-[52px] px-4 rounded-xl border font-bold text-sm flex items-center justify-between cursor-pointer transition-colors ${
                isDark
                  ? 'bg-[#1F2430] border-[#353E52] hover:border-[#FF6B00] text-white'
                  : 'bg-white border-[#CBD2D9] hover:border-[#FF6B00] text-[#1A1D20]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <FileScan className="w-5 h-5 text-[#FF6B00]" />
                <span>{pickText(UI_DICT.navOcr, lang)}</span>
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-70" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className={`min-h-[52px] px-4 rounded-xl border font-bold text-sm flex items-center justify-between cursor-pointer transition-colors ${
                isDark
                  ? 'bg-[#1F2430] border-[#353E52] hover:border-[#FF6B00] text-white'
                  : 'bg-white border-[#CBD2D9] hover:border-[#FF6B00] text-[#1A1D20]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Calculator className="w-5 h-5 text-[#0ABAB5]" />
                <span>{pickText(UI_DICT.navBilling, lang)}</span>
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-70" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('buildings')}
              className={`min-h-[52px] px-4 rounded-xl border font-bold text-sm flex items-center justify-between cursor-pointer transition-colors ${
                isDark
                  ? 'bg-[#1F2430] border-[#353E52] hover:border-[#FF6B00] text-white'
                  : 'bg-white border-[#CBD2D9] hover:border-[#FF6B00] text-[#1A1D20]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-[#FF6B00]" />
                <span>
                  {pickText(UI_DICT.navBuildings, lang)} ({buildings.length})
                </span>
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-70" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className={`min-h-[52px] px-4 rounded-xl border font-bold text-sm flex items-center justify-between cursor-pointer transition-colors ${
                isDark
                  ? 'bg-[#1F2430] border-[#353E52] hover:border-[#FF6B00] text-white'
                  : 'bg-white border-[#CBD2D9] hover:border-[#FF6B00] text-[#1A1D20]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <MessageSquareWarning className="w-5 h-5 text-[#0ABAB5]" />
                <span>
                  {pickText(UI_DICT.navComplaints, lang)} ({complaints.length})
                </span>
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-70" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
