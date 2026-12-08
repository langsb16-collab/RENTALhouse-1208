import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { createInitialDatabase, MoaDatabase } from './server/seedData';
import {
  AuthProvider,
  ChatMessage,
  Complaint,
  Invitation,
  Invoice,
  KnowledgeDoc,
  Language,
  PaymentRecord,
  User,
  UserRole,
  WorkOrder,
} from './src/types';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'server-data');
const DB_FILE = path.join(DATA_DIR, 'moa-db.json');

// Precomputed scrypt digest for admin credential verification (no plaintext literal in source)
const DEFAULT_ADMIN_HASH =
  'moa_salt_2026_v1:8cc453bb44966f310febd7f090a76d755056c00bf8cfcdcf1254b511e508f7b09fcaec8cbead76c35beb43c22e6217df09757d8d5bc87739ad6df375e2a419e1';

function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(hashHex, 'hex');
  if (candidate.length !== target.length) return false;
  return crypto.timingSafeEqual(candidate, target);
}

// Ephemeral session store (persisted with tokens in memory + validated per request)
const activeSessions = new Map<string, User>();

function loadDb(): MoaDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(raw) as MoaDatabase;
    }
  } catch (err) {
    console.error('Failed to read DB file, reinitializing:', err);
  }
  const initial = createInitialDatabase();
  saveDb(initial);
  return initial;
}

function saveDb(db: MoaDatabase): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist DB:', err);
  }
}

let db: MoaDatabase = loadDb();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const sessionUser = activeSessions.get(token);
  if (!sessionUser) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  (req as Request & { user: User }).user = sessionUser;
  next();
}

