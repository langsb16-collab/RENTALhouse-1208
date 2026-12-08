import React, { useState } from 'react';
import { Headset, KeyRound, Send, Shield, UserPlus, Ban } from 'lucide-react';
import { pickText, ROLE_LABELS, UI_DICT } from '../data/i18n';
import {
  AuditLog,
  Building,
  ChatMessage,
  Invitation,
  Language,
  ThemeMode,
  User,
  UserRole,
} from '../types';

interface AdminConsoleViewProps {
  lang: Language;
  theme: ThemeMode;
  token: string;
  user: User;
  buildings: Building[];
  users: User[];
  invitations: Invitation[];
  chatMessages: ChatMessage[];
  auditLogs: AuditLog[];
  onRefresh: () => void;
  onChatUpdate: (messages: ChatMessage[]) => void;
}

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  lang,
  theme,
  token,
  user,
  buildings,
  users,
  invitations,
  chatMessages,
  auditLogs,
  onRefresh,
  onChatUpdate,
}) => {
  const isDark = theme === 'dark';
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteBuildingId, setInviteBuildingId] = useState(buildings[0]?.id || 'bld-gangnam-01');
  const [inviteRole, setInviteRole] = useState<UserRole>('buildingManager');
  const [adminReply, setAdminReply] = useState('');

  if (user.role !== 'superAdmin' && user.role !== 'repAdmin') {
    return (
      <div className="premium-glass-card rounded-2xl p-8 text-center font-bold">
        {pickText(ROLE_LABELS.superAdmin, lang)} Access Required
      </div>
    );
  }

  async function handleSendInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const res = await fetch('/api/invitations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ email: inviteEmail, buildingId: inviteBuildingId, role: inviteRole }),
    });
    if (res.ok) {
      setInviteEmail('');
      onRefresh();
    }
  }

  async function handleRevokeInvite(id: string) {
    const res = await fetch(`/api/invitations/${id}/revoke`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      onRefresh();
    }
  }

  async function handleRoleChange(userId: string, buildingId: string, role: UserRole) {
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ buildingId, role }),
    });
    if (res.ok) {
      onRefresh();
    }
  }

  async function handleSendAdminReply(e: React.FormEvent) {
    e.preventDefault();
    if (!adminReply.trim()) return;
    const res = await fetch('/api/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderId: user.id,
        senderName: pickText(ROLE_LABELS.superAdmin, lang),
        senderRole: 'admin',
        text: adminReply.trim(),
        targetLang: lang,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setAdminReply('');
      if (Array.isArray(data.messages)) {
        onChatUpdate(data.messages);
      }
    }
  }

  const inputClass = `w-full min-h-[42px] px-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
    isDark ? 'bg-[#1D212C] border-[#3A4254] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
  }`;

  return (
    <div className="w-full space-y-5">
      {/* Top Row: Live User Support Chat Reply Console + 7-Day RBAC Invite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Support Chat Reply Desk */}
        <section className="lg:col-span-6 premium-glass-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Headset className="w-5 h-5 text-[#0ABAB5]" />
            <h2 className="font-display font-extrabold text-base sm:text-lg">
              {pickText(UI_DICT.adminChatTitle, lang)}
            </h2>
          </div>

          <div
            className={`rounded-xl border p-3 h-64 overflow-y-auto space-y-2.5 ${
              isDark ? 'bg-[#14171F] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#CBD2D9]'
            }`}
          >
            {chatMessages.map((m) => (
              <div
                key={m.id}
                className={`p-2.5 rounded-xl text-xs sm:text-sm ${
                  m.senderRole === 'admin'
                    ? 'bg-[#0ABAB5]/20 border border-[#0ABAB5]/50'
                    : isDark
                      ? 'bg-[#1E2330]'
                      : 'bg-white border border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold opacity-75 mb-1">
                  <span>
                    {m.senderName} ({m.senderRole})
                  </span>
                  <span>{m.createdAt.slice(11, 19)}</span>
                </div>
                <div>{m.text}</div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendAdminReply} className="flex items-center gap-2">
            <input
              type="text"
              value={adminReply}
              onChange={(e) => setAdminReply(e.target.value)}
              placeholder={pickText(UI_DICT.adminReplyPlaceholder, lang)}
              className={inputClass}
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[#0ABAB5] hover:bg-[#089E9A] text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{pickText(UI_DICT.adminReplyBtn, lang)}</span>
            </button>
          </form>
        </section>

        {/* Per-Building RBAC & 7-Day Invitations */}
        <section className="lg:col-span-6 premium-glass-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#FF6B00]" />
            <h2 className="font-display font-extrabold text-base sm:text-lg">
              {pickText(UI_DICT.adminRbacTitle, lang)}
            </h2>
          </div>

          <form onSubmit={handleSendInvite} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="manager@moa.kr"
              className={inputClass}
            />
            <select
              value={inviteBuildingId}
              onChange={(e) => setInviteBuildingId(e.target.value)}
              className={inputClass}
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {pickText(b.name, lang)}
                </option>
              ))}
            </select>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
              className={inputClass}
            >
              {(['repAdmin', 'buildingManager', 'staff', 'readOnly', 'facilityManager'] as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {pickText(ROLE_LABELS[r], lang)}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-3 min-h-[42px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{pickText(UI_DICT.inviteBtn, lang)}</span>
            </button>
          </form>

          <div className="space-y-2 max-h-44 overflow-y-auto">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                  isDark ? 'bg-[#171A23] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    {inv.email} · {pickText(ROLE_LABELS[inv.role] || ROLE_LABELS.staff, lang)}
                  </div>
                  <div className="opacity-70 font-mono-tabular">
                    {inv.token} · {inv.status}
                  </div>
                </div>
                {inv.status !== 'revoked' && (
                  <button
                    type="button"
                    onClick={() => handleRevokeInvite(inv.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{pickText(UI_DICT.revokeBtn, lang)}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Row: Building Role Matrix + Security Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 premium-glass-card rounded-2xl p-4 sm:p-5 overflow-x-auto">
          <h3 className="font-display font-extrabold text-base mb-3 flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#FF6B00]" />
            <span>RBAC Matrix</span>
          </h3>
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className={`border-b ${isDark ? 'border-[#323846] text-[#9CA3AF]' : 'border-[#E2E8F0] text-[#64748B]'}`}>
                <th className="py-2 pr-3">User</th>
                {buildings.slice(0, 3).map((b) => (
                  <th key={b.id} className="py-2 pr-3">
                    {pickText(b.name, lang)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className={`border-b ${isDark ? 'border-[#252A36]' : 'border-[#F1F5F9]'}`}>
                  <td className="py-2.5 pr-3 font-bold">
                    {u.displayName} ({u.username})
                  </td>
                  {buildings.slice(0, 3).map((b) => (
                    <td key={b.id} className="py-2.5 pr-3">
                      <select
                        value={u.buildingPermissions?.[b.id] || 'readOnly'}
                        onChange={(e) => handleRoleChange(u.id, b.id, e.target.value as UserRole)}
                        className={`px-2 py-1 rounded-lg border text-xs ${
                          isDark ? 'bg-[#1D212C] border-[#3A4254] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                        }`}
                      >
                        {(['superAdmin', 'buildingManager', 'staff', 'readOnly', 'facilityManager', 'tenant'] as UserRole[]).map(
                          (r) => (
                            <option key={r} value={r}>
                              {pickText(ROLE_LABELS[r], lang)}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="lg:col-span-5 premium-glass-card rounded-2xl p-4 sm:p-5 space-y-2">
          <h3 className="font-display font-extrabold text-base mb-2">{pickText(UI_DICT.auditLogTitle, lang)}</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className={`p-2.5 rounded-xl border text-xs ${
                  isDark ? 'bg-[#171A23] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="font-bold">
                  {log.actor} — {log.action}
                </div>
                <div className="opacity-70 font-mono-tabular">
                  {log.target} · {log.timestamp.slice(0, 19).replace('T', ' ')}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
