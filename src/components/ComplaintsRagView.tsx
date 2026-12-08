import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  PhoneCall,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { pickText, UI_DICT } from '../data/i18n';
import {
  Building,
  Complaint,
  KnowledgeDoc,
  Language,
  RepairVendor,
  ThemeMode,
  WorkOrder,
} from '../types';

interface ComplaintsRagViewProps {
  lang: Language;
  theme: ThemeMode;
  token: string;
  buildings: Building[];
  complaints: Complaint[];
  vendors: RepairVendor[];
  workOrders: WorkOrder[];
  knowledgeDocs: KnowledgeDoc[];
  onRefresh: () => void;
  onCallVendor: (name: string, phone: string) => void;
}

export const ComplaintsRagView: React.FC<ComplaintsRagViewProps> = ({
  lang,
  theme,
  token,
  buildings,
  complaints,
  vendors,
  workOrders,
  knowledgeDocs,
  onRefresh,
  onCallVendor,
}) => {
  const isDark = theme === 'dark';
  const [complaintText, setComplaintText] = useState('');
  const [unitNumber, setUnitNumber] = useState('302호');
  const [buildingId, setBuildingId] = useState(buildings[0]?.id || 'bld-gangnam-01');
  const [submitting, setSubmitting] = useState(false);
  const [followUpPrompt, setFollowUpPrompt] = useState('');

  // RAG search
  const [ragQuery, setRagQuery] = useState('');
  const [ragResults, setRagResults] = useState<KnowledgeDoc[]>(knowledgeDocs);

  async function handleSubmitComplaint(e: React.FormEvent) {
    e.preventDefault();
    if (!complaintText.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/ai/complaint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ buildingId, unitNumber, description: complaintText, lang }),
      });
      if (res.ok) {
        const data = await res.json();
        setFollowUpPrompt(data.followUpQuestion || '');
        setComplaintText('');
        onRefresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignWorkOrder(complaintId: string, vendorId: string) {
    const res = await fetch(`/api/complaints/${complaintId}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ vendorId }),
    });
    if (res.ok) {
      onRefresh();
    }
  }

  async function handleCompleteWorkOrder(woId: string) {
    const res = await fetch(`/api/work-orders/${woId}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ note: '현장 점검 및 수리 완료' }),
    });
    if (res.ok) {
      onRefresh();
    }
  }

  async function handleRagSearch(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/knowledge/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query: ragQuery }),
    });
    if (res.ok) {
      const data = await res.json();
      setRagResults(data.results || []);
    }
  }

  const inputClass = `w-full min-h-[42px] px-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
    isDark ? 'bg-[#1D212C] border-[#3A4254] text-white placeholder-[#7C8599]' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
  }`;

  return (
    <div className="w-full space-y-5">
      {/* AI Complaint Intake & Multi-Turn Follow-Up */}
      <section className="premium-glass-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#FF6B00]" />
          <h2 className="font-display font-extrabold text-base sm:text-xl">
            {pickText(UI_DICT.complaintTitle, lang)}
          </h2>
        </div>

        <form onSubmit={handleSubmitComplaint} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-3">
            <select value={buildingId} onChange={(e) => setBuildingId(e.target.value)} className={inputClass}>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {pickText(b.name, lang)}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <input
              type="text"
              value={unitNumber}
              onChange={(e) => setUnitNumber(e.target.value)}
              placeholder="302호"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-5">
            <input
              type="text"
              required
              value={complaintText}
              onChange={(e) => setComplaintText(e.target.value)}
              placeholder={pickText(UI_DICT.complaintInputPlaceholder, lang)}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="sm:col-span-2 border-flow-btn min-h-[42px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-extrabold text-sm cursor-pointer disabled:opacity-60"
          >
            {submitting ? '...' : pickText(UI_DICT.complaintSubmitBtn, lang)}
          </button>
        </form>

        {followUpPrompt && (
          <div
            className={`p-4 rounded-xl border ${
              isDark ? 'bg-[#1D2533] border-[#0ABAB5] text-[#E2E8F0]' : 'bg-[#F0FDFA] border-[#0ABAB5] text-[#115E59]'
            }`}
          >
            <div className="text-xs font-extrabold text-[#0ABAB5] mb-1">AI Follow-Up Agent</div>
            <div className="text-sm font-medium">{followUpPrompt}</div>
          </div>
        )}

        {/* Active Complaints Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {complaints.map((cmp) => (
            <div
              key={cmp.id}
              className={`p-4 rounded-xl border space-y-2 ${
                cmp.urgency === 'critical'
                  ? 'border-red-500 bg-red-500/10'
                  : isDark
                    ? 'bg-[#171A23] border-[#303748]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="flex items-center gap-1 text-[#FF6B00]">
                  {cmp.urgency === 'critical' && <AlertTriangle className="w-4 h-4 text-red-500" />}
                  {pickText(cmp.buildingName, lang)} · {cmp.unitNumber} ({cmp.tenantName})
                </span>
                <span className={cmp.urgency === 'critical' ? 'text-red-500' : 'text-[#0ABAB5]'}>
                  {cmp.urgency.toUpperCase()} · {cmp.status}
                </span>
              </div>
              <h3 className="font-bold text-sm sm:text-base">{pickText(cmp.title, lang)}</h3>
              <p className="text-xs opacity-80">{pickText(cmp.description, lang)}</p>
              <div className="text-xs pt-1">
                <strong>Cause:</strong> {pickText(cmp.causeCandidate, lang)}
              </div>
              <div className="text-xs opacity-85">
                <strong>Cost Guidance:</strong> {pickText(cmp.costGuidance, lang)}
              </div>
              {cmp.status !== 'assigned' && cmp.status !== 'completed' && (
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAssignWorkOrder(cmp.id, vendors[0]?.id || 'vnd-01')}
                    className="min-h-[36px] px-3 rounded-lg bg-[#0ABAB5] hover:bg-[#089E9A] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{pickText(UI_DICT.assignWorkOrder, lang)}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Split: 250-Unit RAG Search + Verified Vendors & Work Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* RAG Knowledge Base */}
        <section className="lg:col-span-6 premium-glass-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#0ABAB5]" />
            <h3 className="font-display font-extrabold text-base sm:text-lg">250-Unit RAG Knowledge</h3>
          </div>
          <form onSubmit={handleRagSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
              <input
                type="text"
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                placeholder={pickText(UI_DICT.ragSearchPlaceholder, lang)}
                className={`${inputClass} pl-9`}
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[#0ABAB5] hover:bg-[#089E9A] text-white font-bold text-xs sm:text-sm cursor-pointer shrink-0"
            >
              {pickText(UI_DICT.ragSearchBtn, lang)}
            </button>
          </form>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {ragResults.map((doc) => (
              <div
                key={doc.id}
                className={`p-3 rounded-xl border text-xs sm:text-sm space-y-1 ${
                  isDark ? 'bg-[#171A23] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="font-bold text-[#FF6B00]">{pickText(doc.title, lang)}</div>
                <p className="opacity-85 leading-relaxed">{pickText(doc.excerpt, lang)}</p>
                <div className="text-[11px] opacity-60">
                  {doc.buildingScope} · {doc.chunksCount} chunks · {doc.indexedAt}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Verified Repair Vendors + Active Work Orders */}
        <section className="lg:col-span-6 premium-glass-card rounded-2xl p-4 sm:p-5 space-y-4">
          <h3 className="font-display font-extrabold text-base sm:text-lg">
            {pickText(UI_DICT.vendorSectionTitle, lang)}
          </h3>
          <div className="space-y-2">
            {vendors.map((v) => (
              <div
                key={v.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  isDark ? 'bg-[#171A23] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">
                    {pickText(v.name, lang)} · ★ {v.rating}
                  </div>
                  <div className="text-xs opacity-80">
                    {pickText(v.specialty, lang)} · {pickText(v.responseTime, lang)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCallVendor(pickText(v.name, lang), v.phone)}
                  className="min-h-[36px] px-3 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{pickText(UI_DICT.btnCall, lang)}</span>
                </button>
              </div>
            ))}
          </div>

          <h4 className="font-display font-bold text-sm pt-2 border-t border-white/10">Facility Work Orders</h4>
          <div className="space-y-2">
            {workOrders.map((wo) => (
              <div
                key={wo.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs sm:text-sm ${
                  isDark ? 'bg-[#171A23] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div>
                  <div className="font-bold">
                    {pickText(wo.buildingName, lang)} {wo.unitNumber} · {wo.assigneeName}
                  </div>
                  <div className="text-xs opacity-75">
                    {pickText(wo.summary, lang)} ({wo.vendorName})
                  </div>
                </div>
                {wo.status === 'completed' ? (
                  <span className="font-bold text-[#16A34A] flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    OK
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleCompleteWorkOrder(wo.id)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs cursor-pointer shrink-0"
                  >
                    {pickText(UI_DICT.completeWorkOrder, lang)}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