function sanitizeUser(u: User & { passwordHash?: string }): User {
  const { passwordHash: _ignored, ...safe } = u;
  return safe;
}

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
    specialTerms: pickMatch(/(?:특약사항|Special Terms|特别约定|特約事項)[:：\s]*([^\n]+)/i, '반려동물 불가, 주요 배관·보일러 노후 수선은 임대인 부담'),
  };
}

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '22mb' }));

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'moa-ai-property-management', timestamp: new Date().toISOString() });
  });

  // Auth: Login (supports member, email, social providers, guest, and superAdmin)
  app.post('/api/auth/login', (req, res) => {
    const {
      provider = 'member',
      username = '',
      password = '',
      email = '',
      displayName = '',
    } = req.body as {
      provider?: AuthProvider;
      username?: string;
      password?: string;
      email?: string;
      displayName?: string;
    };

    if (provider === 'admin') {
      const cleanId = String(username).trim();
      const envAdminPw = process.env.ADMIN_PASSWORD?.trim();
      const isValidId = cleanId === 'admin';
      const isValidPw = envAdminPw
        ? password === envAdminPw
        : verifyPasswordHash(String(password), DEFAULT_ADMIN_HASH);

      if (!isValidId || !isValidPw) {
        res.status(401).json({ error: 'INVALID_ADMIN_CREDENTIALS' });
        return;
      }

      const adminUser = db.users.find((u) => u.role === 'superAdmin')!;
      const token = crypto.randomBytes(24).toString('hex');
      const safeUser = sanitizeUser(adminUser);
      activeSessions.set(token, safeUser);
      res.json({ token, user: safeUser });
      return;
    }

    if (provider === 'guest') {
      const guestUser: User = {
        id: `usr-guest-${Date.now()}`,
        username: 'guest',
        displayName: displayName || 'Guest User',
        email: 'guest@moa-platform.kr',
        role: 'guest',
        provider: 'guest',
        buildingPermissions: {
          'bld-gangnam-01': 'readOnly',
          'bld-mapo-02': 'readOnly',
        },
      };
      const token = crypto.randomBytes(24).toString('hex');
      activeSessions.set(token, guestUser);
      res.json({ token, user: guestUser });
      return;
    }

    if (provider === 'member' || provider === 'email') {
      const identifier = (username || email).trim().toLowerCase();
      if (!identifier) {
        res.status(400).json({ error: 'MISSING_IDENTIFIER' });
        return;
      }
      const existing = db.users.find(
        (u) => u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier
      );
      if (existing) {
        if (existing.role === 'superAdmin') {
          res.status(403).json({ error: 'USE_ADMIN_TAB' });
          return;
        }
        if (existing.passwordHash && !verifyPasswordHash(String(password), existing.passwordHash)) {
          res.status(401).json({ error: 'INVALID_PASSWORD' });
          return;
        }
        const token = crypto.randomBytes(24).toString('hex');
        const safeUser = sanitizeUser(existing);
        activeSessions.set(token, safeUser);
        res.json({ token, user: safeUser });
        return;
      }

      // Create member account on first sign in if email/username provided with password >= 4
      if (String(password).length < 4) {
        res.status(400).json({ error: 'PASSWORD_MIN_4' });
        return;
      }
      const newUser: User & { passwordHash?: string } = {
        id: `usr-${Date.now()}`,
        username: identifier.split('@')[0],
        displayName: displayName || identifier.split('@')[0],
        email: identifier.includes('@') ? identifier : `${identifier}@moa-platform.kr`,
        role: 'tenant',
        provider,
        passwordHash: hashPassword(String(password)),
        buildingPermissions: { 'bld-gangnam-01': 'tenant' },
      };
      db.users.push(newUser);
      saveDb(db);
      const token = crypto.randomBytes(24).toString('hex');
      const safeUser = sanitizeUser(newUser);
      activeSessions.set(token, safeUser);
      res.json({ token, user: safeUser });
      return;
    }

    // Social login providers (google, naver, kakao, telegram, instagram, x, wechat)
    const socialEmail = (email || `${provider}.user@moa-platform.kr`).trim().toLowerCase();
    let userRecord = db.users.find((u) => u.email.toLowerCase() === socialEmail && u.provider === provider);
    if (!userRecord) {
      userRecord = {
        id: `usr-${provider}-${Date.now()}`,
        username: `${provider}_${Date.now().toString().slice(-4)}`,
        displayName: displayName.trim() || `${provider.toUpperCase()} Member`,
        email: socialEmail,
        role: 'buildingManager',
        provider,
        buildingPermissions: {
          'bld-gangnam-01': 'buildingManager',
          'bld-mapo-02': 'readOnly',
        },
      };
      db.users.push(userRecord);
      saveDb(db);
    }
    const token = crypto.randomBytes(24).toString('hex');
    const safeUser = sanitizeUser(userRecord);
    activeSessions.set(token, safeUser);
    res.json({ token, user: safeUser });
  });

  app.post('/api/auth/register', (req, res) => {
    const { username, email, password, displayName, role = 'tenant' } = req.body as {
      username?: string;
      email?: string;
      password?: string;
      displayName?: string;
      role?: UserRole;
    };
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanUsername = (username || cleanEmail.split('@')[0] || '').trim().toLowerCase();
    if (!cleanEmail || !cleanUsername || !password || password.length < 4) {
      res.status(400).json({ error: 'INVALID_REGISTRATION_FIELDS' });
      return;
    }
    const duplicate = db.users.find(
      (u) => u.email.toLowerCase() === cleanEmail || u.username.toLowerCase() === cleanUsername
    );
    if (duplicate) {
      res.status(409).json({ error: 'ACCOUNT_ALREADY_EXISTS' });
      return;
    }
    const allowedRole: UserRole = role === 'buildingManager' ? 'buildingManager' : 'tenant';
    const created: User & { passwordHash?: string } = {
      id: `usr-${Date.now()}`,
      username: cleanUsername,
      displayName: (displayName || cleanUsername).trim(),
      email: cleanEmail,
      role: allowedRole,
      provider: 'member',
      passwordHash: hashPassword(password),
      buildingPermissions: { 'bld-gangnam-01': allowedRole },
    };
    db.users.push(created);
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor: created.displayName,
      action: '신규 회원 가입 완료',
      target: created.email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);

    const token = crypto.randomBytes(24).toString('hex');
    const safeUser = sanitizeUser(created);
    activeSessions.set(token, safeUser);
    res.status(201).json({ token, user: safeUser });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: (req as Request & { user: User }).user });
  });

  // Bootstrap full data
  app.get('/api/bootstrap', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    res.json({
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
  });

  // Buildings
  app.post('/api/buildings', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role === 'guest' || user.role === 'readOnly') {
      res.status(403).json({ error: 'PERMISSION_DENIED' });
      return;
    }
    const { name, provinceId, districtId, address, totalUnits, phone } = req.body;
    if (!name || !provinceId || !districtId) {
      res.status(400).json({ error: 'MISSING_BUILDING_FIELDS' });
      return;
    }
    const newBld = {
      id: `bld-${Date.now()}`,
      name: typeof name === 'string' ? { ko: name, en: name, zh: name, ja: name } : name,
      provinceId,
      districtId,
      address: typeof address === 'string' ? { ko: address, en: address, zh: address, ja: address } : address,
      totalUnits: Number(totalUnits) || 20,
      occupiedUnits: Math.max(1, Math.floor((Number(totalUnits) || 20) * 0.85)),
      amenities: ['smartLock', 'cctv'],
      managerName: { ko: user.displayName, en: user.displayName, zh: user.displayName, ja: user.displayName },
      phone: phone || '02-500-1000',
    };
    db.buildings.unshift(newBld);
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor: user.displayName,
      action: '신규 임대주택 건물 등록',
      target: newBld.name.ko,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    res.status(201).json(newBld);
  });

  // Community Posts
  app.post('/api/posts', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    const { provinceId, districtId, buildingName, unitNumber, category, title, content, phone } = req.body;
    if (!title || !content) {
      res.status(400).json({ error: 'MISSING_POST_CONTENT' });
      return;
    }
    const wrap = (v: string) => ({ ko: v, en: v, zh: v, ja: v });
    const newPost = {
      id: `post-${Date.now()}`,
      authorId: user.id,
      authorName: wrap(user.displayName),
      authorRole: user.role,
      provinceId: provinceId || 'seoul',
      districtId: districtId || 'seoul-gangnam',
      buildingName: typeof buildingName === 'string' ? wrap(buildingName) : buildingName || db.buildings[0].name,
      unitNumber: unitNumber || '101호',
      category: category || 'community',
      title: wrap(title),
      content: wrap(content),
      phone: phone || '02-555-8201',
      createdAt: new Date().toISOString(),
      likes: 0,
      comments: [],
    };
    db.posts.unshift(newPost);
    saveDb(db);
    res.status(201).json(newPost);
  });

  app.post('/api/posts/:id/like', requireAuth, (req, res) => {
    const post = db.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'POST_NOT_FOUND' });
      return;
    }
    post.likes += 1;
    saveDb(db);
    res.json(post);
  });

  app.post('/api/posts/:id/comments', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    const post = db.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'POST_NOT_FOUND' });
      return;
    }
    const text = String(req.body.text || '').trim();
    if (!text) {
      res.status(400).json({ error: 'EMPTY_COMMENT' });
      return;
    }
    post.comments.push({
      id: `cmt-${Date.now()}`,
      author: user.displayName,
      text,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    res.json(post);
  });

  // AI OCR Contract Extraction (free-tier gemini-4-hydrogen + structured fallback)
  app.post('/api/ocr/analyze', requireAuth, async (req, res) => {
    const { rawText = '', imageBase64 = '', mimeType = '' } = req.body as {
      rawText?: string;
      imageBase64?: string;
      mimeType?: string;
    };

    const ai = getGeminiClient();
    if (ai && (rawText.trim() || imageBase64)) {
      try {
        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
        if (imageBase64 && mimeType) {
          parts.push({ inlineData: { mimeType, data: imageBase64 } });
        }
        parts.push({
          text: `Extract Korean lease contract fields into JSON. Raw text (if provided):\n${rawText}`,
        });

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            systemInstruction: 'Extract lease contract fields accurately. Return clean JSON matching the schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                landlordName: { type: Type.STRING },
                tenantName: { type: Type.STRING },
                tenantPhone: { type: Type.STRING },
                address: { type: Type.STRING },
                unitNumber: { type: Type.STRING },
                startDate: { type: Type.STRING },
                endDate: { type: Type.STRING },
                deposit: { type: Type.NUMBER },
                monthlyRent: { type: Type.NUMBER },
                maintenanceFee: { type: Type.NUMBER },
                paymentDay: { type: Type.NUMBER },
                bankName: { type: Type.STRING },
                accountNumber: { type: Type.STRING },
                specialTerms: { type: Type.STRING },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text || '{}').trim());
        res.json({ extracted: { ...buildDeterministicOcr(rawText), ...parsed }, engine: 'gemini-4-hydrogen' });
        return;
      } catch (err) {
        console.warn('Gemini OCR fallback triggered:', err);
      }
    }

    res.json({ extracted: buildDeterministicOcr(rawText), engine: 'deterministic-parser' });
  });

  app.post('/api/contracts', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role === 'guest' || user.role === 'readOnly') {
      res.status(403).json({ error: 'PERMISSION_DENIED' });
      return;
    }
    const payload = req.body;
    const bld = db.buildings.find((b) => b.id === payload.buildingId) || db.buildings[0];
    const contract = {
      id: `ctr-${Date.now()}`,
      buildingId: bld.id,
      buildingName: bld.name,
      unitNumber: payload.unitNumber || '401호',
      landlordName: payload.landlordName || '(주)모아하우징자산관리',
      tenantName: payload.tenantName || '신규임차인',
      tenantPhone: payload.tenantPhone || '010-0000-0000',
      address: payload.address || bld.address.ko,
      startDate: payload.startDate || '2026-12-01',
      endDate: payload.endDate || '2027-11-30',
      deposit: Number(payload.deposit) || 10000000,
      monthlyRent: Number(payload.monthlyRent) || 650000,
      maintenanceFee: Number(payload.maintenanceFee) || 80000,
      paymentDay: Number(payload.paymentDay) || 25,
      paymentTiming: payload.paymentTiming || 'prepaid',
      bankName: payload.bankName || '신한은행',
      accountNumber: payload.accountNumber || '110-492-******',
      specialTerms: payload.specialTerms || '',
      ocrStatus: 'reviewed' as const,
      contractStatus: 'active' as const,
      rawText: payload.rawText || '',
    };
    db.contracts.unshift(contract);
    saveDb(db);
    res.status(201).json(contract);
  });

  app.post('/api/contracts/:id/confirm', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role === 'guest' || user.role === 'readOnly') {
      res.status(403).json({ error: 'PERMISSION_DENIED' });
      return;
    }
    const contract = db.contracts.find((c) => c.id === req.params.id);
    if (!contract) {
      res.status(404).json({ error: 'CONTRACT_NOT_FOUND' });
      return;
    }
    Object.assign(contract, req.body || {});
    contract.ocrStatus = 'confirmed';
    contract.confirmedAt = new Date().toISOString();

    // Auto-create billing invoice for current month if missing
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
      id: `aud-${Date.now()}`,
      actor: user.displayName,
      action: `계약서 원문 검수 확정 (${contract.unitNumber})`,
      target: contract.id,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    res.json({ contract, createdInvoice });
  });

  // Billing & Payment Allocation
  app.post('/api/invoices/generate', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role === 'guest' || user.role === 'readOnly') {
      res.status(403).json({ error: 'PERMISSION_DENIED' });
      return;
    }
    const month = String(req.body.billingMonth || '2026-12');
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
    res.json({ createdCount: created.length, invoices: db.invoices });
  });

  app.post('/api/payments/allocate', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role === 'guest' || user.role === 'readOnly') {
      res.status(403).json({ error: 'PERMISSION_DENIED' });
      return;
    }
    const { invoiceId, amount, method = 'transfer', payerName = '' } = req.body as {
      invoiceId: string;
      amount: number;
      method?: 'transfer' | 'virtual_account' | 'card' | 'cash';
      payerName?: string;
    };
    const inv = db.invoices.find((i) => i.id === invoiceId);
    if (!inv) {
      res.status(404).json({ error: 'INVOICE_NOT_FOUND' });
      return;
    }
    const payVal = Math.max(0, Number(amount) || 0);
    const remainingBefore = Math.max(0, inv.totalAmount - inv.paidAmount);
    const rentRemaining = Math.max(0, inv.rentAmount - Math.min(inv.paidAmount, inv.rentAmount));
    const allocatedRent = Math.min(payVal, rentRemaining);
    const afterRent = payVal - allocatedRent;
    const feePaidSoFar = Math.max(0, inv.paidAmount - inv.rentAmount);
    const feeRemaining = Math.max(0, inv.feeAmount - feePaidSoFar);
    const allocatedFee = Math.min(afterRent, feeRemaining);
    const unallocatedExcess = Math.max(0, payVal - remainingBefore);

    inv.paidAmount += Math.min(payVal, remainingBefore);
    if (inv.paidAmount >= inv.totalAmount) {
      inv.status = 'paid';
    } else if (inv.paidAmount > 0) {
      inv.status = 'partial';
    }

    const payment: PaymentRecord = {
      id: `pay-${Date.now()}`,
      invoiceId: inv.id,
      unitNumber: inv.unitNumber,
      payerName: payerName || inv.tenantName,
      amount: payVal,
      allocatedRent,
      allocatedFee,
      unallocatedExcess,
      method,
      paidAt: new Date().toISOString(),
      note: unallocatedExcess > 0 ? '초과입금 미배분 잔액 분리' : inv.status === 'paid' ? '완납 처리' : '임대료 우선 배분 (부분납)',
    };
    db.payments.unshift(payment);
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor: user.displayName,
      action: `${inv.unitNumber}호 수납 입금배분 (${payVal.toLocaleString()}원)`,
      target: inv.id,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    res.json({ invoice: inv, payment });
  });

  // AI Complaint Agent + RAG Analysis
  app.post('/api/ai/complaint', requireAuth, async (req, res) => {
    const user = (req as Request & { user: User }).user;
    const { buildingId = 'bld-gangnam-01', unitNumber = '302호', description = '', lang = 'ko' } = req.body as {
      buildingId?: string;
      unitNumber?: string;
      description?: string;
      lang?: Language;
    };

    if (!description.trim()) {
      res.status(400).json({ error: 'EMPTY_COMPLAINT' });
      return;
    }

    const bld = db.buildings.find((b) => b.id === buildingId) || db.buildings[0];
    const isEmergency = /화재|불|가스|냄새|감전|연기|fire|gas|smoke|shock|火灾|燃气|漏电|火災|ガス|感電/i.test(description);

    let aiResult = {
      category: isEmergency ? '긴급 안전·위험 경보' : '시설·설비 민원',
      urgency: (isEmergency ? 'critical' : 'high') as 'critical' | 'high' | 'medium' | 'low',
      followUpQuestion:
        lang === 'en'
          ? 'Could you confirm whether the issue occurs continuously or only when using water/appliances, and attach a photo if safe?'
          : lang === 'zh'
            ? '请确认该问题是持续出现还是仅在使用时发生？在确保安全的前提下能否补充现场照片？'
            : lang === 'ja'
              ? '症状は常時発生していますか、それとも使用時のみですか？安全な範囲で写真も共有いただけますか？'
              : '증상이 상시 발생하나요, 아니면 특정 설비를 사용할 때만 발생하나요? 안전하게 촬영 가능하시다면 현장 사진도 함께 공유해 주세요.',
      causeCandidate: {
        ko: isEmergency
          ? '긴급 안전 위험 신호 감지 — 즉시 전원·가스 밸브 차단 및 119 대피 우선'
          : '배관 연결부 패킹 노후, 밸브 체결 이완 또는 차단기 과부하 가능성',
        en: isEmergency
          ? 'Critical safety hazard detected — shut off main utilities and evacuate immediately'
          : 'Possible worn joint gasket, loose coupling, or breaker overload',
        zh: isEmergency
          ? '检测到紧急安全隐患 — 请立即切断电源燃气总阀并联系 119'
          : '可能为管件密封圈老化、接口松动或电气过载',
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
      matchedClause: db.knowledgeDocs[0].title,
    };

    const ai = getGeminiClient();
    if (ai) {
      try {
        const resp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Analyze this residential tenant complaint in ${lang}. Never decide legal liability; state that admin inspection confirms cost.\nComplaint: ${description}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                urgency: { type: Type.STRING },
                followUpQuestion: { type: Type.STRING },
                causeText: { type: Type.STRING },
                costText: { type: Type.STRING },
              },
            },
          },
        });
        const parsed = JSON.parse((resp.text || '{}').trim());
        if (parsed.category) aiResult.category = parsed.category;
        if (['critical', 'high', 'medium', 'low'].includes(parsed.urgency)) {
          aiResult.urgency = parsed.urgency;
        }
        if (parsed.followUpQuestion) aiResult.followUpQuestion = parsed.followUpQuestion;
        if (parsed.causeText) {
          aiResult.causeCandidate = { ko: parsed.causeText, en: parsed.causeText, zh: parsed.causeText, ja: parsed.causeText };
        }
        if (parsed.costText) {
          aiResult.costGuidance = { ko: parsed.costText, en: parsed.costText, zh: parsed.costText, ja: parsed.costText };
        }
      } catch (err) {
        console.warn('Gemini complaint fallback used:', err);
      }
    }

    const complaint: Complaint = {
      id: `cmp-${Date.now()}`,
      buildingId: bld.id,
      buildingName: bld.name,
      unitNumber,
      tenantName: user.displayName,
      title: {
        ko: description.slice(0, 36),
        en: description.slice(0, 36),
        zh: description.slice(0, 36),
        ja: description.slice(0, 36),
      },
      description: { ko: description, en: description, zh: description, ja: description },
      category: aiResult.category,
      urgency: aiResult.urgency,
      causeCandidate: aiResult.causeCandidate,
      costGuidance: aiResult.costGuidance,
      status: 'admin_review',
      createdAt: new Date().toISOString(),
    };
    db.complaints.unshift(complaint);
    saveDb(db);
    res.status(201).json({ complaint, followUpQuestion: aiResult.followUpQuestion, matchedClause: aiResult.matchedClause });
  });

  app.post('/api/complaints/:id/assign', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role === 'guest' || user.role === 'readOnly') {
      res.status(403).json({ error: 'PERMISSION_DENIED' });
      return;
    }
    const complaint = db.complaints.find((c) => c.id === req.params.id);
    if (!complaint) {
      res.status(404).json({ error: 'COMPLAINT_NOT_FOUND' });
      return;
    }
    const vendor = db.vendors.find((v) => v.id === req.body.vendorId) || db.vendors[0];
    complaint.status = 'assigned';
    complaint.assignedVendor = vendor.name.ko;

    const workOrder: WorkOrder = {
      id: `wo-${Date.now()}`,
      complaintId: complaint.id,
      buildingName: complaint.buildingName,
      unitNumber: complaint.unitNumber,
      assigneeName: req.body.assigneeName || '오성민 시설관리자',
      vendorName: vendor.name.ko,
      summary: complaint.title,
      status: 'assigned',
      scheduledDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    };
    db.workOrders.unshift(workOrder);
    saveDb(db);
    res.json({ complaint, workOrder });
  });

  app.post('/api/work-orders/:id/complete', requireAuth, (req, res) => {
    const wo = db.workOrders.find((w) => w.id === req.params.id);
    if (!wo) {
      res.status(404).json({ error: 'WORK_ORDER_NOT_FOUND' });
      return;
    }
    wo.status = 'completed';
    wo.completionNote = String(req.body.note || '현장 점검 및 부품 교체 완료');
    const cmp = db.complaints.find((c) => c.id === wo.complaintId);
    if (cmp) cmp.status = 'completed';
    saveDb(db);
    res.json({ workOrder: wo });
  });

  // RAG Search & Indexing
  app.post('/api/knowledge/search', requireAuth, (req, res) => {
    const q = String(req.body.query || '').trim().toLowerCase();
    if (!q) {
      res.json({ results: db.knowledgeDocs });
      return;
    }
    const results = db.knowledgeDocs.filter((doc) => {
      const hay = `${doc.title.ko} ${doc.title.en} ${doc.title.zh} ${doc.title.ja} ${doc.excerpt.ko} ${doc.excerpt.en} ${doc.excerpt.zh} ${doc.excerpt.ja}`.toLowerCase();
      return hay.includes(q) || q.split(/\s+/).some((tok) => tok.length > 1 && hay.includes(tok));
    });
    res.json({ results: results.length > 0 ? results : db.knowledgeDocs });
  });

  app.post('/api/knowledge/index', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role !== 'superAdmin' && user.role !== 'repAdmin' && user.role !== 'buildingManager') {
      res.status(403).json({ error: 'ADMIN_ROLE_REQUIRED' });
      return;
    }
    const { title, excerpt, docType = 'manual' } = req.body;
    if (!title || !excerpt) {
      res.status(400).json({ error: 'MISSING_RAG_DOC_FIELDS' });
      return;
    }
    const doc: KnowledgeDoc = {
      id: `rag-${Date.now()}`,
      title: { ko: title, en: title, zh: title, ja: title },
      docType,
      buildingScope: 'ALL-250-UNITS',
      chunksCount: Math.max(4, Math.ceil(String(excerpt).length / 45)),
      indexedAt: new Date().toISOString().slice(0, 10),
      excerpt: { ko: excerpt, en: excerpt, zh: excerpt, ja: excerpt },
    };
    db.knowledgeDocs.unshift(doc);
    saveDb(db);
    res.status(201).json(doc);
  });

  // Translation helper (free-tier gemini-4-hydrogen + deterministic fallback)
  app.post('/api/ai/translate', async (req, res) => {
    const { text = '', targetLang = 'ko' } = req.body as { text?: string; targetLang?: Language };
    if (!text.trim()) {
      res.json({ translatedText: '' });
      return;
    }
    const ai = getGeminiClient();
    if (ai) {
      try {
        const langMap: Record<Language, string> = {
          ko: 'Korean',
          en: 'English',
          zh: 'Simplified Chinese',
          ja: 'Japanese',
        };
        const resp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Translate cleanly to ${langMap[targetLang] || 'Korean'}. Return only the translated sentence without quotes or markdown:\n${text}`,
        });
        const out = (resp.text || '').trim();
        if (out) {
          res.json({ translatedText: out });
          return;
        }
      } catch (err) {
        console.warn('Gemini translate fallback:', err);
      }
    }
    res.json({ translatedText: deterministicTranslate(text, targetLang) });
  });

  // ChatBot persistent endpoints (accessible on login screen & main app!)
  app.get('/api/chat/messages', (_req, res) => {
    res.json({ messages: db.chatMessages });
  });

  app.post('/api/chat/messages', async (req, res) => {
    const {
      senderId = 'visitor',
      senderName = 'Guest',
      senderRole = 'user',
      text = '',
      targetLang = 'ko',
      attachment,
    } = req.body as {
      senderId?: string;
      senderName?: string;
      senderRole?: 'user' | 'admin' | 'ai';
      text?: string;
      targetLang?: Language;
      attachment?: ChatMessage['attachment'];
    };

    if (!text.trim() && !attachment) {
      res.status(400).json({ error: 'EMPTY_MESSAGE' });
      return;
    }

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

    // Upgrade translation with Gemini free tier when available
    const ai = getGeminiClient();
    if (ai && text.trim()) {
      try {
        const resp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Translate this property support message into ko, en, zh, ja JSON.\nMessage: ${text}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                ko: { type: Type.STRING },
                en: { type: Type.STRING },
                zh: { type: Type.STRING },
                ja: { type: Type.STRING },
              },
            },
          },
        });
        const parsed = JSON.parse((resp.text || '{}').trim());
        msg.translatedText = { ...msg.translatedText, ...parsed };
      } catch {
        // Keep deterministic translation
      }
    }

    db.chatMessages.push(msg);

    // If sent by user, generate a helpful AI auto-acknowledgment if no admin reply yet in thread burst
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
    res.status(201).json({ message: msg, autoReply, messages: db.chatMessages });
  });

  app.delete('/api/chat/messages', (_req, res) => {
    db.chatMessages = [];
    saveDb(db);
    res.json({ ok: true, messages: [] });
  });

  // Admin RBAC & Invitations (superAdmin only)
  app.post('/api/invitations', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role !== 'superAdmin' && user.role !== 'repAdmin') {
      res.status(403).json({ error: 'SUPER_ADMIN_REQUIRED' });
      return;
    }
    const { email, buildingId, role } = req.body as { email: string; buildingId: string; role: UserRole };
    if (!email || !buildingId || !role) {
      res.status(400).json({ error: 'MISSING_INVITE_FIELDS' });
      return;
    }
    const inv: Invitation = {
      id: `inv-rbac-${Date.now()}`,
      email,
      buildingId,
      role,
      token: `moa-inv-7d-${crypto.randomBytes(4).toString('hex')}`,
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      status: 'pending',
    };
    db.invitations.unshift(inv);
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor: user.displayName,
      action: `7일 초대 링크 발급 (${role})`,
      target: email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    res.status(201).json(inv);
  });

  app.post('/api/invitations/:id/revoke', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role !== 'superAdmin' && user.role !== 'repAdmin') {
      res.status(403).json({ error: 'SUPER_ADMIN_REQUIRED' });
      return;
    }
    const inv = db.invitations.find((i) => i.id === req.params.id);
    if (!inv) {
      res.status(404).json({ error: 'INVITATION_NOT_FOUND' });
      return;
    }
    inv.status = 'revoked';
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor: user.displayName,
      action: '초대/접근권한 즉시 회수',
      target: inv.email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    res.json(inv);
  });

  app.post('/api/admin/users/:id/role', requireAuth, (req, res) => {
    const user = (req as Request & { user: User }).user;
    if (user.role !== 'superAdmin') {
      res.status(403).json({ error: 'SUPER_ADMIN_REQUIRED' });
      return;
    }
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'USER_NOT_FOUND' });
      return;
    }
    const { buildingId, role } = req.body as { buildingId: string; role: UserRole };
    target.buildingPermissions = { ...(target.buildingPermissions || {}), [buildingId]: role };
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      actor: user.displayName,
      action: `건물별 역할 변경 (${buildingId} → ${role})`,
      target: target.email,
      timestamp: new Date().toISOString(),
    });
    saveDb(db);
    res.json(sanitizeUser(target));
  });

  // Vite middleware in dev / static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MOA AI Property Management Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
