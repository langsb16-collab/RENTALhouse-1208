import React, { useState } from 'react';
import { CheckCircle2, FileScan, FileText, Upload } from 'lucide-react';
import { pickText, UI_DICT } from '../data/i18n';
import { Building, Contract, Language, ThemeMode } from '../types';

interface OcrContractsViewProps {
  lang: Language;
  theme: ThemeMode;
  token: string;
  buildings: Building[];
  contracts: Contract[];
  onContractSaved: (c: Contract, replace?: boolean) => void;
  onInvoiceCreated: () => void;
}

export const OcrContractsView: React.FC<OcrContractsViewProps> = ({
  lang,
  theme,
  token,
  buildings,
  contracts,
  onContractSaved,
  onInvoiceCreated,
}) => {
  const isDark = theme === 'dark';
  const [rawText, setRawText] = useState(
    '부동산 임대차계약서\n소재지: 서울특별시 강남구 테헤란로 218\n건물·호실: MOA 강남 테헤란 레지던스 405호\n임대인: (주)모아하우징자산관리\n임차인: 박서준 (010-8241-5509)\n보증금: 15,000,000원\n월 차임: 720,000원 / 관리비: 85,000원\n계약기간: 2026.12.10 ~ 2027.12.09 / 매월 25일 선불\n특약사항: 반려동물 불가, 주요 배관·보일러 노후 수선은 임대인 부담'
  );
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');

  const [form, setForm] = useState({
    buildingId: buildings[0]?.id || 'bld-gangnam-01',
    unitNumber: '405호',
    landlordName: '(주)모아하우징자산관리',
    tenantName: '박서준',
    tenantPhone: '010-8241-5509',
    address: '서울특별시 강남구 테헤란로 218',
    startDate: '2026-12-10',
    endDate: '2027-12-09',
    deposit: 15000000,
    monthlyRent: 720000,
    maintenanceFee: 85000,
    paymentDay: 25,
    bankName: '신한은행',
    accountNumber: '110-492-******',
    specialTerms: '반려동물 불가, 주요 배관·보일러 노후 수선은 임대인 부담',
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setStatusBanner(
        lang === 'en' ? 'File exceeds 20MB limit.' : lang === 'zh' ? '文件超过 20MB 限制。' : lang === 'ja' ? 'ファイルサイズが20MBを超えています。' : '파일 크기는 최대 20MB까지 지원됩니다.'
      );
      return;
    }
    setFileName(file.name);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setPreviewDataUrl(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else if (file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = () => setRawText(String(reader.result || ''));
      reader.readAsText(file);
      setPreviewDataUrl('');
    } else {
      setPreviewDataUrl('');
    }
  }

  async function runOcrAnalysis() {
    setAnalyzing(true);
    setStatusBanner('');
    try {
      let imageBase64 = '';
      let mimeType = '';
      if (previewDataUrl.startsWith('data:')) {
        const [head, body] = previewDataUrl.split(',');
        mimeType = head.match(/data:(.*?);/)?.[1] || 'image/jpeg';
        imageBase64 = body || '';
      }
      const res = await fetch('/api/ocr/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rawText, imageBase64, mimeType }),
      });
      if (res.ok) {
        const data = await res.json();
        setForm((prev) => ({ ...prev, ...data.extracted }));
        setStatusBanner(
          `${lang === 'en' ? 'Extraction completed via' : lang === 'zh' ? 'OCR 提取完成：' : lang === 'ja' ? 'OCR抽出完了：' : 'AI OCR 분석 완료:'} ${data.engine}`
        );
      }
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveAndConfirm(e: React.FormEvent) {
    e.preventDefault();
    const saveRes = await fetch('/api/contracts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ...form, rawText }),
    });
    if (!saveRes.ok) return;
    const saved: Contract = await saveRes.json();

    const confRes = await fetch(`/api/contracts/${saved.id}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(form),
    });
    if (confRes.ok) {
      const { contract } = await confRes.json();
      onContractSaved(contract, false);
      onInvoiceCreated();
      setStatusBanner(
        lang === 'en'
          ? 'Contract confirmed and monthly billing invoice generated.'
          : lang === 'zh'
            ? '合同已核验确认并自动生成本月账单。'
            : lang === 'ja'
              ? '契約を確定し、今月の請求書を自動生成しました。'
              : '원문 검수 계약 확정 및 이번 달 청구서가 자동 생성되었습니다.'
      );
    }
  }

  async function handleConfirmExisting(id: string) {
    const res = await fetch(`/api/contracts/${id}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      const { contract } = await res.json();
      onContractSaved(contract, true);
      onInvoiceCreated();
    }
  }

  const inputClass = `w-full min-h-[42px] px-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
    isDark ? 'bg-[#1D212C] border-[#3A4254] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
  }`;

  const labelMap: Record<string, Record<Language, string>> = {
    landlord: { ko: '임대인', en: 'Landlord', zh: '出租方', ja: '賃貸人' },
    tenant: { ko: '임차인', en: 'Tenant', zh: '承租方', ja: '賃借人' },
    phone: { ko: '연락처', en: 'Phone', zh: '联系电话', ja: '連絡先' },
    unit: { ko: '동·호실', en: 'Unit', zh: '房号', ja: '部屋番号' },
    address: { ko: '소재지', en: 'Address', zh: '地址', ja: '所在地' },
    start: { ko: '계약 시작일', en: 'Start Date', zh: '起租日', ja: '契約開始日' },
    end: { ko: '계약 종료일', en: 'End Date', zh: '到期日', ja: '契約終了日' },
    deposit: { ko: '보증금 (원)', en: 'Deposit (KRW)', zh: '押金 (韩元)', ja: '保証金 (ウォン)' },
    rent: { ko: '월 차임 (원)', en: 'Monthly Rent', zh: '月租金', ja: '月額家賃' },
    fee: { ko: '관리비 (원)', en: 'Maintenance Fee', zh: '管理费', ja: '管理費' },
    payDay: { ko: '매월 납부일', en: 'Due Day', zh: '每月缴费日', ja: '毎月支払日' },
    special: { ko: '특약사항', en: 'Special Terms', zh: '特别约定', ja: '特約事項' },
    confirmed: { ko: '확정 완료', en: 'Confirmed', zh: '已确认', ja: '確定済み' },
    pendingReview: { ko: '검수 대기', en: 'Review Needed', zh: '待审核', ja: '検収待ち' },
    expiringSoon: { ko: '만료 90일 이내', en: 'Expiring <90d', zh: '90天内到期', ja: '満了90日以内' },
  };

  return (
    <div className="w-full space-y-5">
      <section className="premium-glass-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileScan className="w-5 h-5 text-[#FF6B00]" />
            <h2 className="font-display font-extrabold text-base sm:text-xl">
              {pickText(UI_DICT.ocrTitle, lang)}
            </h2>
          </div>
          {statusBanner && (
            <div className="px-3 py-1.5 rounded-xl bg-[#0ABAB5]/20 border border-[#0ABAB5] text-xs sm:text-sm font-bold text-[#0ABAB5]">
              {statusBanner}
            </div>
          )}
        </div>

        {/* Side-by-side Original Contract Preview + Editable AI Extraction */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Original Document Upload & Viewer */}
          <div
            className={`lg:col-span-5 rounded-xl border p-4 flex flex-col gap-3 ${
              isDark ? 'bg-[#161922] border-[#303748]' : 'bg-[#F8FAFC] border-[#CBD2D9]'
            }`}
          >
            <label className="min-h-[46px] px-4 py-2 rounded-xl border-2 border-dashed border-[#FF6B00] flex items-center justify-center gap-2 font-bold text-xs sm:text-sm text-[#FF6B00] cursor-pointer hover:bg-[#FF6B00]/10">
              <Upload className="w-4 h-4 shrink-0" />
              <span className="truncate">{fileName || pickText(UI_DICT.ocrUploadLabel, lang)}</span>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" className="hidden" onChange={handleFileChange} />
            </label>

            {previewDataUrl && (
              <img
                src={previewDataUrl}
                alt="Contract Preview"
                className="w-full max-h-56 object-contain rounded-xl border border-white/10 bg-black/20"
              />
            )}

            <label className="text-xs font-bold opacity-80">{pickText(UI_DICT.ocrPasteLabel, lang)}</label>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className={`w-full flex-1 p-3 rounded-xl border text-xs sm:text-sm font-mono-tabular leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                isDark ? 'bg-[#12141A] border-[#343C50] text-[#E2E8F0]' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
              }`}
            />

            <button
              type="button"
              disabled={analyzing}
              onClick={runOcrAnalysis}
              className="border-flow-btn min-h-[46px] px-4 rounded-xl bg-[#0ABAB5] hover:bg-[#089E9A] text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{analyzing ? '...' : pickText(UI_DICT.ocrAnalyzeBtn, lang)}</span>
            </button>
          </div>

          {/* Right: Extracted Structured Fields Form */}
          <form onSubmit={handleSaveAndConfirm} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.landlord[lang]}</label>
              <input
                type="text"
                value={form.landlordName}
                onChange={(e) => setForm({ ...form, landlordName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.tenant[lang]}</label>
              <input
                type="text"
                value={form.tenantName}
                onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.phone[lang]}</label>
              <input
                type="text"
                value={form.tenantPhone}
                onChange={(e) => setForm({ ...form, tenantPhone: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.unit[lang]}</label>
              <input
                type="text"
                value={form.unitNumber}
                onChange={(e) => setForm({ ...form, unitNumber: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">{labelMap.address[lang]}</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.start[lang]}</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.end[lang]}</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.deposit[lang]}</label>
              <input
                type="number"
                value={form.deposit}
                onChange={(e) => setForm({ ...form, deposit: Number(e.target.value) })}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.rent[lang]}</label>
              <input
                type="number"
                value={form.monthlyRent}
                onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.fee[lang]}</label>
              <input
                type="number"
                value={form.maintenanceFee}
                onChange={(e) => setForm({ ...form, maintenanceFee: Number(e.target.value) })}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{labelMap.payDay[lang]}</label>
              <input
                type="number"
                min={1}
                max={31}
                value={form.paymentDay}
                onChange={(e) => setForm({ ...form, paymentDay: Number(e.target.value) })}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">{labelMap.special[lang]}</label>
              <input
                type="text"
                value={form.specialTerms}
                onChange={(e) => setForm({ ...form, specialTerms: e.target.value })}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              className="sm:col-span-2 border-flow-btn min-h-[48px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{pickText(UI_DICT.ocrConfirmBtn, lang)}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Contracts Queue */}
      <section className="premium-glass-card rounded-2xl p-4 sm:p-6">
        <h3 className="font-display font-extrabold text-base sm:text-lg mb-3">
          {pickText(UI_DICT.ocrConfirmedList, lang)} ({contracts.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className={`border-b ${isDark ? 'border-[#323846] text-[#9CA3AF]' : 'border-[#E2E8F0] text-[#64748B]'}`}>
                <th className="py-2.5 pr-3">{labelMap.unit[lang]}</th>
                <th className="py-2.5 pr-3">{labelMap.tenant[lang]}</th>
                <th className="py-2.5 pr-3 text-right">{labelMap.deposit[lang]}</th>
                <th className="py-2.5 pr-3 text-right">{labelMap.rent[lang]}</th>
                <th className="py-2.5 pr-3">{labelMap.end[lang]}</th>
                <th className="py-2.5 text-right">OCR</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((c) => (
                <tr key={c.id} className={`border-b ${isDark ? 'border-[#252A36]' : 'border-[#F1F5F9]'}`}>
                  <td className="py-3 pr-3 font-bold">
                    {pickText(c.buildingName, lang)} · {c.unitNumber}
                  </td>
                  <td className="py-3 pr-3">{c.tenantName}</td>
                  <td className="py-3 pr-3 text-right tabular-nums">{c.deposit.toLocaleString()}</td>
                  <td className="py-3 pr-3 text-right tabular-nums">
                    {c.monthlyRent.toLocaleString()} / {c.maintenanceFee.toLocaleString()}
                  </td>
                  <td className="py-3 pr-3 tabular-nums">
                    {c.endDate}{' '}
                    {c.contractStatus === 'expiring_soon' && (
                      <span className="text-amber-400 font-bold ml-1">({labelMap.expiringSoon[lang]})</span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    {c.ocrStatus === 'confirmed' ? (
                      <span className="font-bold text-[#16A34A]">{labelMap.confirmed[lang]}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConfirmExisting(c.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#E55F00] text-white font-bold text-xs cursor-pointer"
                      >
                        {labelMap.pendingReview[lang]} →
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
