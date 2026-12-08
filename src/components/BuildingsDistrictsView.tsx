import React, { useMemo, useState } from 'react';
import {
  Building2,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  PhoneCall,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import { DISTRICTS_234, PROVINCES } from '../data/districts234';
import { pickText, UI_DICT } from '../data/i18n';
import { Building, CommunityPost, Language, ThemeMode } from '../types';

interface BuildingsDistrictsViewProps {
  lang: Language;
  theme: ThemeMode;
  token: string;
  buildings: Building[];
  posts: CommunityPost[];
  onBuildingAdded: (b: Building) => void;
  onPostUpdated: (p: CommunityPost, isNew?: boolean) => void;
  onInquiry: (targetName: string, subject: string) => void;
  onCall: (calleeName: string, calleePhone: string) => void;
}

export const BuildingsDistrictsView: React.FC<BuildingsDistrictsViewProps> = ({
  lang,
  theme,
  token,
  buildings,
  posts,
  onBuildingAdded,
  onPostUpdated,
  onInquiry,
  onCall,
}) => {
  const isDark = theme === 'dark';
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll234Modal, setShowAll234Modal] = useState(false);

  // Add Building form
  const [showAddBuilding, setShowAddBuilding] = useState(false);
  const [bldName, setBldName] = useState('');
  const [bldAddr, setBldAddr] = useState('');
  const [bldUnits, setBldUnits] = useState('45');
  const [bldPhone, setBldPhone] = useState('02-555-8201');

  // Add Community Post form
  const [showAddPost, setShowAddPost] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postUnit, setPostUnit] = useState('302호');
  const [postCategory, setPostCategory] = useState<'notice' | 'inquiry' | 'facility' | 'community'>('inquiry');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const visibleDistricts = useMemo(() => {
    if (selectedProvince === 'all') return DISTRICTS_234;
    return DISTRICTS_234.filter((d) => d.provinceId === selectedProvince);
  }, [selectedProvince]);

  const filteredBuildings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buildings.filter((b) => {
      if (selectedProvince !== 'all' && b.provinceId !== selectedProvince) return false;
      if (selectedDistrict !== 'all' && b.districtId !== selectedDistrict) return false;
      if (!q) return true;
      const hay = `${pickText(b.name, lang)} ${pickText(b.address, lang)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [buildings, selectedProvince, selectedDistrict, searchQuery, lang]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (selectedProvince !== 'all' && p.provinceId !== selectedProvince) return false;
      if (selectedDistrict !== 'all' && p.districtId !== selectedDistrict) return false;
      if (!q) return true;
      const hay = `${pickText(p.title, lang)} ${pickText(p.content, lang)} ${pickText(p.buildingName, lang)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [posts, selectedProvince, selectedDistrict, searchQuery, lang]);

  async function handleCreateBuilding(e: React.FormEvent) {
    e.preventDefault();
    if (!bldName.trim()) return;
    const targetDistrict =
      selectedDistrict !== 'all'
        ? selectedDistrict
        : visibleDistricts[0]?.id || 'seoul-gangnam';
    const distObj = DISTRICTS_234.find((d) => d.id === targetDistrict) || DISTRICTS_234[0];

    const res = await fetch('/api/buildings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: bldName.trim(),
        provinceId: distObj.provinceId,
        districtId: distObj.id,
        address: bldAddr.trim() || `${distObj[lang]} ${bldName.trim()}`,
        totalUnits: Number(bldUnits) || 30,
        phone: bldPhone,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      onBuildingAdded(created);
      setBldName('');
      setBldAddr('');
      setShowAddBuilding(false);
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    const distObj =
      DISTRICTS_234.find((d) => d.id === selectedDistrict) || visibleDistricts[0] || DISTRICTS_234[22];
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        provinceId: distObj.provinceId,
        districtId: distObj.id,
        buildingName: buildings[0]?.name,
        unitNumber: postUnit,
        category: postCategory,
        title: postTitle.trim(),
        content: postContent.trim(),
        phone: '02-555-8201',
      }),
    });
    if (res.ok) {
      const created = await res.json();
      onPostUpdated(created, true);
      setPostTitle('');
      setPostContent('');
      setShowAddPost(false);
    }
  }

  async function handleLikePost(postId: string) {
    const res = await fetch(`/api/posts/${postId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const updated = await res.json();
      onPostUpdated(updated);
    }
  }

  async function handleAddComment(postId: string) {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    const res = await fetch(`/api/posts/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const updated = await res.json();
      onPostUpdated(updated);
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    }
  }

  const getProvinceName = (provId: string) => {
    const p = PROVINCES.find((item) => item.id === provId);
    return p ? p[lang] : provId;
  };

  const getDistrictName = (distId: string) => {
    const d = DISTRICTS_234.find((item) => item.id === distId);
    return d ? d[lang] : distId;
  };

  const inputClass = `w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
    isDark
      ? 'bg-[#1D212C] border-[#3A4254] text-white placeholder-[#7C8599]'
      : 'bg-white border-[#CBD2D9] text-[#1A1D20] placeholder-[#94A3B8]'
  }`;

  const categoryLabels: Record<string, Record<Language, string>> = {
    notice: { ko: '공지사항', en: 'Notice', zh: '公告', ja: 'お知らせ' },
    inquiry: { ko: '입주·임대 문의', en: 'Lease Inquiry', zh: '租住咨询', ja: '入居相談' },
    facility: { ko: '시설 점검', en: 'Facility', zh: '设施报修', ja: '施設点検' },
    community: { ko: '입주민 소통', en: 'Community', zh: '住户交流', ja: 'コミュニティ' },
  };

  return (
    <div className="w-full space-y-5">
      {/* 17 Provinces + 234 Districts Cascading Filter Bar */}
      <section className="premium-glass-card rounded-2xl p-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#FF6B00]" />
            <h2 className="font-display font-extrabold text-base sm:text-xl">
              {pickText(UI_DICT.navBuildings, lang)}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAll234Modal((v) => !v)}
              className={`min-h-[40px] px-3.5 rounded-xl border font-bold text-xs sm:text-sm cursor-pointer transition-colors ${
                isDark
                  ? 'bg-[#222736] border-[#3B445C] text-[#67E8F9] hover:border-[#0ABAB5]'
                  : 'bg-[#F0FDFA] border-[#0ABAB5] text-[#0F766E] hover:bg-[#CCFBF1]'
              }`}
            >
              {pickText(UI_DICT.districtCountLabel, lang)}: {visibleDistricts.length} / {DISTRICTS_234.length}
            </button>
            <button
              type="button"
              onClick={() => setShowAddBuilding((v) => !v)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{pickText(UI_DICT.addBuilding, lang)}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddPost((v) => !v)}
              className={`min-h-[40px] px-3.5 rounded-xl border font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer ${
                isDark
                  ? 'bg-[#252B3B] border-[#3E475F] text-white hover:border-[#FF6B00]'
                  : 'bg-white border-[#CBD2D9] text-[#1A1D20] hover:border-[#FF6B00]'
              }`}
            >
              <MessageSquarePlus className="w-4 h-4 text-[#FF6B00]" />
              <span>{pickText(UI_DICT.addPost, lang)}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Province Dropdown */}
          <div>
            <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
              {pickText(UI_DICT.selectProvince, lang)}
            </label>
            <select
              value={selectedProvince}
              onChange={(e) => {
                setSelectedProvince(e.target.value);
                setSelectedDistrict('all');
              }}
              className={inputClass}
            >
              <option value="all">{pickText(UI_DICT.allProvinces, lang)}</option>
              {PROVINCES.map((prov) => (
                <option key={prov.id} value={prov.id}>
                  {prov[lang]}
                </option>
              ))}
            </select>
          </div>

          {/* 234 Administrative Districts Dropdown */}
          <div>
            <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
              {pickText(UI_DICT.selectDistrict, lang)}
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className={inputClass}
            >
              <option value="all">
                {pickText(UI_DICT.allDistricts, lang)} ({visibleDistricts.length})
              </option>
              {visibleDistricts.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {selectedProvince === 'all'
                    ? `${getProvinceName(dist.provinceId)} · ${dist[lang]}`
                    : dist[lang]}
                </option>
              ))}
            </select>
          </div>

          {/* Live Keyword Search */}
          <div className="sm:col-span-2">
            <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
              {pickText(UI_DICT.searchPlaceholder, lang)}
            </label>
            <div className="relative">
              <Search
                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                }`}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={pickText(UI_DICT.searchPlaceholder, lang)}
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>
        </div>

        {/* Expandable 234 Districts Interactive Directory */}
        {showAll234Modal && (
          <div
            className={`mt-4 p-3 rounded-xl border max-h-64 overflow-y-auto ${
              isDark ? 'bg-[#151821] border-[#2E3444]' : 'bg-[#F8FAFC] border-[#CBD2D9]'
            }`}
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">
              {visibleDistricts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setSelectedProvince(d.provinceId);
                    setSelectedDistrict(d.id);
                  }}
                  className={`px-2.5 py-2 rounded-lg border text-left text-xs font-semibold truncate cursor-pointer transition-colors ${
                    selectedDistrict === d.id
                      ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                      : isDark
                        ? 'bg-[#1E222E] border-[#323846] text-[#E2E8F0] hover:border-[#FF6B00]'
                        : 'bg-white border-[#E2E6EC] text-[#1A1D20] hover:border-[#FF6B00]'
                  }`}
                >
                  {d[lang]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Inline Add Building Form */}
        {showAddBuilding && (
          <form
            onSubmit={handleCreateBuilding}
            className={`mt-4 p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 ${
              isDark ? 'bg-[#1A1E29] border-[#343C50]' : 'bg-[#FFF7ED] border-[#FDBA74]'
            }`}
          >
            <input
              type="text"
              required
              value={bldName}
              onChange={(e) => setBldName(e.target.value)}
              placeholder={lang === 'en' ? 'Building Name' : lang === 'zh' ? '楼栋名称' : lang === 'ja' ? '建物名' : '건물명'}
              className={inputClass}
            />
            <input
              type="text"
              value={bldAddr}
              onChange={(e) => setBldAddr(e.target.value)}
              placeholder={lang === 'en' ? 'Street Address' : lang === 'zh' ? '详细地址' : lang === 'ja' ? '住所' : '상세 주소'}
              className={inputClass}
            />
            <input
              type="number"
              value={bldUnits}
              onChange={(e) => setBldUnits(e.target.value)}
              placeholder="30"
              className={inputClass}
            />
            <input
              type="text"
              value={bldPhone}
              onChange={(e) => setBldPhone(e.target.value)}
              placeholder="02-555-8201"
              className={inputClass}
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white font-bold text-sm cursor-pointer"
            >
              {pickText(UI_DICT.addBuilding, lang)}
            </button>
          </form>
        )}

        {/* Inline Add Community Post Form */}
        {showAddPost && (
          <form
            onSubmit={handleCreatePost}
            className={`mt-4 p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 ${
              isDark ? 'bg-[#1A1E29] border-[#343C50]' : 'bg-[#F0FDFA] border-[#99F6E4]'
            }`}
          >
            <select
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value as 'notice' | 'inquiry' | 'facility' | 'community')}
              className={inputClass}
            >
              <option value="inquiry">{categoryLabels.inquiry[lang]}</option>
              <option value="notice">{categoryLabels.notice[lang]}</option>
              <option value="facility">{categoryLabels.facility[lang]}</option>
              <option value="community">{categoryLabels.community[lang]}</option>
            </select>
            <input
              type="text"
              value={postUnit}
              onChange={(e) => setPostUnit(e.target.value)}
              placeholder="302"
              className={inputClass}
            />
            <input
              type="text"
              required
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder={lang === 'en' ? 'Post Title' : lang === 'zh' ? '帖子标题' : lang === 'ja' ? 'タイトル' : '게시글 제목'}
              className={`sm:col-span-2 ${inputClass}`}
            />
            <textarea
              required
              rows={2}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder={lang === 'en' ? 'Write post details...' : lang === 'zh' ? '输入详情内容...' : lang === 'ja' ? '内容を入力...' : '내용을 입력하세요...'}
              className={`sm:col-span-3 ${inputClass} py-2.5`}
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#0ABAB5] hover:bg-[#089E9A] text-white font-bold text-sm cursor-pointer"
            >
              {pickText(UI_DICT.addPost, lang)}
            </button>
          </form>
        )}
      </section>

      {/* Main Split: Buildings Portfolio + Community Feed with Inquiry & Call */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Buildings Grid */}
        <section className="lg:col-span-5 space-y-3">
          {filteredBuildings.map((bld) => {
            const pct = Math.round((bld.occupiedUnits / Math.max(1, bld.totalUnits)) * 100);
            return (
              <div key={bld.id} className="premium-glass-card rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className={`text-xs font-bold ${isDark ? 'text-[#67E8F9]' : 'text-[#0F766E]'}`}>
                      {getProvinceName(bld.provinceId)} · {getDistrictName(bld.districtId)}
                    </div>
                    <h3 className="font-display font-extrabold text-base sm:text-lg mt-0.5 flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#FF6B00] shrink-0" />
                      <span>{pickText(bld.name, lang)}</span>
                    </h3>
                    <p className={`text-xs sm:text-sm mt-1 ${isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}`}>
                      {pickText(bld.address, lang)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold opacity-75">{pickText(UI_DICT.occupancyLabel, lang)}</div>
                    <div className="text-lg font-black tabular-nums text-[#FF6B00]">{pct}%</div>
                    <div className="text-xs tabular-nums">
                      {bld.occupiedUnits} / {bld.totalUnits} {pickText(UI_DICT.unitCountSuffix, lang)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <span className={`text-xs font-semibold ${isDark ? 'text-[#CBD5E1]' : 'text-[#475569]'}`}>
                    {pickText(bld.managerName, lang)} · {bld.phone}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInquiry(pickText(bld.name, lang), pickText(bld.address, lang))}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        isDark
                          ? 'bg-[#222736] border-[#384158] text-[#67E8F9] hover:border-[#0ABAB5]'
                          : 'bg-[#F0FDFA] border-[#0ABAB5] text-[#0F766E]'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{pickText(UI_DICT.btnInquiry, lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCall(pickText(bld.managerName, lang), bld.phone)}
                      className="min-h-[38px] px-3 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{pickText(UI_DICT.btnCall, lang)}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Right: Community & Resident Inquiry Posts */}
        <section className="lg:col-span-7 space-y-3">
          {filteredPosts.map((post) => (
            <article key={post.id} className="premium-glass-card rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold">
                  <span className="text-[#FF6B00]">{categoryLabels[post.category]?.[lang] || post.category}</span>
                  <span>·</span>
                  <span>
                    {getProvinceName(post.provinceId)} {getDistrictName(post.districtId)}
                  </span>
                  <span>·</span>
                  <span>{pickText(post.buildingName, lang)}</span>
                </div>
                <span className={isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'}>
                  {pickText(post.authorName, lang)} · {post.createdAt.slice(0, 10)}
                </span>
              </div>

              <h3 className="font-display font-extrabold text-base sm:text-lg">{pickText(post.title, lang)}</h3>
              <p className={`text-sm leading-relaxed ${isDark ? 'text-[#D1D5DB]' : 'text-[#334155]'}`}>
                {pickText(post.content, lang)}
              </p>

              {/* Post Action Row: Like, Inquiry -> ChatBot, Call -> WebRTC Voice UI */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleLikePost(post.id)}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isDark ? 'bg-[#202532] border-[#333B4E] text-white' : 'bg-[#F8FAFC] border-[#CBD2D9] text-[#1A1D20]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span className="tabular-nums">{post.likes}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInquiry(pickText(post.authorName, lang), pickText(post.title, lang))}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#0ABAB5] hover:bg-[#089E9A] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{pickText(UI_DICT.btnInquiry, lang)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCall(pickText(post.authorName, lang), post.phone)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>{pickText(UI_DICT.btnCall, lang)}</span>
                  </button>
                </div>
              </div>

              {/* Comments */}
              {post.comments.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  {post.comments.map((c) => (
                    <div
                      key={c.id}
                      className={`px-3 py-2 rounded-xl text-xs ${
                        isDark ? 'bg-[#171A23] text-[#E2E8F0]' : 'bg-[#F1F5F9] text-[#1E293B]'
                      }`}
                    >
                      <span className="font-bold mr-2">{c.author}:</span>
                      <span>{c.text}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentInputs[post.id] || ''}
                  onChange={(e) => setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))}
                  placeholder={lang === 'en' ? 'Write a comment...' : lang === 'zh' ? '输入评论...' : lang === 'ja' ? 'コメントを入力...' : '댓글 입력...'}
                  className={`flex-1 min-h-[38px] px-3 rounded-xl border text-xs ${
                    isDark ? 'bg-[#171A23] border-[#343C50] text-white' : 'bg-white border-[#CBD2D9] text-[#1A1D20]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => handleAddComment(post.id)}
                  className="w-9 h-9 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
};
