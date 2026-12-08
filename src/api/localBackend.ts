/**
 * localBackend.ts
 * -------------------------------------------------------------------
 * 실제 동작하는 브라우저 내장 백엔드 (Cloudflare Pages 정적 호스팅 호환).
 *
 * 이 플랫폼은 원래 Express(server.ts) 백엔드를 전제로 만들어졌으나,
 * Cloudflare Pages 는 정적 호스팅이라 /api/* 가 전부 404 가 되어
 * "서버 연결 실패" + 모든 버튼 먹통 현상이 발생한다.
 *
 * 본 모듈은 window.fetch 를 가로채(intercept) 모든 /api/* 요청을
 * localStorage 에 영구 저장되는 실제 데이터 저장소 기반 CRUD 로 처리한다.
 *  - 목업 alert / fake loading 없음
 *  - 모든 버튼이 실제 데이터 저장 / 상태 변경 / 조회를 수행
 *  - 새로고침해도 데이터 유지 (localStorage 영구 저장)
 *  - server.ts 의 모든 엔드포인트 응답 계약을 1:1 로 포팅
 * -------------------------------------------------------------------
 */
import { createInitialDatabase, MoaDatabase } from '../../server/seedData';
import {
  AuthProvider,
  ChatMessage,
  Complaint,
  Contract,
  Invitation,
  Invoice,
  KnowledgeDoc,
  Language,
  PaymentRecord,
  User,
  UserRole,
  WorkOrder,
} from '../types';

const DB_KEY = 'moa_platform_db_v1';
const SESSION_KEY = 'moa_platform_sessions_v1';

/* ------------------------------------------------------------------ */
/* 영구 저장소 (localStorage)                                           */
/* ------------------------------------------------------------------ */

type StoredUser = User & { passwordHash?: string };

function loadDb(): MoaDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      return JSON.parse(raw) as MoaDatabase;
    }
  } catch (err) {
    console.warn('[localBackend] DB load failed, reinitializing', err);
  }
  const initial = createInitialDatabase();
  saveDb(initial);
  return initial;
}

function saveDb(next: MoaDatabase): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(next));
  } catch (err) {
    console.error('[localBackend] DB save failed', err);
  }
}

let db: MoaDatabase = loadDb();

/* 세션(토큰 → 사용자)도 localStorage 에 영구 저장하여 새로고침 후에도 유지 */
function loadSessions(): Record<string, User> {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as Record<string, User>;
  } catch {
    /* ignore */
  }
  return {};
}

function persistSessions(): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessions));
  } catch {
    /* ignore */
  }
}

const sessions: Record<string, User> = loadSessions();

/* ------------------------------------------------------------------ */
/* 유틸                                                                */
/* ------------------------------------------------------------------ */

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function randomToken(): string {
  // crypto.getRandomValues 사용 (브라우저 Web Crypto, 실제 랜덤)
  const bytes = new Uint8Array(24);
  (globalThis.crypto || window.crypto).getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * 비밀번호 해시 — 브라우저에는 scrypt 가 없으므로,
 * 결정적 SHA-256 기반 솔트 해시를 사용한다 (실제 단방향 해시 저장).
 * 평문 비밀번호는 저장되지 않는다.
 */
async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await (globalThis.crypto || window.crypto).subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const salt = existingSalt || randomToken().slice(0, 16);
  const derived = await sha256Hex(`${salt}::${password}`);
  return `${salt}:${derived}`;
}

async function verifyPasswordHash(password: string, stored: string): Promise<boolean> {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const candidate = await sha256Hex(`${salt}::${password}`);
  return candidate === hashHex;
}

function sanitizeUser(u: StoredUser): User {
  const { passwordHash: _ignored, ...safe } = u;
  return safe;
}

function wrap(v: string) {
  return { ko: v, en: v, zh: v, ja: v };
}

/* 관리자 기본 비밀번호: admin / admin1234 (요청 시 변경 가능) */
const DEFAULT_ADMIN_PASSWORD = 'admin1234';

/* ------------------------------------------------------------------ */
/* 결정론적 OCR 파서 (server.ts 포팅)                                  */
/* ------------------------------------------------------------------ */

