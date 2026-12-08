import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle, Receipt, RefreshCw } from 'lucide-react';
import { pickText, UI_DICT } from '../data/i18n';
import { Invoice, Language, PaymentRecord, ThemeMode } from '../types';

interface BillingAllocationViewProps {
  lang: Language;
  theme: ThemeMode;
  token: string;
  invoices: Invoice[];
  payments: PaymentRecord[];
  onDataRefresh: () => void;
}

export const BillingAllocationView: React.FC<BillingAllocationViewProps> = ({
  lang,
  theme,
  token,
  invoices,
  payments,
  onDataRefresh,
}) => {
  const isDark = theme === 'dark';
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(invoices[0]?.id || '');
  const [simRent, setSimRent] = useState(650000);
  const [simFee, setSimFee] = useState(80000);
  const [simPaid, setSimPaid] = useState(500000);
  const [method, setMethod] = useState<'transfer' | 'virtual_account' | 'card' | 'cash'>('transfer');
  const [notice, setNotice] = useState('');

  const selectedInvoice = useMemo(
    () => invoices.find((i) => i.id === selectedInvoiceId) || invoices[0],
    [invoices, selectedInvoiceId]
  );

  function syncFromInvoice(inv: Invoice) {
    setSelectedInvoiceId(inv.id);
    setSimRent(inv.rentAmount);
    setSimFee(inv.feeAmount);
    setSimPaid(Math.max(0, inv.totalAmount - inv.paidAmount));
  }

  // Rent-first deterministic calculation
  const calc = useMemo(() => {
    const total = Math.max(0, simRent) + Math.max(0, simFee);
    const allocRent = Math.min(Math.max(0, simPaid), Math.max(0, simRent));
    const afterRent = Math.max(0, simPaid - allocRent);
    const allocFee = Math.min(afterRent, Math.max(0, simFee));
    const unallocated = Math.max(0, simPaid - total);
    const unpaidBalance = Math.max(0, total - simPaid);
    const statusKey =
      unpaidBalance === 0
        ? 'statusPaid'
        : simPaid > 0
          ? 'statusPartial'
          : 'statusUnpaid';
    return { total, allocRent, allocFee, unallocated, unpaidBalance, statusKey } as const;
  }, [simRent, simFee, simPaid]);

  async function handleCommitAllocation() {
    if (!selectedInvoice) return;
    const res = await fetch('/api/payments/allocate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        invoiceId: selectedInvoice.id,
        amount: simPaid,
        method,
        payerName: selectedInvoice.tenantName,
      }),
    });
    if (res.ok) {
      setNotice(
        lang === 'en'
          ? 'Payment allocated and recorded in ledger.'
          : lang === 'zh'
            ? '入账分配已确认并写入收款台账。'
            : lang === 'ja'
              ? '入金配分を確定し、台帳へ保存しました。'
              : '입금배분이 확정되어 수납 장부에 저장되었습니다.'
      );
      onDataRefresh();
    }
  }

  async function handleGenerateInvoices() {
    const res = await fetch('/api/invoices/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ billingMonth: '2026-12' }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotice(
        lang === 'en'
          ? `Monthly invoice sync complete (${data.createdCount} new).`
          : lang === 'zh'
            ? `月度账单同步完成（新增 ${data.createdCount} 笔）。`
            : lang === 'ja'
              ? `月次請求生成完了（新規 ${data.createdCount} 件）。`
              : `월별 청구 동기화 완료 (신규 ${data.createdCount}건 생성)`
      );
      onDataRefresh();
    }
  }

  const inputClass = `w-full min-h-[42px] px-3 rounded-xl border text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
    isDark ? 'bg-[#1D212C] border-[#3A4254] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
  }`;

  const labels: Record<string, Record<Language, string>> = {
    totalBilled: { ko: '총 청구금액', en: 'Total Billed', zh: '应收总额', ja: '総請求額' },
    allocRent: { ko: '임대료 배분', en: 'Rent Allocated', zh: '租金分配', ja: '家賃配分' },
    allocFee: { ko: '관리비 배분', en: 'Fee Allocated', zh: '管理费分配', ja: '管理費配分' },
    excess: { ko: '미배분 초과입금', en: 'Unallocated Excess', zh: '超额未分配', ja: '未配分過入金' },
    unpaid: { ko: '미납 잔액', en: 'Unpaid Balance', zh: '未缴余额', ja: '未納残高' },
    status: { ko: '납부 상태', en: 'Payment Status', zh: '缴费状态', ja: '納付状態' },
    unit: { ko: '호실 / 입주민', en: 'Unit / Tenant', zh: '房号 / 租户', ja: '部屋 / 入居者' },
    billed: { ko: '청구액', en: 'Billed', zh: '应收', ja: '請求額' },
    paid: { ko: '수납액', en: 'Paid', zh: '已收', ja: '収納額' },
    due: { ko: '납부기한', en: 'Due Date', zh: '到期日', ja: '支払期限' },
    ledger: { ko: '최근 입금배분 장부', en: 'Payment Allocation Ledger', zh: '近期入账分配台账', ja: '最近の入金配分台帳' },
  };

  const statusText = (s: Invoice['status']) => {
    if (s === 'paid') return pickText(UI_DICT.statusPaid, lang);
    if (s === 'partial') return pickText(UI_DICT.statusPartial, lang);
    if (s === 'overdue') return pickText(UI_DICT.statusOverdue, lang);
    return pickText(UI_DICT.statusUnpaid, lang);
  };

  return (
    <div className="w-full space-y-5">
      {/* Live Payment Allocation Simulator & Commit Engine */}
      <section className="premium-glass-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#FF6B00]" />
            <h2 className="font-display font-extrabold text-base sm:text-xl">
              {pickText(UI_DICT.allocTitle, lang)}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleGenerateInvoices}
            className={`min-h-[40px] px-3.5 rounded-xl border font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer ${
              isDark ? 'bg-[#222736] border-[#3B445C] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
            }`}
          >
            <RefreshCw className="w-4 h-4 text-[#0ABAB5]" />
            <span>{pickText(UI_DICT.generateInvoicesBtn, lang)}</span>
          </button>
        </div>

        {notice && (
          <div className="px-3.5 py-2 rounded-xl bg-[#0ABAB5]/20 border border-[#0ABAB5] text-xs sm:text-sm font-bold text-[#0ABAB5]">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">{pickText(UI_DICT.allocTargetInvoice, lang)}</label>
              <select
                value={selectedInvoice?.id || ''}
                onChange={(e) => {
                  const found = invoices.find((i) => i.id === e.target.value);
                  if (found) syncFromInvoice(found);
                }}
                className={inputClass}
              >
                {invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {pickText(inv.buildingName, lang)} · {inv.unitNumber} ({inv.tenantName}) — {inv.totalAmount.toLocaleString()} {pickText(UI_DICT.currencyWon, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{pickText(UI_DICT.allocRentLabel, lang)}</label>
              <input
                type="number"
                value={simRent}
                onChange={(e) => setSimRent(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{pickText(UI_DICT.allocFeeLabel, lang)}</label>
              <input
                type="number"
                value={simFee}
                onChange={(e) => setSimFee(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{pickText(UI_DICT.allocPaidLabel, lang)}</label>
              <input
                type="number"
                value={simPaid}
                onChange={(e) => setSimPaid(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Method</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
                className={inputClass}
              >
                <option value="transfer">Bank Transfer</option>
                <option value="virtual_account">Virtual Account</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleCommitAllocation}
              className="sm:col-span-2 border-flow-btn min-h-[48px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle className="w-5 h-5" />
              <span>{pickText(UI_DICT.allocSubmitBtn, lang)}</span>
            </button>
          </div>

          {/* Right Live Calculation Matrix */}
          <div
            className={`lg:col-span-6 rounded-2xl border p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 content-center ${
              isDark ? 'bg-[#161922] border-[#303748]' : 'bg-[#F8FAFC] border-[#CBD2D9]'
            }`}
          >
            <div>
              <div className="text-xs opacity-75">{labels.totalBilled[lang]}</div>
              <div className="text-lg font-black tabular-nums mt-1">{calc.total.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-xs opacity-75">{labels.allocRent[lang]}</div>
              <div className="text-lg font-black tabular-nums text-[#0ABAB5] mt-1">{calc.allocRent.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-xs opacity-75">{labels.allocFee[lang]}</div>
              <div className="text-lg font-black tabular-nums text-[#0ABAB5] mt-1">{calc.allocFee.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-xs opacity-75">{labels.excess[lang]}</div>
              <div className="text-lg font-black tabular-nums mt-1">{calc.unallocated.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-xs opacity-75">{labels.unpaid[lang]}</div>
              <div className="text-lg font-black tabular-nums text-[#FF6B00] mt-1">{calc.unpaidBalance.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-xs opacity-75">{labels.status[lang]}</div>
              <div className="text-lg font-black mt-1 text-[#FF6B00]">{pickText(UI_DICT[calc.statusKey], lang)}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Invoices + Ledger Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 premium-glass-card rounded-2xl p-4 sm:p-5 overflow-x-auto">
          <h3 className="font-display font-extrabold text-base sm:text-lg mb-3 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#FF6B00]" />
            <span>{pickText(UI_DICT.navBilling, lang)}</span>
          </h3>
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className={`border-b ${isDark ? 'border-[#323846] text-[#9CA3AF]' : 'border-[#E2E8F0] text-[#64748B]'}`}>
                <th className="py-2 pr-3">{labels.unit[lang]}</th>
                <th className="py-2 pr-3 text-right">{labels.billed[lang]}</th>
                <th className="py-2 pr-3 text-right">{labels.paid[lang]}</th>
                <th className="py-2 pr-3">{labels.due[lang]}</th>
                <th className="py-2 text-right">{labels.status[lang]}</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => syncFromInvoice(inv)}
                  className={`border-b cursor-pointer transition-colors ${
                    isDark ? 'border-[#252A36] hover:bg-[#1E2330]' : 'border-[#F1F5F9] hover:bg-slate-50'
                  }`}
                >
                  <td className="py-3 pr-3 font-bold">
                    {inv.unitNumber} · {inv.tenantName}
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">{inv.totalAmount.toLocaleString()}</td>
                  <td className="py-3 pr-3 text-right tabular-nums text-[#0ABAB5] font-bold">
                    {inv.paidAmount.toLocaleString()}
                  </td>
                  <td className="py-3 pr-3 tabular-nums">{inv.dueDate}</td>
                  <td
                    className={`py-3 text-right font-bold ${
                      inv.status === 'paid'
                        ? 'text-[#16A34A]'
                        : inv.status === 'overdue'
                          ? 'text-red-500'
                          : 'text-[#FF6B00]'
                    }`}
                  >
                    {statusText(inv.status)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="lg:col-span-5 premium-glass-card rounded-2xl p-4 sm:p-5 space-y-2.5">
          <h3 className="font-display font-extrabold text-base sm:text-lg mb-2">{labels.ledger[lang]}</h3>
          {payments.map((p) => (
            <div
              key={p.id}
              className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs sm:text-sm ${
                isDark ? 'bg-[#171A23] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
              }`}
            >
              <div>
                <div className="font-bold">
                  {p.unitNumber} · {p.payerName}
                </div>
                <div className="text-xs opacity-75">
                  {labels.allocRent[lang]}: {p.allocatedRent.toLocaleString()} · {labels.allocFee[lang]}: {p.allocatedFee.toLocaleString()}
                </div>
              </div>
              <div className="text-right font-black tabular-nums text-[#0ABAB5]">
                +{p.amount.toLocaleString()}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
