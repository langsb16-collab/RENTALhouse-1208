import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Calculator,
  FileScan,
  LayoutDashboard,
  MessageSquareWarning,
  ShieldCheck,
} from 'lucide-react';
import { AdminConsoleView } from './components/AdminConsoleView';
import { BillingAllocationView } from './components/BillingAllocationView';
import { BuildingsDistrictsView } from './components/BuildingsDistrictsView';
import { ComplaintsRagView } from './components/ComplaintsRagView';
import { DashboardOverview, WorkspaceTab } from './components/DashboardOverview';
import { FaqAccordion } from './components/FaqAccordion';
import { LoginScreen } from './components/LoginScreen';
import { OcrContractsView } from './components/OcrContractsView';
import {
  ExternalCallRequest,
  ExternalInquiryRequest,
  SupportChatWidget,
} from './components/SupportChatWidget';
import { TopUtilityBar } from './components/TopUtilityBar';
import { pickText, UI_DICT } from './data/i18n';
import {
  AuditLog,
  Building,
  ChatMessage,
  CommunityPost,
  Complaint,
  Contract,
  Invitation,
  Invoice,
  KnowledgeDoc,
  Language,
  PaymentRecord,
  RepairVendor,
  ThemeMode,
  User,
  WorkOrder,
} from './types';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('moa_lang');
    return saved === 'en' || saved === 'zh' || saved === 'ja' || saved === 'ko' ? saved : 'ko';
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('moa_theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');

  // Shared live entities
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [vendors, setVendors] = useState<RepairVendor[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState<KnowledgeDoc[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);

  // External triggers for Left-Bottom Support Chat & Voice Call UI
  const [externalCall, setExternalCall] = useState<ExternalCallRequest | null>(null);
  const [externalInquiry, setExternalInquiry] = useState<ExternalInquiryRequest | null>(null);

  // Apply Theme Class without FOUC
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.style.colorScheme = 'light';
    }
    localStorage.setItem('moa_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('moa_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // Initial chat messages fetch even on Login screen
  useEffect(() => {
    fetch('/api/chat/messages')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.messages)) {
          setChatMessages(data.messages);
        }
      })
      .catch(() => {});
  }, []);

  const loadBootstrap = useCallback(async (authToken: string) => {
    const res = await fetch('/api/bootstrap', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    setBuildings(data.buildings || []);
    setContracts(data.contracts || []);
    setInvoices(data.invoices || []);
    setPayments(data.payments || []);
    setPosts(data.posts || []);
    setComplaints(data.complaints || []);
    setVendors(data.vendors || []);
    setWorkOrders(data.workOrders || []);
    setKnowledgeDocs(data.knowledgeDocs || []);
    setInvitations(data.invitations || []);
    setChatMessages(data.chatMessages || []);
    setAuditLogs(data.auditLogs || []);
    setUsersList(data.users || []);
  }, []);

  function handleAuthenticated(authToken: string, authedUser: User) {
    setToken(authToken);
    setUser(authedUser);
    setActiveTab(authedUser.role === 'superAdmin' ? 'admin' : 'dashboard');
    loadBootstrap(authToken);
  }

  async function handleLogout() {
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken('');
    setUser(null);
    setActiveTab('dashboard');
  }

  function triggerCall(calleeName: string, calleePhone: string) {
    setExternalCall({ id: Date.now(), calleeName, calleePhone, mode: 'voice' });
  }

  function triggerInquiry(targetName: string, subject: string) {
    setExternalInquiry({ id: Date.now(), targetName, subject });
  }

  const isDark = theme === 'dark';

  const navItems: Array<{ id: WorkspaceTab; label: string; icon: React.ReactNode; adminOnly?: boolean }> = [
    { id: 'dashboard', label: pickText(UI_DICT.navDashboard, lang), icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'buildings', label: pickText(UI_DICT.navBuildings, lang), icon: <Building2 className="w-5 h-5" /> },
    { id: 'ocr', label: pickText(UI_DICT.navOcr, lang), icon: <FileScan className="w-5 h-5" /> },
    { id: 'billing', label: pickText(UI_DICT.navBilling, lang), icon: <Calculator className="w-5 h-5" /> },
    { id: 'complaints', label: pickText(UI_DICT.navComplaints, lang), icon: <MessageSquareWarning className="w-5 h-5" /> },
    {
      id: 'admin',
      label: pickText(UI_DICT.navAdmin, lang),
      icon: <ShieldCheck className="w-5 h-5" />,
      adminOnly: true,
    },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.adminOnly || user?.role === 'superAdmin' || user?.role === 'repAdmin'
  );

  return (
    <div
      className={`min-h-screen w-full theme-surface ${
        isDark ? 'bg-[#12141A] text-[#F4F6FA]' : 'bg-[#F5F6F8] text-[#1A1D20]'
      }`}
    >
      {!user ? (
        <LoginScreen
          lang={lang}
          onChangeLang={setLang}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onAuthenticated={handleAuthenticated}
        />
      ) : (
        <div className="min-h-screen w-full flex flex-col">
          <TopUtilityBar
            lang={lang}
            onChangeLang={setLang}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            user={user}
            onLogout={handleLogout}
          />

          {/* Responsive Split Architecture: Desktop Sidebar + Full-Width Content | Mobile 8px Padding Scroll + Bottom Action Nav */}
          <div className="flex-1 w-full max-w-none flex flex-col lg:flex-row">
            {/* Desktop Left Sidebar */}
            <aside
              className={`hidden lg:flex lg:w-64 xl:w-72 shrink-0 flex-col border-r p-4 gap-2 ${
                isDark ? 'bg-[#161922] border-[#2C3242]' : 'bg-white border-[#E2E6EC]'
              }`}
            >
              <div className={`text-xs px-2 pb-2 border-b ${isDark ? 'border-[#2C3242] text-[#9CA3AF]' : 'border-[#E2E6EC] text-[#64748B]'}`}>
                {pickText(UI_DICT.brandSub, lang)}
              </div>
              {visibleNav.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`min-h-[46px] px-3.5 rounded-xl font-bold text-sm flex items-center gap-3 text-left cursor-pointer transition-all ${
                      active
                        ? 'bg-[#FF6B00] text-white shadow-md shadow-orange-500/25'
                        : isDark
                          ? 'text-[#CBD5E1] hover:bg-[#222736] hover:text-white'
                          : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#1A1D20]'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </aside>

            {/* Full-Width Main Workspace Viewport (Zero max-w-4xl restrictions; 8px mobile padding) */}
            <main className="flex-1 w-full max-w-none px-2 sm:px-5 lg:px-6 py-4 sm:py-6 pb-28 lg:pb-24 min-w-0">
              {activeTab === 'dashboard' && (
                <DashboardOverview
                  lang={lang}
                  theme={theme}
                  buildings={buildings}
                  invoices={invoices}
                  complaints={complaints}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'buildings' && (
                <BuildingsDistrictsView
                  lang={lang}
                  theme={theme}
                  token={token}
                  buildings={buildings}
                  posts={posts}
                  onBuildingAdded={(b) => setBuildings((prev) => [b, ...prev])}
                  onPostUpdated={(p, isNew) =>
                    setPosts((prev) => (isNew ? [p, ...prev] : prev.map((x) => (x.id === p.id ? p : x))))
                  }
                  onInquiry={triggerInquiry}
                  onCall={triggerCall}
                />
              )}

              {activeTab === 'ocr' && (
                <OcrContractsView
                  lang={lang}
                  theme={theme}
                  token={token}
                  buildings={buildings}
                  contracts={contracts}
                  onContractSaved={(c, replace) =>
                    setContracts((prev) => (replace ? prev.map((x) => (x.id === c.id ? c : x)) : [c, ...prev]))
                  }
                  onInvoiceCreated={() => loadBootstrap(token)}
                />
              )}

              {activeTab === 'billing' && (
                <BillingAllocationView
                  lang={lang}
                  theme={theme}
                  token={token}
                  invoices={invoices}
                  payments={payments}
                  onDataRefresh={() => loadBootstrap(token)}
                />
              )}

              {activeTab === 'complaints' && (
                <ComplaintsRagView
                  lang={lang}
                  theme={theme}
                  token={token}
                  buildings={buildings}
                  complaints={complaints}
                  vendors={vendors}
                  workOrders={workOrders}
                  knowledgeDocs={knowledgeDocs}
                  onRefresh={() => loadBootstrap(token)}
                  onCallVendor={triggerCall}
                />
              )}

              {activeTab === 'admin' && (
                <AdminConsoleView
                  lang={lang}
                  theme={theme}
                  token={token}
                  user={user}
                  buildings={buildings}
                  users={usersList}
                  invitations={invitations}
                  chatMessages={chatMessages}
                  auditLogs={auditLogs}
                  onRefresh={() => loadBootstrap(token)}
                  onChatUpdate={setChatMessages}
                />
              )}
            </main>
          </div>

          {/* Mobile Action Navigation Strip (Compact <= 15% mobile height) */}
          <nav
            className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t px-16 py-1.5 flex items-center justify-around gap-1 backdrop-blur-md ${
              isDark ? 'bg-[#171A23]/95 border-[#2E3444]' : 'bg-white/95 border-[#CBD2D9]'
            }`}
          >
            {visibleNav.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-label={item.label}
                  className={`min-h-[44px] flex-1 rounded-xl flex flex-col items-center justify-center gap-0.5 px-1 cursor-pointer ${
                    active ? 'text-[#FF6B00] font-extrabold' : isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
                  }`}
                >
                  {item.icon}
                  <span className="text-[10px] truncate max-w-[56px]">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Dual Corner Persistent Floating Widgets (Visible from First Login Screen!) */}
      <SupportChatWidget
        lang={lang}
        theme={theme}
        user={user}
        messages={chatMessages}
        onMessagesChange={setChatMessages}
        externalCall={externalCall}
        externalInquiry={externalInquiry}
      />
      <FaqAccordion lang={lang} theme={theme} />
    </div>
  );
}
