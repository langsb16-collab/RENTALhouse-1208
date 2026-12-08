import React, { useMemo, useState } from 'react';
import { Bot, ChevronDown, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FAQ_30 } from '../data/faq30';
import { pickText, UI_DICT } from '../data/i18n';
import { Language, ThemeMode } from '../types';

interface FaqAccordionProps {
  lang: Language;
  theme: ThemeMode;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({ lang, theme }) => {
  const isDark = theme === 'dark';
  const [isOpen, setIsOpen] = useState(false);
  const [openId, setOpenId] = useState<number | null>(1);
  const [query, setQuery] = useState('');
  const [robotImgFailed, setRobotImgFailed] = useState(false);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_30;
    return FAQ_30.filter((item) => {
      const text = `${pickText(item.category, lang)} ${pickText(item.q, lang)} ${pickText(item.a, lang)}`.toLowerCase();
      return text.includes(q);
    });
  }, [query, lang]);

  return (
    <>
      {/* Right-Bottom Orange Visual Robot Icon Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={pickText(UI_DICT.faqTitle, lang)}
        className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-40 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#FF6B00] hover:bg-[#E55F00] p-1 shadow-xl shadow-orange-500/35 border-2 border-white/80 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
      >
        {!robotImgFailed ? (
          <img
            src="/src/assets/images/robot_faq_icon_1796706697213.jpg"
            alt={pickText(UI_DICT.faqTitle, lang)}
            referrerPolicy="no-referrer"
            onError={() => setRobotImgFailed(true)}
            className="w-full h-full object-cover rounded-xl"
          />
        ) : (
          <Bot className="w-8 h-8 text-white" />
        )}
      </button>

      {/* Slide-Up 30-Item FAQ Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className={`fixed bottom-20 right-2 left-2 sm:left-auto sm:bottom-24 sm:right-6 sm:w-[460px] h-[64vh] sm:h-[62vh] min-h-[420px] max-h-[680px] z-50 rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
              isDark
                ? 'bg-[#181B24] border-[#343B4D] text-[#F4F6FA]'
                : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
            }`}
          >
            {/* Header */}
            <div className="shrink-0 px-4 py-3.5 bg-[#FF6B00] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 overflow-hidden">
                  {!robotImgFailed ? (
                    <img
                      src="/src/assets/images/robot_faq_icon_1796706697213.jpg"
                      alt="FAQ"
                      referrerPolicy="no-referrer"
                      onError={() => setRobotImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Bot className="w-5 h-5 text-white" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="font-display font-extrabold text-sm sm:text-base truncate">
                    {pickText(UI_DICT.faqTitle, lang)}
                  </h2>
                  <p className="text-xs text-white/90 truncate">{pickText(UI_DICT.faqSubtitle, lang)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={pickText(UI_DICT.cancel, lang)}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search */}
            <div
              className={`shrink-0 p-3 border-b ${
                isDark ? 'bg-[#1E222D] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#E2E6EC]'
              }`}
            >
              <div className="relative">
                <Search
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                  }`}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={pickText(UI_DICT.faqSearchPlaceholder, lang)}
                  className={`w-full min-h-[40px] pl-9 pr-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                    isDark
                      ? 'bg-[#14171F] border-[#3A4254] text-white placeholder-[#7C8599]'
                      : 'bg-white border-[#CBD2D9] text-[#1A1D20] placeholder-[#94A3B8]'
                  }`}
                />
              </div>
            </div>

            {/* Accordion List (30 items) */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredFaqs.map((item) => {
                const expanded = openId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border overflow-hidden transition-colors ${
                      expanded
                        ? isDark
                          ? 'bg-[#222736] border-[#FF6B00]'
                          : 'bg-[#FFF7ED] border-[#FF6B00]'
                        : isDark
                          ? 'bg-[#1D212C] border-[#303748] hover:border-[#4A5568]'
                          : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenId(expanded ? null : item.id)}
                      aria-expanded={expanded}
                      className="w-full px-3.5 py-3 text-left flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#FF6B00] mb-0.5">
                          Q{String(item.id).padStart(2, '0')} · {pickText(item.category, lang)}
                        </div>
                        <div className="font-bold text-sm leading-snug">{pickText(item.q, lang)}</div>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 mt-1 transition-transform duration-200 ${
                          expanded ? 'rotate-180 text-[#FF6B00]' : isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <div
                            className={`px-3.5 pb-3.5 pt-2 border-t text-sm leading-relaxed ${
                              isDark
                                ? 'border-[#333A4D] text-[#D1D5DB]'
                                : 'border-[#FED7AA] text-[#334155]'
                            }`}
                          >
                            {pickText(item.a, lang)}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