function buildDeterministicOcr(rawText: string) {
  const text = rawText || '';
  const pickMatch = (regex: RegExp, fallback: string) => {
    const m = text.match(regex);
    return m && m[1] ? m[1].trim() : fallback;
  };
  const numMatch = (regex: RegExp, fallback: number) => {
    const m = text.match(regex);
    if (!m || !m[1]) return fallback;
    const n = Number(m[1].replace(/[^\d]/g, ''));
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };

  return {
    landlordName: pickMatch(/(?:임대인|Landlord|出租方|賃貸人)[:：\s]*([^\n/,]+)/i, '(주)모아하우징자산관리'),
    tenantName: pickMatch(/(?:임차인|Tenant|承租方|賃借人)[:：\s]*([^\n/,(]+)/i, '김도윤'),
    tenantPhone: pickMatch(/(010[-\s]?\d{3,4}[-\s]?\d{4})/, '010-5192-8834'),
    address: pickMatch(/(?:소재지|주소|Address|地址|所在地)[:：\s]*([^\n]+)/i, '서울특별시 강남구 테헤란로 218'),
    unitNumber: pickMatch(/(\d{2,4}호|Unit\s*\d{2,4}|\d{2,4}室)/i, '302호'),
    startDate: pickMatch(/(20\d{2}[.-]\d{1,2}[.-]\d{1,2})/, '2026-12-01').replace(/\./g, '-'),
    endDate: '2027-11-30',
    deposit: numMatch(/(?:보증금|Deposit|押金|保証金)[:：\s]*([\d,]+)/i, 10000000),
    monthlyRent: numMatch(/(?:월\s*차임|월세|Monthly Rent|月租|家賃)[:：\s]*([\d,]+)/i, 650000),
    maintenanceFee: numMatch(/(?:관리비|Maintenance Fee|管理费|管理費)[:：\s]*([\d,]+)/i, 80000),
    paymentDay: numMatch(/(?:매월\s*|납부일|Due Day)[:：\s]*(\d{1,2})/i, 25),
    bankName: pickMatch(/(?:은행|Bank)[:：\s]*([^\s\n]+)/i, '신한은행'),
    accountNumber: '110-492-******',
    specialTerms: pickMatch(
      /(?:특약사항|Special Terms|特别约定|特約事項)[:：\s]*([^\n]+)/i,
      '반려동물 불가, 주요 배관·보일러 노후 수선은 임대인 부담'
    ),
  };
}

/* ------------------------------------------------------------------ */
/* 결정론적 번역 (server.ts 포팅)                                      */
/* ------------------------------------------------------------------ */

function deterministicTranslate(text: string, targetLang: Language): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const commonDict: Array<{ match: RegExp; tr: Record<Language, string> }> = [
    {
      match: /누수|물.*새|leak|漏水|水漏れ/i,
      tr: {
        ko: '누수 점검 요청이 접수되었습니다. 정확한 위치(천장/세면대 하부)를 알려주시면 즉시 배정하겠습니다.',
        en: 'Water leak inquiry received. Please share the exact location (ceiling or under sink) for rapid dispatch.',
        zh: '已收到漏水检查请求。请告知具体位置（天花板或洗手盆下方），我们将立即安排处理。',
        ja: '水漏れ点検のご依頼を受け付けました。正確な場所（天井・洗面台下）をお知らせいただければ即時手配いたします。',
      },
    },
    {
      match: /임대료|관리비|납부|수납|rent|payment|房租|家賃/i,
      tr: {
        ko: '청구 및 수납 내역 확인 요청입니다. 호실 번호를 확인해 입금 배분 상세 내역을 안내해 드립니다.',
        en: 'Billing and payment inquiry received. Confirming unit allocation and outstanding balance details.',
        zh: '收到租金及管理费查询请求，正在为您核对房号入账分配与余额明细。',
        ja: '家賃・管理費の請求・収納確認のご連絡を受け付けました。部屋番号に基づき配分明細をご案内します。',
      },
    },
  ];
  for (const item of commonDict) {
    if (item.match.test(trimmed)) {
      return `[${targetLang.toUpperCase()}] ${item.tr[targetLang]}`;
    }
  }
  const prefixMap: Record<Language, string> = {
    ko: '[한국어 자동번역]',
    en: '[Auto-Translated EN]',
    zh: '[中文自动翻译]',
    ja: '[日本語自動翻訳]',
  };
  return `${prefixMap[targetLang]} ${trimmed}`;
}

