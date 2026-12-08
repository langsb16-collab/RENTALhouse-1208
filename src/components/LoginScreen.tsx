import React, { useState } from 'react';
import {
  ShieldCheck,
  UserCheck,
  Mail,
  UserPlus,
  Sparkles,
  MessageCircle,
  Send,
  Camera,
  Share2,
  Lock,
  ArrowRight,
  KeyRound,
  Building2,
} from 'lucide-react';
import { AuthProvider, Language, ThemeMode, User } from '../types';
import { pickText, UI_DICT } from '../data/i18n';
import { TopUtilityBar } from './TopUtilityBar';

interface LoginScreenProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (token: string, user: User) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  onAuthenticated,
}) => {
  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState<'member' | 'admin'>('member');
  const [memberMode, setMemberMode] = useState<'login' | 'email' | 'register'>('login');

  // Form States
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [adminId, setAdminId] = useState('admin');
  const [adminPassword, setAdminPassword] = useState('');

  // Social confirmation drawer/modal state (no fake alerts!)
  const [pendingSocial, setPendingSocial] = useState<AuthProvider | null>(null);
  const [socialName, setSocialName] = useState('');
  const [socialEmail, setSocialEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const errorTextMap: Record<string, Record<Language, string>> = {
    INVALID_ADMIN_CREDENTIALS: {
      ko: '관리자 아이디 또는 비밀번호가 일치하지 않습니다.',
      en: 'Invalid admin ID or password.',
      zh: '管理员账号或密码不正确。',
      ja: '管理者IDまたはパスワードが正しくありません。',
    },
    INVALID_PASSWORD: {
      ko: '비밀번호가 일치하지 않습니다.',
      en: 'Incorrect password.',
      zh: '密码不正确。',
      ja: 'パスワードが一致しません。',
    },
    MISSING_IDENTIFIER: {
      ko: '아이디 또는 이메일을 입력해 주세요.',
      en: 'Please enter your username or email.',
      zh: '请输入用户名或邮箱。',
      ja: 'IDまたはメールアドレスを入力してください。',
    },
    PASSWORD_MIN_4: {
      ko: '비밀번호는 4자 이상 입력해 주세요.',
      en: 'Password must be at least 4 characters.',
      zh: '密码至少需要 4 位字符。',
      ja: 'パスワードは4文字以上で入力してください。',
    },
    ACCOUNT_ALREADY_EXISTS: {
      ko: '이미 등록된 계정입니다. 로그인을 이용해 주세요.',
      en: 'Account already exists. Please sign in.',
      zh: '该账号已存在，请直接登录。',
      ja: '既に登録済みのアカウントです。ログインしてください。',
    },
    USE_ADMIN_TAB: {
      ko: '최고 관리자 계정은 상단 관리자 로그인 탭을 이용해 주세요.',
      en: 'Please use the Admin Login tab for Super Admin access.',
      zh: '最高管理员请切换至“管理员登录”标签进行登录。',
      ja: '最高管理者アカウントは「管理者ログイン」タブをご利用ください。',
    },
  };

  async function submitAuth(payload: Record<string, string>, endpoint = '/api/auth/login') {
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const code = String(data.error || '');
        setErrorMsg(errorTextMap[code]?.[lang] || data.error || 'Authentication failed');
        setLoading(false);
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setErrorMsg(
        lang === 'en'
          ? 'Network connection error. Please try again.'
          : lang === 'zh'
            ? '网络连接异常，请重试。'
            : lang === 'ja'
              ? 'ネットワーク接続エラーです。再試行してください。'
              : '서버 연결에 실패했습니다. 다시 시도해 주세요.'
      );
      setLoading(false);
    }
  }

  function handleMemberSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (memberMode === 'register') {
      submitAuth(
        {
          username: identifier.split('@')[0],
          email: identifier.includes('@') ? identifier : `${identifier}@moa-platform.kr`,
          password,
          displayName: displayName || identifier,
          role: 'buildingManager',
        },
        '/api/auth/register'
      );
    } else {
      submitAuth({
        provider: memberMode === 'email' ? 'email' : 'member',
        username: identifier,
        email: identifier,
        password,
        displayName,
      });
    }
  }

  function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAuth({
      provider: 'admin',
      username: adminId,
      password: adminPassword,
    });
  }

  function openSocialConfirm(provider: AuthProvider) {
    setErrorMsg('');
    setPendingSocial(provider);
    setSocialName(`${provider.toUpperCase()} Manager`);
    setSocialEmail(`${provider}.user@moa-platform.kr`);
  }

  const socialButtons: Array<{
    id: AuthProvider;
    label: string;
    bgClass: string;
    textClass: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'google',
      label: pickText(UI_DICT.loginGoogle, lang),
      bgClass: isDark ? 'bg-[#262B38] hover:bg-[#2F3647] border-[#40485C]' : 'bg-white hover:bg-slate-50 border-[#CBD2D9]',
      textClass: isDark ? 'text-white' : 'text-[#1A1D20]',
      icon: (
        <span className="w-7 h-7 rounded-lg bg-[#EA4335] text-white font-black text-sm flex items-center justify-center shrink-0">
          G
        </span>
      ),
    },
    {
      id: 'naver',
      label: pickText(UI_DICT.loginNaver, lang),
      bgClass: 'bg-[#03C75A] hover:bg-[#02B150] border-[#03C75A]',
      textClass: 'text-white',
      icon: (
        <span className="w-7 h-7 rounded-lg bg-white/20 text-white font-black text-sm flex items-center justify-center shrink-0">
          N
        </span>
      ),
    },
    {
      id: 'kakao',
      label: pickText(UI_DICT.loginKakao, lang),
      bgClass: 'bg-[#FEE500] hover:bg-[#F3DB00] border-[#E6CE00]',
      textClass: 'text-[#191919]',
      icon: (
        <span className="w-7 h-7 rounded-lg bg-[#191919]/10 text-[#191919] flex items-center justify-center shrink-0">
          <MessageCircle className="w-4 h-4 fill-current" />
        </span>
      ),
    },
    {
      id: 'telegram',
      label: pickText(UI_DICT.loginTelegram, lang),
      bgClass: 'bg-[#26A5E4] hover:bg-[#1E96D1] border-[#26A5E4]',
      textClass: 'text-white',
      icon: (
        <span className="w-7 h-7 rounded-lg bg-white/20 text-white flex items-center justify-center shrink-0">
          <Send className="w-4 h-4" />
        </span>
      ),
    },
    {
      id: 'instagram',
      label: pickText(UI_DICT.loginInstagram, lang),
      bgClass: 'bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] hover:opacity-95 border-transparent',
      textClass: 'text-white',
      icon: (
        <span className="w-7 h-7 rounded-lg bg-white/20 text-white flex items-center justify-center shrink-0">
          <Camera className="w-4 h-4" />
        </span>
      ),
    },
    {
      id: 'x',
      label: pickText(UI_DICT.loginX, lang),
      bgClass: isDark ? 'bg-[#1D202A] hover:bg-[#282C3A] border-[#4B5563]' : 'bg-[#111827] hover:bg-[#1F2937] border-[#111827]',
      textClass: 'text-white',
      icon: (
        <span className="w-7 h-7 rounded-lg bg-white/15 text-white font-black text-sm flex items-center justify-center shrink-0">
          𝕏
        </span>
      ),
    },
    {
      id: 'wechat',
      label: pickText(UI_DICT.loginWechat, lang),
      bgClass: 'bg-[#07C160] hover:bg-[#06AD56] border-[#07C160]',
      textClass: 'text-white',
      icon: (
        <span className="w-7 h-7 rounded-lg bg-white/20 text-white flex items-center justify-center shrink-0">
          <Share2 className="w-4 h-4" />
        </span>
      ),
    },
  ];

  return (
    <div
      className={`min-h-screen w-full flex flex-col theme-surface ${
        isDark ? 'bg-[#12141A] text-[#F4F6FA]' : 'bg-[#F5F6F8] text-[#1A1D20]'
      }`}
    >
      <TopUtilityBar
        lang={lang}
        onChangeLang={onChangeLang}
        theme={theme}
        onToggleTheme={onToggleTheme}
        user={null}
      />

      {/* Full-Width Responsive Container: Mobile 8px padding, Desktop full stretch */}
      <main className="flex-1 w-full max-w-none px-2 sm:px-6 lg:px-10 py-4 sm:py-8 pb-24">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-stretch">
          {/* Left Executive Architectural Showcase (Desktop prominent, Mobile compact banner) */}
          <section className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div className="border-flow-card flex-1 flex flex-col">
              <div className="border-flow-inner flex-1 flex flex-col justify-between p-4 sm:p-8 gap-6">
                <div>
                  <h1 className="font-display font-extrabold text-2xl sm:text-4xl leading-tight tracking-tight text-balance">
                    {pickText(UI_DICT.loginHeroTitle, lang)}
                  </h1>
                  <p
                    className={`mt-3 text-sm sm:text-base leading-relaxed ${
                      isDark ? 'text-[#C8CDD8]' : 'text-[#424952]'
                    }`}
                  >
                    {pickText(UI_DICT.loginHeroDesc, lang)}
                  </p>
                </div>

                {/* High-Fidelity Architecture Image */}
                <div className="relative rounded-2xl overflow-hidden border border-white/10 aspect-[16/9] bg-[#1E222D]">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/moa_hero_building_1796706700504.jpg"
                      alt={pickText(UI_DICT.brandName, lang)}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1E293B] to-[#0F172A] text-white">
                      <Building2 className="w-12 h-12 text-[#FF6B00]" />
                      <span className="font-display font-bold text-lg">{pickText(UI_DICT.brandName, lang)}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-white text-xs sm:text-sm font-semibold">
                    <span>250 {pickText(UI_DICT.unitCountSuffix, lang)} · RAG</span>
                    <span>234 {pickText(UI_DICT.districtCountLabel, lang)}</span>
                  </div>
                </div>

                {/* 3 Key Operational Metrics */}
                <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-1">
                  <div
                    className={`p-3 rounded-xl border ${
                      isDark ? 'bg-[#222632] border-[#323846]' : 'bg-[#F8FAFC] border-[#E2E6EC]'
                    }`}
                  >
                    <div className={`text-xs ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
                      {pickText(UI_DICT.kpiRate, lang)}
                    </div>
                    <div className={`text-xl sm:text-2xl font-black tabular-nums mt-1 ${isDark ? 'kpi-metallic-dark' : 'kpi-metallic-light'}`}>
                      92.0%
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      isDark ? 'bg-[#222632] border-[#323846]' : 'bg-[#F8FAFC] border-[#E2E6EC]'
                    }`}
                  >
                    <div className={`text-xs ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
                      {pickText(UI_DICT.allDistricts, lang)}
                    </div>
                    <div className={`text-xl sm:text-2xl font-black tabular-nums mt-1 ${isDark ? 'kpi-metallic-dark' : 'kpi-metallic-light'}`}>
                      234
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      isDark ? 'bg-[#222632] border-[#323846]' : 'bg-[#F8FAFC] border-[#E2E6EC]'
                    }`}
                  >
                    <div className={`text-xs ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
                      {pickText(UI_DICT.faqTitle, lang)}
                    </div>
                    <div className={`text-xl sm:text-2xl font-black tabular-nums mt-1 ${isDark ? 'kpi-metallic-dark' : 'kpi-metallic-light'}`}>
                      30
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Right Auth & Admin Portal */}
          <section className="lg:col-span-6 flex flex-col">
            <div className="premium-glass-card rounded-2xl p-4 sm:p-8 flex-1 flex flex-col gap-5">
              {/* Top Mode Switcher: Member/Social vs Super Admin */}
              <div
                className={`grid grid-cols-2 gap-2 p-1.5 rounded-xl border ${
                  isDark ? 'bg-[#151821] border-[#2E3444]' : 'bg-[#ECEFF4] border-[#D5DCE4]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('member');
                    setErrorMsg('');
                  }}
                  className={`min-h-[44px] rounded-lg font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    activeTab === 'member'
                      ? 'bg-[#FF6B00] text-white shadow-md'
                      : isDark
                        ? 'text-[#CBD5E1] hover:text-white'
                        : 'text-[#475569] hover:text-[#1A1D20]'
                  }`}
                >
                  <UserCheck className="w-5 h-5" />
                  <span>{pickText(UI_DICT.loginTabMember, lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('admin');
                    setErrorMsg('');
                  }}
                  className={`min-h-[44px] rounded-lg font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    activeTab === 'admin'
                      ? 'bg-[#FF6B00] text-white shadow-md'
                      : isDark
                        ? 'text-[#CBD5E1] hover:text-white'
                        : 'text-[#475569] hover:text-[#1A1D20]'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" />
                  <span>{pickText(UI_DICT.loginTabAdmin, lang)}</span>
                </button>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-red-500/40 bg-red-500/15 text-red-400 font-semibold text-sm"
                >
                  {errorMsg}
                </div>
              )}

              {activeTab === 'member' ? (
                <div className="flex flex-col gap-5">
                  {/* Auth sub-tabs: Member Login | Email Login | Sign Up */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setMemberMode('login')}
                      className={`min-h-[44px] px-2 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        memberMode === 'login'
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                          : isDark
                            ? 'bg-[#222634] border-[#383F52] text-[#E2E8F0] hover:border-[#FF6B00]'
                            : 'bg-white border-[#CBD2D9] text-[#1A1D20] hover:border-[#FF6B00]'
                      }`}
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span className="truncate">{pickText(UI_DICT.loginMemberBtn, lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMemberMode('email')}
                      className={`min-h-[44px] px-2 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        memberMode === 'email'
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                          : isDark
                            ? 'bg-[#222634] border-[#383F52] text-[#E2E8F0] hover:border-[#FF6B00]'
                            : 'bg-white border-[#CBD2D9] text-[#1A1D20] hover:border-[#FF6B00]'
                      }`}
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span className="truncate">{pickText(UI_DICT.loginEmailBtn, lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMemberMode('register')}
                      className={`min-h-[44px] px-2 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        memberMode === 'register'
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                          : isDark
                            ? 'bg-[#222634] border-[#383F52] text-[#E2E8F0] hover:border-[#FF6B00]'
                            : 'bg-white border-[#CBD2D9] text-[#1A1D20] hover:border-[#FF6B00]'
                      }`}
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span className="truncate">{pickText(UI_DICT.loginRegisterBtn, lang)}</span>
                    </button>
                  </div>

                  {/* Standard Login / Register Form */}
                  <form onSubmit={handleMemberSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {memberMode === 'register' && (
                      <div className="sm:col-span-2">
                        <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>
                          {pickText(UI_DICT.displayNameLabel, lang)}
                        </label>
                        <input
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder={pickText(UI_DICT.displayNameLabel, lang)}
                          className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                            isDark
                              ? 'bg-[#1D212C] border-[#3B4254] text-white placeholder-[#7C8599]'
                              : 'bg-white border-[#CBD2D9] text-[#1A1D20] placeholder-[#94A3B8]'
                          }`}
                        />
                      </div>
                    )}
                    <div>
                      <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>
                        {pickText(UI_DICT.emailLabel, lang)}
                      </label>
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="minjun@example.com"
                        className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                          isDark
                            ? 'bg-[#1D212C] border-[#3B4254] text-white placeholder-[#7C8599]'
                            : 'bg-white border-[#CBD2D9] text-[#1A1D20] placeholder-[#94A3B8]'
                        }`}
                      />
                    </div>
                    <div>
                      <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>
                        {pickText(UI_DICT.passwordLabel, lang)}
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••"
                        className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                          isDark
                            ? 'bg-[#1D212C] border-[#3B4254] text-white placeholder-[#7C8599]'
                            : 'bg-white border-[#CBD2D9] text-[#1A1D20] placeholder-[#94A3B8]'
                        }`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="sm:col-span-2 border-flow-btn min-h-[48px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer disabled:opacity-60"
                    >
                      <span>
                        {memberMode === 'register'
                          ? pickText(UI_DICT.loginRegisterBtn, lang)
                          : memberMode === 'email'
                            ? pickText(UI_DICT.loginEmailBtn, lang)
                            : pickText(UI_DICT.loginMemberBtn, lang)}
                      </span>
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </form>

                  {/* Social Login Buttons (Large Icons & High Contrast) */}
                  <div>
                    <div className={`text-xs font-bold mb-2.5 ${isDark ? 'text-[#A0A8B8]' : 'text-[#64748B]'}`}>
                      {pickText(UI_DICT.loginHeading, lang)}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {socialButtons.map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => openSocialConfirm(btn.id)}
                          className={`min-h-[48px] px-3.5 py-2 rounded-xl border font-bold text-sm flex items-center gap-3 cursor-pointer transition-transform active:scale-[0.98] ${btn.bgClass} ${btn.textClass}`}
                        >
                          {btn.icon}
                          <span className="truncate">{btn.label}</span>
                        </button>
                      ))}

                      {/* Guest Experience Mode */}
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => submitAuth({ provider: 'guest' })}
                        className={`min-h-[48px] px-3.5 py-2 rounded-xl border font-bold text-sm flex items-center gap-3 cursor-pointer transition-transform active:scale-[0.98] ${
                          isDark
                            ? 'bg-[#0ABAB5]/20 hover:bg-[#0ABAB5]/30 border-[#0ABAB5] text-[#7FFFD4]'
                            : 'bg-[#E6FFFA] hover:bg-[#CCFBF1] border-[#0ABAB5] text-[#0F766E]'
                        }`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-[#0ABAB5] text-white flex items-center justify-center shrink-0">
                          <Sparkles className="w-4 h-4" />
                        </span>
                        <span className="truncate">{pickText(UI_DICT.loginGuestBtn, lang)}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Super Admin Dedicated Login Portal */
                <form onSubmit={handleAdminSubmit} className="flex flex-col gap-4 py-2">
                  <div
                    className={`p-4 rounded-xl border ${
                      isDark ? 'bg-[#1D2230] border-[#3A4358]' : 'bg-[#FFF7ED] border-[#FDBA74]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-[#FF6B00] mb-1">
                      <KeyRound className="w-5 h-5" />
                      <span>{pickText(UI_DICT.loginTabAdmin, lang)}</span>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-[#CBD5E1]' : 'text-[#475569]'}`}>
                      {pickText(UI_DICT.adminHint, lang)}
                    </p>
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>
                      {pickText(UI_DICT.adminIdLabel, lang)}
                    </label>
                    <input
                      type="text"
                      required
                      value={adminId}
                      onChange={(e) => setAdminId(e.target.value)}
                      placeholder="admin"
                      className={`w-full min-h-[48px] px-4 rounded-xl border text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                        isDark
                          ? 'bg-[#1D212C] border-[#3B4254] text-white'
                          : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1.5 ${isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>
                      {pickText(UI_DICT.adminPwLabel, lang)}
                    </label>
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full min-h-[48px] px-4 rounded-xl border text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                        isDark
                          ? 'bg-[#1D212C] border-[#3B4254] text-white'
                          : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="border-flow-btn min-h-[52px] px-5 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-orange-500/30 cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-5 h-5" />
                    <span>{pickText(UI_DICT.adminLoginSubmit, lang)}</span>
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Social Provider Confirmation Modal */}
      {pendingSocial && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
              isDark ? 'bg-[#1B1F2A] border-[#374151] text-white' : 'bg-white border-[#E2E8F0] text-[#1A1D20]'
            }`}
          >
            <h3 className="font-display font-extrabold text-lg mb-1">
              {pickText(UI_DICT.socialConfirmTitle, lang)} ({pendingSocial.toUpperCase()})
            </h3>
            <p className={`text-sm mb-4 ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
              {pickText(UI_DICT.socialConfirmDesc, lang)}
            </p>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-bold mb-1">{pickText(UI_DICT.displayNameLabel, lang)}</label>
                <input
                  type="text"
                  value={socialName}
                  onChange={(e) => setSocialName(e.target.value)}
                  className={`w-full min-h-[44px] px-3 rounded-xl border text-sm ${
                    isDark ? 'bg-[#12141A] border-[#3B4254] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{pickText(UI_DICT.emailLabel, lang)}</label>
                <input
                  type="email"
                  value={socialEmail}
                  onChange={(e) => setSocialEmail(e.target.value)}
                  className={`w-full min-h-[44px] px-3 rounded-xl border text-sm ${
                    isDark ? 'bg-[#12141A] border-[#3B4254] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                  }`}
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingSocial(null)}
                className={`min-h-[42px] px-4 rounded-xl border font-bold text-sm cursor-pointer ${
                  isDark ? 'border-[#3B4254] text-[#CBD5E1]' : 'border-[#CBD2D9] text-[#475569]'
                }`}
              >
                {pickText(UI_DICT.cancel, lang)}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  submitAuth({
                    provider: pendingSocial,
                    displayName: socialName,
                    email: socialEmail,
                  })
                }
                className="min-h-[42px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-bold text-sm cursor-pointer"
              >
                {pickText(UI_DICT.proceedLogin, lang)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
