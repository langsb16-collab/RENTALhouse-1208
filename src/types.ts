export type Language = 'ko' | 'en' | 'zh' | 'ja';
export type ThemeMode = 'dark' | 'light';

export interface LocalizedText {
  ko: string;
  en: string;
  zh: string;
  ja: string;
}

export type UserRole =
  | 'superAdmin'
  | 'repAdmin'
  | 'buildingManager'
  | 'staff'
  | 'readOnly'
  | 'facilityManager'
  | 'tenant'
  | 'guest';

export type AuthProvider =
  | 'member'
  | 'email'
  | 'google'
  | 'naver'
  | 'kakao'
  | 'telegram'
  | 'instagram'
  | 'x'
  | 'wechat'
  | 'guest'
  | 'admin';

export interface User {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: UserRole;
  provider: AuthProvider;
  avatarUrl?: string;
  buildingPermissions?: Record<string, UserRole>;
}

export interface Province {
  id: string;
  ko: string;
  en: string;
  zh: string;
  ja: string;
}

export interface District {
  id: string;
  provinceId: string;
  ko: string;
  en: string;
  zh: string;
  ja: string;
}

export interface Building {
  id: string;
  name: LocalizedText;
  provinceId: string;
  districtId: string;
  address: LocalizedText;
  totalUnits: number;
  occupiedUnits: number;
  amenities: string[];
  managerName: LocalizedText;
  phone: string;
}

export interface Unit {
  id: string;
  buildingId: string;
  unitNumber: string;
  tenantName: string;
  tenantPhone: string;
  occupancyStatus: 'occupied' | 'vacant' | 'notice';
  monthlyRent: number;
  maintenanceFee: number;
  deposit: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid' | 'overdue';
}

export interface Contract {
  id: string;
  buildingId: string;
  buildingName: LocalizedText;
  unitNumber: string;
  landlordName: string;
  tenantName: string;
  tenantPhone: string;
  address: string;
  startDate: string;
  endDate: string;
  deposit: number;
  monthlyRent: number;
  maintenanceFee: number;
  paymentDay: number;
  paymentTiming: 'prepaid' | 'postpaid';
  bankName: string;
  accountNumber: string;
  specialTerms: string;
  ocrStatus: 'pending' | 'reviewed' | 'confirmed';
  contractStatus: 'active' | 'renewing' | 'expiring_soon' | 'terminated';
  rawText?: string;
  confirmedAt?: string;
}

export interface Invoice {
  id: string;
  contractId: string;
  buildingName: LocalizedText;
  unitNumber: string;
  tenantName: string;
  billingMonth: string;
  rentAmount: number;
  feeAmount: number;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: 'paid' | 'partial' | 'unpaid' | 'overdue';
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  unitNumber: string;
  payerName: string;
  amount: number;
  allocatedRent: number;
  allocatedFee: number;
  unallocatedExcess: number;
  method: 'transfer' | 'virtual_account' | 'card' | 'cash';
  paidAt: string;
  note?: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: LocalizedText;
  authorRole: UserRole;
  provinceId: string;
  districtId: string;
  buildingName: LocalizedText;
  unitNumber: string;
  category: 'notice' | 'inquiry' | 'facility' | 'community';
  title: LocalizedText;
  content: LocalizedText;
  phone: string;
  createdAt: string;
  likes: number;
  comments: Array<{
    id: string;
    author: string;
    text: string;
    createdAt: string;
  }>;
}

export interface Complaint {
  id: string;
  buildingId: string;
  buildingName: LocalizedText;
  unitNumber: string;
  tenantName: string;
  title: LocalizedText;
  description: LocalizedText;
  category: string;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  causeCandidate: LocalizedText;
  costGuidance: LocalizedText;
  status: 'ai_triage' | 'awaiting_info' | 'admin_review' | 'assigned' | 'completed';
  assignedVendor?: string;
  createdAt: string;
}

export interface RepairVendor {
  id: string;
  name: LocalizedText;
  specialty: LocalizedText;
  districtId: string;
  phone: string;
  rating: number;
  responseTime: LocalizedText;
  sourceUrl: string;
  verified: boolean;
}

export interface WorkOrder {
  id: string;
  complaintId: string;
  buildingName: LocalizedText;
  unitNumber: string;
  assigneeName: string;
  vendorName: string;
  summary: LocalizedText;
  status: 'assigned' | 'in_progress' | 'completed';
  scheduledDate: string;
  completionNote?: string;
}

export interface KnowledgeDoc {
  id: string;
  title: LocalizedText;
  docType: 'contract' | 'regulation' | 'manual' | 'law' | 'faq';
  buildingScope: string;
  chunksCount: number;
  indexedAt: string;
  excerpt: LocalizedText;
}

export interface Invitation {
  id: string;
  email: string;
  buildingId: string;
  role: UserRole;
  token: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'revoked';
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: 'user' | 'admin' | 'ai';
  text: string;
  translatedText?: Partial<Record<Language, string>>;
  attachment?: {
    type: 'image' | 'file' | 'audio';
    name: string;
    url: string;
    durationSec?: number;
  };
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface FaqItem {
  id: number;
  category: LocalizedText;
  q: LocalizedText;
  a: LocalizedText;
}