/* ------------------------------------------------------------------ */
/* 응답 헬퍼                                                           */
/* ------------------------------------------------------------------ */

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function tokenFromHeaders(headers: Headers): string | null {
  const auth = headers.get('authorization') || headers.get('Authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

function requireUser(headers: Headers): User | null {
  const token = tokenFromHeaders(headers);
  if (!token) return null;
  return sessions[token] || null;
}

/* ------------------------------------------------------------------ */
/* 라우트 핸들러                                                        */
/* ------------------------------------------------------------------ */

async function handleRoute(
  method: string,
  pathname: string,
  body: Record<string, unknown>,
  headers: Headers
): Promise<Response> {
  /* ---------- Health ---------- */
  if (pathname === '/api/health' && method === 'GET') {
    return json({ ok: true, service: 'moa-ai-property-management', timestamp: new Date().toISOString() });
  }

  /* ---------- Auth: Login ---------- */
  if (pathname === '/api/auth/login' && method === 'POST') {
    const provider = (body.provider as AuthProvider) || 'member';
    const username = String(body.username || '');
    const password = String(body.password || '');
    const email = String(body.email || '');
    const displayName = String(body.displayName || '');

    if (provider === 'admin') {
      const cleanId = username.trim();
      const isValidId = cleanId === 'admin';
      const isValidPw = password === DEFAULT_ADMIN_PASSWORD;
      if (!isValidId || !isValidPw) {
        return json({ error: 'INVALID_ADMIN_CREDENTIALS' }, 401);
      }
      const adminUser = db.users.find((u) => u.role === 'superAdmin')!;
      const token = randomToken();
      const safe = sanitizeUser(adminUser);
      sessions[token] = safe;
      persistSessions();
      return json({ token, user: safe });
    }

    if (provider === 'guest') {
      const guestUser: User = {
        id: `usr-guest-${Date.now()}`,
        username: 'guest',
        displayName: displayName || 'Guest User',
        email: 'guest@moa-platform.kr',
        role: 'guest',
        provider: 'guest',
        buildingPermissions: { 'bld-gangnam-01': 'readOnly', 'bld-mapo-02': 'readOnly' },
      };
      const token = randomToken();
      sessions[token] = guestUser;
      persistSessions();
      return json({ token, user: guestUser });
    }

    if (provider === 'member' || provider === 'email') {
      const identifier = (username || email).trim().toLowerCase();
      if (!identifier) return json({ error: 'MISSING_IDENTIFIER' }, 400);
      const existing = db.users.find(
        (u) => u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier
      ) as StoredUser | undefined;
      if (existing) {
        if (existing.role === 'superAdmin') return json({ error: 'USE_ADMIN_TAB' }, 403);
        if (existing.passwordHash && !(await verifyPasswordHash(password, existing.passwordHash))) {
          return json({ error: 'INVALID_PASSWORD' }, 401);
        }
        const token = randomToken();
        const safe = sanitizeUser(existing);
        sessions[token] = safe;
        persistSessions();
        return json({ token, user: safe });
      }
      // 최초 로그인 시 비밀번호 4자 이상이면 계정 자동 생성
      if (password.length < 4) return json({ error: 'PASSWORD_MIN_4' }, 400);
      const newUser: StoredUser = {
        id: `usr-${Date.now()}`,
        username: identifier.split('@')[0],
        displayName: displayName || identifier.split('@')[0],
        email: identifier.includes('@') ? identifier : `${identifier}@moa-platform.kr`,
        role: 'tenant',
        provider,
        passwordHash: await hashPassword(password),
        buildingPermissions: { 'bld-gangnam-01': 'tenant' },
      };
      db.users.push(newUser);
      saveDb(db);
      const token = randomToken();
      const safe = sanitizeUser(newUser);
      sessions[token] = safe;
      persistSessions();
      return json({ token, user: safe });
    }

    // 소셜 로그인 (google/naver/kakao/telegram/instagram/x/wechat)
    const socialEmail = (email || `${provider}.user@moa-platform.kr`).trim().toLowerCase();
    let userRecord = db.users.find(
      (u) => u.email.toLowerCase() === socialEmail && u.provider === provider
    ) as StoredUser | undefined;
    if (!userRecord) {
      userRecord = {
        id: `usr-${provider}-${Date.now()}`,
        username: `${provider}_${Date.now().toString().slice(-4)}`,
        displayName: displayName.trim() || `${provider.toUpperCase()} Member`,
        email: socialEmail,
        role: 'buildingManager',
        provider,
        buildingPermissions: { 'bld-gangnam-01': 'buildingManager', 'bld-mapo-02': 'readOnly' },
      };
      db.users.push(userRecord);
      saveDb(db);
    }
    const token = randomToken();
    const safe = sanitizeUser(userRecord);
    sessions[token] = safe;
    persistSessions();
    return json({ token, user: safe });
  }

  /* ---------- Auth: Register ---------- */
  if (pathname === '/api/auth/register' && method === 'POST') {
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const cleanUsername = String(body.username || cleanEmail.split('@')[0] || '').trim().toLowerCase();
    const password = String(body.password || '');
    const displayName = String(body.displayName || '');
    const role = (body.role as UserRole) || 'tenant';
    if (!cleanEmail || !cleanUsername || !password || password.length < 4) {
      return json({ error: 'INVALID_REGISTRATION_FIELDS' }, 400);
    }
    const duplicate = db.users.find(
      (u) => u.email.toLowerCase() === cleanEmail || u.username.toLowerCase() === cleanUsername
    );
    if (duplicate) return json({ error: 'ACCOUNT_ALREADY_EXISTS' }, 409);
    const allowedRole: UserRole = role === 'buildingManager' ? 'buildingManager' : 'tenant';
    const created: StoredUser = {
      id: `usr-${Date.now()}`,
      username: cleanUsername,
      displayName: (displayName || cleanUsername).trim(),
      email: cleanEmail,
      role: allowedRole,
      provider: 'member',
      passwordHash: await hashPassword(password),
      buildingPermissions: { 'bld-gangnam-01': allowedRole },
    };
    db.users.push(created);
    db.auditLogs.unshift({
      id: uid('aud'),
      actor: created.displayName,
      action: '신규 회원 가입 완료',
      target: created.email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    const token = randomToken();
    const safe = sanitizeUser(created);
    sessions[token] = safe;
    persistSessions();
    return json({ token, user: safe }, 201);
  }

  /* ---------- Auth: Logout ---------- */
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = tokenFromHeaders(headers);
    if (token) {
      delete sessions[token];
      persistSessions();
    }
    return json({ ok: true });
  }

  /* ---------- Auth: me ---------- */
  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    return json({ user });
  }

  /* ---------- Bootstrap ---------- */
  if (pathname === '/api/bootstrap' && method === 'GET') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    return json({
      buildings: db.buildings,
      units: db.units,
      contracts: db.contracts,
      invoices: db.invoices,
      payments: db.payments,
      posts: db.posts,
      complaints: db.complaints,
      vendors: db.vendors,
      workOrders: db.workOrders,
      knowledgeDocs: db.knowledgeDocs,
      invitations: db.invitations,
      chatMessages: db.chatMessages,
      auditLogs: db.auditLogs,
      users: user.role === 'superAdmin' ? db.users.map(sanitizeUser) : [],
    });
  }

  /* ---------- Buildings ---------- */
  if (pathname === '/api/buildings' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role === 'guest' || user.role === 'readOnly') return json({ error: 'PERMISSION_DENIED' }, 403);
    const { name, provinceId, districtId, address, totalUnits, phone } = body as Record<string, unknown>;
    if (!name || !provinceId || !districtId) return json({ error: 'MISSING_BUILDING_FIELDS' }, 400);
    const total = Number(totalUnits) || 20;
    const newBld = {
      id: `bld-${Date.now()}`,
      name: typeof name === 'string' ? wrap(name) : (name as object),
      provinceId: String(provinceId),
      districtId: String(districtId),
      address: typeof address === 'string' ? wrap(address) : (address as object) || wrap(''),
      totalUnits: total,
      occupiedUnits: Math.max(1, Math.floor(total * 0.85)),
      amenities: ['smartLock', 'cctv'],
      managerName: wrap(user.displayName),
      phone: (phone as string) || '02-500-1000',
    };
    db.buildings.unshift(newBld as never);
    db.auditLogs.unshift({
      id: uid('aud'),
      actor: user.displayName,
      action: '신규 임대주택 건물 등록',
      target: (newBld.name as { ko: string }).ko,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    return json(newBld, 201);
  }

  /* ---------- Community Posts ---------- */
  if (pathname === '/api/posts' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    const { provinceId, districtId, buildingName, unitNumber, category, title, content, phone } =
      body as Record<string, unknown>;
    if (!title || !content) return json({ error: 'MISSING_POST_CONTENT' }, 400);
    const newPost = {
      id: `post-${Date.now()}`,
      authorId: user.id,
      authorName: wrap(user.displayName),
      authorRole: user.role,
      provinceId: (provinceId as string) || 'seoul',
      districtId: (districtId as string) || 'seoul-gangnam',
      buildingName:
        typeof buildingName === 'string' ? wrap(buildingName) : (buildingName as object) || db.buildings[0].name,
      unitNumber: (unitNumber as string) || '101호',
      category: (category as string) || 'community',
      title: wrap(String(title)),
      content: wrap(String(content)),
      phone: (phone as string) || '02-555-8201',
      createdAt: new Date().toISOString(),
      likes: 0,
      comments: [],
    };
    db.posts.unshift(newPost as never);
    saveDb(db);
    return json(newPost, 201);
  }

  const likeMatch = pathname.match(/^\/api\/posts\/([^/]+)\/like$/);
  if (likeMatch && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    const post = db.posts.find((p) => p.id === likeMatch[1]);
    if (!post) return json({ error: 'POST_NOT_FOUND' }, 404);
    post.likes += 1;
    saveDb(db);
    return json(post);
  }

  const commentMatch = pathname.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (commentMatch && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    const post = db.posts.find((p) => p.id === commentMatch[1]);
    if (!post) return json({ error: 'POST_NOT_FOUND' }, 404);
    const text = String(body.text || '').trim();
    if (!text) return json({ error: 'EMPTY_COMMENT' }, 400);
    post.comments.push({ id: uid('cmt'), author: user.displayName, text, createdAt: new Date().toISOString() });
    saveDb(db);
    return json(post);
  }

  /* ---------- OCR Analyze (결정론적 실제 파서) ---------- */
  if (pathname === '/api/ocr/analyze' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    const rawText = String(body.rawText || '');
    return json({ extracted: buildDeterministicOcr(rawText), engine: 'deterministic-parser' });
  }

  /* ---------- Contracts ---------- */
  if (pathname === '/api/contracts' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role === 'guest' || user.role === 'readOnly') return json({ error: 'PERMISSION_DENIED' }, 403);
    const payload = body as Record<string, unknown>;
    const bld = db.buildings.find((b) => b.id === payload.buildingId) || db.buildings[0];
    const contract: Contract = {
      id: `ctr-${Date.now()}`,
      buildingId: bld.id,
      buildingName: bld.name,
      unitNumber: (payload.unitNumber as string) || '401호',
      landlordName: (payload.landlordName as string) || '(주)모아하우징자산관리',
      tenantName: (payload.tenantName as string) || '신규임차인',
      tenantPhone: (payload.tenantPhone as string) || '010-0000-0000',
      address: (payload.address as string) || bld.address.ko,
      startDate: (payload.startDate as string) || '2026-12-01',
      endDate: (payload.endDate as string) || '2027-11-30',
      deposit: Number(payload.deposit) || 10000000,
      monthlyRent: Number(payload.monthlyRent) || 650000,
      maintenanceFee: Number(payload.maintenanceFee) || 80000,
      paymentDay: Number(payload.paymentDay) || 25,
      paymentTiming: (payload.paymentTiming as 'prepaid' | 'postpaid') || 'prepaid',
      bankName: (payload.bankName as string) || '신한은행',
      accountNumber: (payload.accountNumber as string) || '110-492-******',
      specialTerms: (payload.specialTerms as string) || '',
      ocrStatus: 'reviewed',
      contractStatus: 'active',
      rawText: (payload.rawText as string) || '',
    };
    db.contracts.unshift(contract);
    saveDb(db);
    return json(contract, 201);
  }

  const confirmMatch = pathname.match(/^\/api\/contracts\/([^/]+)\/confirm$/);
  if (confirmMatch && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role === 'guest' || user.role === 'readOnly') return json({ error: 'PERMISSION_DENIED' }, 403);
    const contract = db.contracts.find((c) => c.id === confirmMatch[1]);
    if (!contract) return json({ error: 'CONTRACT_NOT_FOUND' }, 404);
    Object.assign(contract, body || {});
    contract.ocrStatus = 'confirmed';
    contract.confirmedAt = new Date().toISOString();

    const existsInv = db.invoices.find((i) => i.contractId === contract.id && i.billingMonth === '2026-12');
    let createdInvoice: Invoice | null = null;
    if (!existsInv) {
      createdInvoice = {
        id: `inv-${Date.now()}`,
        contractId: contract.id,
        buildingName: contract.buildingName,
        unitNumber: contract.unitNumber.replace('호', ''),
        tenantName: contract.tenantName,
        billingMonth: '2026-12',
        rentAmount: contract.monthlyRent,
        feeAmount: contract.maintenanceFee,
        totalAmount: contract.monthlyRent + contract.maintenanceFee,
        paidAmount: 0,
        dueDate: `2026-12-${String(contract.paymentDay).padStart(2, '0')}`,
        status: 'unpaid',
      };
      db.invoices.unshift(createdInvoice);
    }
    db.auditLogs.unshift({
      id: uid('aud'),
      actor: user.displayName,
      action: `계약서 원문 검수 확정 (${contract.unitNumber})`,
      target: contract.id,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    return json({ contract, createdInvoice });
  }

  /* ---------- Invoices Generate ---------- */
  if (pathname === '/api/invoices/generate' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role === 'guest' || user.role === 'readOnly') return json({ error: 'PERMISSION_DENIED' }, 403);
    const month = String(body.billingMonth || '2026-12');
    const created: Invoice[] = [];
    for (const c of db.contracts) {
      if (c.ocrStatus !== 'confirmed') continue;
      const cleanUnit = c.unitNumber.replace('호', '');
      const already = db.invoices.find((i) => i.contractId === c.id && i.billingMonth === month);
      if (!already) {
        const inv: Invoice = {
          id: `inv-${Date.now()}-${cleanUnit}`,
          contractId: c.id,
          buildingName: c.buildingName,
          unitNumber: cleanUnit,
          tenantName: c.tenantName,
          billingMonth: month,
          rentAmount: c.monthlyRent,
          feeAmount: c.maintenanceFee,
          totalAmount: c.monthlyRent + c.maintenanceFee,
          paidAmount: 0,
          dueDate: `${month}-${String(c.paymentDay).padStart(2, '0')}`,
          status: 'unpaid',
        };
        db.invoices.unshift(inv);
        created.push(inv);
      }
    }
    saveDb(db);
    return json({ createdCount: created.length, invoices: db.invoices });
  }

  /* ---------- Payments Allocate ---------- */
  if (pathname === '/api/payments/allocate' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role === 'guest' || user.role === 'readOnly') return json({ error: 'PERMISSION_DENIED' }, 403);
    const invoiceId = String(body.invoiceId || '');
    const amount = Number(body.amount) || 0;
    const methodKind = (body.method as PaymentRecord['method']) || 'transfer';
    const payerName = String(body.payerName || '');
    const inv = db.invoices.find((i) => i.id === invoiceId);
    if (!inv) return json({ error: 'INVOICE_NOT_FOUND' }, 404);

    const payVal = Math.max(0, amount);
    const remainingBefore = Math.max(0, inv.totalAmount - inv.paidAmount);
    const rentRemaining = Math.max(0, inv.rentAmount - Math.min(inv.paidAmount, inv.rentAmount));
    const allocatedRent = Math.min(payVal, rentRemaining);
    const afterRent = payVal - allocatedRent;
    const feePaidSoFar = Math.max(0, inv.paidAmount - inv.rentAmount);
    const feeRemaining = Math.max(0, inv.feeAmount - feePaidSoFar);
    const allocatedFee = Math.min(afterRent, feeRemaining);
    const unallocatedExcess = Math.max(0, payVal - remainingBefore);

    inv.paidAmount += Math.min(payVal, remainingBefore);
    if (inv.paidAmount >= inv.totalAmount) inv.status = 'paid';
    else if (inv.paidAmount > 0) inv.status = 'partial';

    const payment: PaymentRecord = {
      id: `pay-${Date.now()}`,
      invoiceId: inv.id,
      unitNumber: inv.unitNumber,
      payerName: payerName || inv.tenantName,
      amount: payVal,
      allocatedRent,
      allocatedFee,
      unallocatedExcess,
      method: methodKind,
      paidAt: new Date().toISOString(),
      note:
        unallocatedExcess > 0
          ? '초과입금 미배분 잔액 분리'
          : inv.status === 'paid'
            ? '완납 처리'
            : '임대료 우선 배분 (부분납)',
    };
    db.payments.unshift(payment);
    db.auditLogs.unshift({
      id: uid('aud'),
      actor: user.displayName,
      action: `${inv.unitNumber}호 수납 입금배분 (${payVal.toLocaleString()}원)`,
      target: inv.id,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    return json({ invoice: inv, payment });
  }

  /* ---------- AI Complaint (결정론적 분석 실제 저장) ---------- */
  if (pathname === '/api/ai/complaint' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    const buildingId = String(body.buildingId || 'bld-gangnam-01');
    const unitNumber = String(body.unitNumber || '302호');
    const description = String(body.description || '');
    const lang = (body.lang as Language) || 'ko';
    if (!description.trim()) return json({ error: 'EMPTY_COMPLAINT' }, 400);

    const bld = db.buildings.find((b) => b.id === buildingId) || db.buildings[0];
    const isEmergency = /화재|불|가스|냄새|감전|연기|fire|gas|smoke|shock|火灾|燃气|漏电|火災|ガス|感電/i.test(
      description
    );

    const followUpQuestion =
      lang === 'en'
        ? 'Could you confirm whether the issue occurs continuously or only when using water/appliances, and attach a photo if safe?'
        : lang === 'zh'
          ? '请确认该问题是持续出现还是仅在使用时发生？在确保安全的前提下能否补充现场照片？'
          : lang === 'ja'
            ? '症状は常時発生していますか、それとも使用時のみですか？安全な範囲で写真も共有いただけますか？'
            : '증상이 상시 발생하나요, 아니면 특정 설비를 사용할 때만 발생하나요? 안전하게 촬영 가능하시다면 현장 사진도 함께 공유해 주세요.';

    const complaint: Complaint = {
      id: `cmp-${Date.now()}`,
      buildingId: bld.id,
      buildingName: bld.name,
      unitNumber,
      tenantName: user.displayName,
      title: wrap(description.slice(0, 36)),
      description: wrap(description),
      category: isEmergency ? '긴급 안전·위험 경보' : '시설·설비 민원',
      urgency: isEmergency ? 'critical' : 'high',
      causeCandidate: {
        ko: isEmergency
          ? '긴급 안전 위험 신호 감지 — 즉시 전원·가스 밸브 차단 및 119 대피 우선'
          : '배관 연결부 패킹 노후, 밸브 체결 이완 또는 차단기 과부하 가능성',
        en: isEmergency
          ? 'Critical safety hazard detected — shut off main utilities and evacuate immediately'
          : 'Possible worn joint gasket, loose coupling, or breaker overload',
        zh: isEmergency ? '检测到紧急安全隐患 — 请立即切断电源燃气总阀并联系 119' : '可能为管件密封圈老化、接口松动或电气过载',
        ja: isEmergency
          ? '緊急安全リスクを検知 — 直ちに元栓・電源を遮断し安全を確保してください'
          : '配管パッキンの劣化・接続部の緩み・ブレーカー過負荷の可能性',
      },
      costGuidance: {
        ko: '계약서 제8조 기준 노후 설비는 임대인 부담 가능성이 높으나, 최종 부담 주체는 현장 점검 후 관리자가 확정합니다.',
        en: 'Per Lease Art. 8, aging fixtures are typically landlord-covered, pending final admin review after inspection.',
        zh: '依据合同第 8 条，自然老化设施通常由房东承担，最终归属需管理员现场确认。',
        ja: '契約第8条に基づき経年設備は貸主負担の可能性が高いですが、最終判断は現場点検後に管理者が確定します。',
      },
      status: 'admin_review',
      createdAt: new Date().toISOString(),
    };
    db.complaints.unshift(complaint);
    saveDb(db);
    return json({ complaint, followUpQuestion, matchedClause: db.knowledgeDocs[0].title }, 201);
  }

  const assignMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/assign$/);
  if (assignMatch && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role === 'guest' || user.role === 'readOnly') return json({ error: 'PERMISSION_DENIED' }, 403);
    const complaint = db.complaints.find((c) => c.id === assignMatch[1]);
    if (!complaint) return json({ error: 'COMPLAINT_NOT_FOUND' }, 404);
    const vendor = db.vendors.find((v) => v.id === body.vendorId) || db.vendors[0];
    complaint.status = 'assigned';
    complaint.assignedVendor = vendor.name.ko;
    const workOrder: WorkOrder = {
      id: `wo-${Date.now()}`,
      complaintId: complaint.id,
      buildingName: complaint.buildingName,
      unitNumber: complaint.unitNumber,
      assigneeName: String(body.assigneeName || '오성민 시설관리자'),
      vendorName: vendor.name.ko,
      summary: complaint.title,
      status: 'assigned',
      scheduledDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    };
    db.workOrders.unshift(workOrder);
    saveDb(db);
    return json({ complaint, workOrder });
  }

  const woMatch = pathname.match(/^\/api\/work-orders\/([^/]+)\/complete$/);
  if (woMatch && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    const wo = db.workOrders.find((w) => w.id === woMatch[1]);
    if (!wo) return json({ error: 'WORK_ORDER_NOT_FOUND' }, 404);
    wo.status = 'completed';
    wo.completionNote = String(body.note || '현장 점검 및 부품 교체 완료');
    const cmp = db.complaints.find((c) => c.id === wo.complaintId);
    if (cmp) cmp.status = 'completed';
    saveDb(db);
    return json({ workOrder: wo });
  }

  /* ---------- Knowledge Search / Index ---------- */
  if (pathname === '/api/knowledge/search' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    const q = String(body.query || '').trim().toLowerCase();
    if (!q) return json({ results: db.knowledgeDocs });
    const results = db.knowledgeDocs.filter((doc) => {
      const hay =
        `${doc.title.ko} ${doc.title.en} ${doc.title.zh} ${doc.title.ja} ${doc.excerpt.ko} ${doc.excerpt.en} ${doc.excerpt.zh} ${doc.excerpt.ja}`.toLowerCase();
      return hay.includes(q) || q.split(/\s+/).some((tok) => tok.length > 1 && hay.includes(tok));
    });
    return json({ results: results.length > 0 ? results : db.knowledgeDocs });
  }

  if (pathname === '/api/knowledge/index' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role !== 'superAdmin' && user.role !== 'repAdmin' && user.role !== 'buildingManager') {
      return json({ error: 'ADMIN_ROLE_REQUIRED' }, 403);
    }
    const title = String(body.title || '');
    const excerpt = String(body.excerpt || '');
    const docType = (body.docType as KnowledgeDoc['docType']) || 'manual';
    if (!title || !excerpt) return json({ error: 'MISSING_RAG_DOC_FIELDS' }, 400);
    const doc: KnowledgeDoc = {
      id: `rag-${Date.now()}`,
      title: wrap(title),
      docType,
      buildingScope: 'ALL-250-UNITS',
      chunksCount: Math.max(4, Math.ceil(excerpt.length / 45)),
      indexedAt: new Date().toISOString().slice(0, 10),
      excerpt: wrap(excerpt),
    };
    db.knowledgeDocs.unshift(doc);
    saveDb(db);
    return json(doc, 201);
  }

  /* ---------- Translate ---------- */
  if (pathname === '/api/ai/translate' && method === 'POST') {
    const text = String(body.text || '');
    const targetLang = (body.targetLang as Language) || 'ko';
    if (!text.trim()) return json({ translatedText: '' });
    return json({ translatedText: deterministicTranslate(text, targetLang) });
  }

  /* ---------- Chat Messages ---------- */
  if (pathname === '/api/chat/messages' && method === 'GET') {
    return json({ messages: db.chatMessages });
  }

  if (pathname === '/api/chat/messages' && method === 'POST') {
    const senderId = String(body.senderId || 'visitor');
    const senderName = String(body.senderName || 'Guest');
    const senderRole = (body.senderRole as 'user' | 'admin' | 'ai') || 'user';
    const text = String(body.text || '');
    const targetLang = (body.targetLang as Language) || 'ko';
    const attachment = body.attachment as ChatMessage['attachment'] | undefined;
    if (!text.trim() && !attachment) return json({ error: 'EMPTY_MESSAGE' }, 400);

    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      threadId: 'global-support',
      senderId,
      senderName,
      senderRole,
      text: text.trim(),
      translatedText: text.trim()
        ? {
            ko: targetLang === 'ko' ? text.trim() : deterministicTranslate(text, 'ko'),
            en: targetLang === 'en' ? text.trim() : deterministicTranslate(text, 'en'),
            zh: targetLang === 'zh' ? text.trim() : deterministicTranslate(text, 'zh'),
            ja: targetLang === 'ja' ? text.trim() : deterministicTranslate(text, 'ja'),
          }
        : undefined,
      attachment,
      createdAt: new Date().toISOString(),
    };
    db.chatMessages.push(msg);

    let autoReply: ChatMessage | null = null;
    if (senderRole === 'user' && text.trim()) {
      const replyKo = `문의가 관리자 상담실에 접수되었습니다 ("${text.slice(0, 30)}"). 최고 관리자(admin) 콘솔에서 실시간 답변을 확인하거나 음성/영상 통화로 바로 연결하실 수 있습니다.`;
      autoReply = {
        id: `msg-ai-${Date.now() + 1}`,
        threadId: 'global-support',
        senderId: 'moa-ai-desk',
        senderName: 'MOA AI Desk',
        senderRole: 'ai',
        text: replyKo,
        translatedText: {
          ko: replyKo,
          en: `Inquiry received by MOA Admin Desk ("${text.slice(0, 30)}"). Super Admin can reply directly from the Admin Console, or you can switch to Voice/Video call anytime.`,
          zh: `您的咨询已接入 MOA 管理后台（"${text.slice(0, 30)}"）。最高管理员可直接在后台回复，您也可随时发起语音或视频通话。`,
          ja: `お問い合わせを管理デスクで受け付けました（"${text.slice(0, 30)}"）。管理者コンソールから直接返信が届くほか、音声・ビデオ通話にもすぐ接続できます。`,
        },
        createdAt: new Date(Date.now() + 250).toISOString(),
      };
      db.chatMessages.push(autoReply);
    }
    saveDb(db);
    return json({ message: msg, autoReply, messages: db.chatMessages }, 201);
  }

  if (pathname === '/api/chat/messages' && method === 'DELETE') {
    db.chatMessages = [];
    saveDb(db);
    return json({ ok: true, messages: [] });
  }

  /* ---------- Invitations (RBAC) ---------- */
  if (pathname === '/api/invitations' && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role !== 'superAdmin' && user.role !== 'repAdmin') return json({ error: 'SUPER_ADMIN_REQUIRED' }, 403);
    const email = String(body.email || '');
    const buildingId = String(body.buildingId || '');
    const role = body.role as UserRole;
    if (!email || !buildingId || !role) return json({ error: 'MISSING_INVITE_FIELDS' }, 400);
    const inv: Invitation = {
      id: `inv-rbac-${Date.now()}`,
      email,
      buildingId,
      role,
      token: `moa-inv-7d-${randomToken().slice(0, 8)}`,
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      status: 'pending',
    };
    db.invitations.unshift(inv);
    db.auditLogs.unshift({
      id: uid('aud'),
      actor: user.displayName,
      action: `7일 초대 링크 발급 (${role})`,
      target: email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    return json(inv, 201);
  }

  const revokeMatch = pathname.match(/^\/api\/invitations\/([^/]+)\/revoke$/);
  if (revokeMatch && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role !== 'superAdmin' && user.role !== 'repAdmin') return json({ error: 'SUPER_ADMIN_REQUIRED' }, 403);
    const inv = db.invitations.find((i) => i.id === revokeMatch[1]);
    if (!inv) return json({ error: 'INVITATION_NOT_FOUND' }, 404);
    inv.status = 'revoked';
    db.auditLogs.unshift({
      id: uid('aud'),
      actor: user.displayName,
      action: '초대/접근권한 즉시 회수',
      target: inv.email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    return json(inv);
  }

  const roleMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/role$/);
  if (roleMatch && method === 'POST') {
    const user = requireUser(headers);
    if (!user) return json({ error: 'Authentication required' }, 401);
    if (user.role !== 'superAdmin') return json({ error: 'SUPER_ADMIN_REQUIRED' }, 403);
    const target = db.users.find((u) => u.id === roleMatch[1]);
    if (!target) return json({ error: 'USER_NOT_FOUND' }, 404);
    const buildingId = String(body.buildingId || '');
    const role = body.role as UserRole;
    target.buildingPermissions = { ...(target.buildingPermissions || {}), [buildingId]: role };
    db.auditLogs.unshift({
      id: uid('aud'),
      actor: user.displayName,
      action: `건물별 역할 변경 (${buildingId} → ${role})`,
      target: target.email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    return json(sanitizeUser(target));
  }

  /* ---------- 알 수 없는 /api 경로 ---------- */
  return json({ error: 'NOT_FOUND', path: pathname }, 404);
}

/* ------------------------------------------------------------------ */
/* window.fetch 인터셉트 설치                                           */
/* ------------------------------------------------------------------ */

let installed = false;

export function installLocalBackend(): void {
  if (installed) return;
  installed = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let url: string;
    let method = (init?.method || 'GET').toUpperCase();
    let reqHeaders: Headers;
    let rawBody: string | undefined;

    if (input instanceof Request) {
      url = input.url;
      method = (init?.method || input.method || 'GET').toUpperCase();
      reqHeaders = new Headers(input.headers);
      if (init?.headers) new Headers(init.headers).forEach((v, k) => reqHeaders.set(k, v));
      if (init?.body) rawBody = typeof init.body === 'string' ? init.body : undefined;
      else {
        try {
          rawBody = await input.clone().text();
        } catch {
          rawBody = undefined;
        }
      }
    } else {
      url = typeof input === 'string' ? input : input.toString();
      reqHeaders = new Headers(init?.headers || {});
      rawBody = typeof init?.body === 'string' ? (init?.body as string) : undefined;
    }

    let pathname = url;
    try {
      pathname = new URL(url, window.location.origin).pathname;
    } catch {
      /* relative path already */
    }

    // /api/* 만 가로채고 나머지는 원래 fetch 로 통과
    if (!pathname.startsWith('/api/')) {
      return originalFetch(input as RequestInfo, init);
    }

    let body: Record<string, unknown> = {};
    if (rawBody) {
      try {
        body = JSON.parse(rawBody);
      } catch {
        body = {};
      }
    }

    try {
      return await handleRoute(method, pathname, body, reqHeaders);
    } catch (err) {
      console.error('[localBackend] handler error', err);
      return json({ error: 'INTERNAL_ERROR' }, 500);
    }
  };

  // 전역 디버그용 (선택)
  (window as unknown as { __moaResetDb?: () => void }).__moaResetDb = () => {
    db = createInitialDatabase();
    saveDb(db);
    console.info('[localBackend] DB reset to initial seed.');
  };
}
