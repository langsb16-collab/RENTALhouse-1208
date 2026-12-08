import React from 'react';
import { Globe, LogOut, Moon, Sun, Building2 } from 'lucide-react';
import { Language, ThemeMode, User } from '../types';
import { pickText, ROLE_LABELS, UI_DICT } from '../data/i18n';

interface TopUtilityBarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  user: User | null;
  onLogout?: () => void;
}

export const TopUtilityBar: React.FC<TopUtilityBarProps> = ({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  user,
  onLogout,
}) => {
  const isDark = theme === 'dark';

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b theme-surface px-2 sm:px-6 py-3 ${
        isDark
          ? 'bg-[#171A23]/95 border-[#2E3444] text-[#F4F6FA]'
          : 'bg-white/95 border-[#E2E6EC] text-[#1A1D20]'
      } backdrop-blur-md`}
    >
      <div className="w-full max-w-none flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Title */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="font-display font-extrabold text-base sm:text-lg tracking-tight whitespace-nowrap">
            {pickText(UI_DICT.brandName, lang)}
          </span>
        </div>

        {/* Right Controls: Theme Toggle, Language Dropdown, Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Day / Night Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? pickText(UI_DICT.dayMode, lang) : pickText(UI_DICT.nightMode, lang)}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border font-semibold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer theme-surface ${
              isDark
                ? 'bg-[#222634] border-[#3B4254] text-[#F8FAFC] hover:border-[#FF6B00]'
                : 'bg-[#F1F3F6] border-[#CBD2D9] text-[#1A1D20] hover:border-[#FF6B00]'
            }`}
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-[#FFB020]" />
                <span>{pickText(UI_DICT.dayMode, lang)}</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#3B82F6]" />
                <span>{pickText(UI_DICT.nightMode, lang)}</span>
              </>
            )}
          </button>

          {/* Language Selector Dropdown */}
          <div className="relative flex items-center shrink-0">
            <Globe
              className={`w-4 h-4 absolute left-2.5 pointer-events-none ${
                isDark ? 'text-[#FF8A33]' : 'text-[#FF6B00]'
              }`}
            />
            <select
              aria-label={pickText(UI_DICT.languageLabel, lang)}
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as Language)}
              className={`min-h-[40px] pl-8 pr-3 py-1.5 rounded-xl border font-semibold text-xs sm:text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FF6B00] theme-surface ${
                isDark
                  ? 'bg-[#222634] border-[#3B4254] text-[#F8FAFC]'
                  : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
              }`}
            >
              <option value="ko" className={isDark ? 'bg-[#1B1E28] text-white' : 'bg-white text-[#1A1D20]'}>
                한국어
              </option>
              <option value="en" className={isDark ? 'bg-[#1B1E28] text-white' : 'bg-white text-[#1A1D20]'}>
                English
              </option>
              <option value="zh" className={isDark ? 'bg-[#1B1E28] text-white' : 'bg-white text-[#1A1D20]'}>
                中文
              </option>
              <option value="ja" className={isDark ? 'bg-[#1B1E28] text-white' : 'bg-white text-[#1A1D20]'}>
                日本語
              </option>
            </select>
          </div>

          {/* Authenticated User Info + Logout Button */}
          {user && onLogout && (
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:flex flex-col items-end leading-tight mr-1">
                <span className="text-xs font-bold whitespace-nowrap">
                  {user.role === 'superAdmin'
                    ? pickText(ROLE_LABELS.superAdmin, lang)
                    : user.displayName}
                </span>
                <span className={`text-[11px] whitespace-nowrap ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
                  {pickText(ROLE_LABELS[user.role] || ROLE_LABELS.guest, lang)}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-orange-500/25 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>{pickText(UI_DICT.logout, lang)}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
