import { Language, LocalizedText } from '../types';

export function pickText(value: LocalizedText | string | undefined, lang: Language): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.en || value.ko;
}

export const ROLE_LABELS: Record<string, LocalizedText> = {
  superAdmin: { ko: '최고 관리자', en: 'Super Admin', zh: '最高管理员', ja: '最高管理者' },
  repAdmin: { ko: '대표 관리자', en: 'Executive Admin', zh: '总管理员', ja: '代表管理者' },
  buildingManager: { ko: '건물 관리자', en: 'Building Manager', zh: '楼栋管理员', ja: '建物管理者' },
  staff: { ko: '업무 담당자', en: 'Operations Staff', zh: '业务经办人', ja: '業務担当者' },
  readOnly: { ko: '조회 전용', en: 'Read Only', zh: '只读权限', ja: '閲覧専用' },
  facilityManager: { ko: '시설관리자', en: 'Facility Manager', zh: '设施管理员', ja: '施設管理者' },
  tenant: { ko: '입주민', en: 'Resident', zh: '住户', ja: '入居者' },
  guest: { ko: '게스트 체험', en: 'Guest Preview', zh: '访客体验', ja: 'ゲスト体験' },
};

export const UI_DICT = {
  brandName: {
    ko: 'MOA AI 임대관리',
    en: 'MOA AI Property',
    zh: 'MOA AI 租赁管理',
    ja: 'MOA AI 賃貸管理',
  },
  brandSub: {
    ko: '임대차계약 AI OCR · 수납배분 · 250세대 RAG 민원 에이전트',
    en: 'AI OCR Contracts · Rent Allocation · 250-Unit RAG Complaint Agent',
    zh: '合同 AI OCR · 租金分配 · 250户 RAG 投诉代理',
    ja: '契約AI OCR · 入金配分 · 250世帯RAG苦情エージェント',
  },
  dayMode: { ko: '주간모드', en: 'Day Mode', zh: '日间模式', ja: 'デイモード' },
  nightMode: { ko: '야간모드', en: 'Night Mode', zh: '夜间模式', ja: 'ナイトモード' },
  languageLabel: { ko: '언어 선택', en: 'Language', zh: '选择语言', ja: '言語選択' },
  logout: { ko: '로그아웃', en: 'Logout', zh: '退出登录', ja: 'ログアウト' },

  // Navigation Tabs
  navDashboard: { ko: '통합 대시보드', en: 'Dashboard', zh: '综合看板', ja: '統合ダッシュボード' },
  navBuildings: { ko: '건물·234자치구·커뮤니티', en: 'Buildings & 234 Districts', zh: '楼栋·234行政区·社区', ja: '建物・234自治体・コミュニティ' },
  navOcr: { ko: 'AI OCR 계약관리', en: 'AI OCR Contracts', zh: 'AI OCR 合同管理', ja: 'AI OCR 契約管理' },
  navBilling: { ko: '청구·수납·입금배분', en: 'Billing & Allocation', zh: '账单·收款·分配', ja: '請求・収納・入金配分' },
  navComplaints: { ko: 'AI 민원·RAG·시설', en: 'AI Complaints & RAG', zh: 'AI 投诉·RAG·设施', ja: 'AI苦情・RAG・施設' },
  navAdmin: { ko: '관리자·권한·채팅응대', en: 'Admin & RBAC', zh: '管理后台·权限·客服', ja: '管理・権限・チャット対応' },

  // Login Screen
  loginHeroTitle: {
    ko: '계약부터 수납, AI 민원, 시설보수까지 하나의 통합 플랫폼',
    en: 'Unified AI Operations from Leases to Billing, Complaints & Maintenance',
    zh: '从合同识别、租金收缴到 AI 投诉与设施维修的一体化平台',
    ja: '契約OCRから家賃収納、AI苦情対応、施設修繕までを一元化',
  },
  loginHeroDesc: {
    ko: '대한민국 234개 행정자치구 데이터와 250세대 RAG 지식베이스 기반의 차세대 임대주택 통합관리 솔루션을 지금 바로 시작하세요.',
    en: 'Launch next-generation rental operations powered by 234 Korean administrative districts and a 250-unit RAG knowledge base.',
    zh: '立即启用基于韩国 234 个行政区数据与 250 户 RAG 知识库的新一代智能租赁综合管理平台。',
    ja: '韓国234行政区データと250世帯RAG知識ベースを備えた次世代賃貸住宅統合管理を始めましょう。',
  },
  loginTabMember: { ko: '로그인 / 회원가입', en: 'Sign In / Sign Up', zh: '登录 / 注册', ja: 'ログイン / 新規登録' },
  loginTabAdmin: { ko: '관리자 로그인', en: 'Admin Login', zh: '管理员登录', ja: '管理者ログイン' },
  loginHeading: { ko: '계정 접속 방식 선택', en: 'Choose Sign-In Method', zh: '选择登录方式', ja: 'ログイン方法を選択' },
  loginMemberBtn: { ko: '회원 로그인', en: 'Member Login', zh: '会员登录', ja: '会員ログイン' },
  loginEmailBtn: { ko: '이메일 로그인', en: 'Email Login', zh: '邮箱登录', ja: 'メールログイン' },
  loginRegisterBtn: { ko: '회원가입', en: 'Sign Up', zh: '注册账号', ja: '新規会員登録' },
  loginGuestBtn: { ko: '게스트 체험모드 접속', en: 'Guest Experience Mode', zh: '访客体验模式登录', ja: 'ゲスト体験モードで接続' },
  loginGuestShort: { ko: '게스트 로그인', en: 'Guest Login', zh: '访客登录', ja: 'ゲストログイン' },
  loginGoogle: { ko: 'Google 로그인', en: 'Continue with Google', zh: 'Google 登录', ja: 'Googleでログイン' },
  loginNaver: { ko: '네이버 로그인', en: 'Continue with Naver', zh: 'Naver 登录', ja: 'Naverでログイン' },
  loginKakao: { ko: '카카오 로그인', en: 'Continue with Kakao', zh: 'Kakao 登录', ja: 'Kakaoでログイン' },
  loginTelegram: { ko: 'Telegram 로그인', en: 'Continue with Telegram', zh: 'Telegram 登录', ja: 'Telegramでログイン' },
  loginInstagram: { ko: 'Instagram 로그인', en: 'Continue with Instagram', zh: 'Instagram 登录', ja: 'Instagramでログイン' },
  loginX: { ko: 'X 로그인', en: 'Continue with X', zh: 'X 登录', ja: 'Xでログイン' },
  loginWechat: { ko: '위챗 계정으로 로그인', en: 'Continue with WeChat', zh: '微信账号登录', ja: 'WeChatでログイン' },

  emailLabel: { ko: '이메일 또는 아이디', en: 'Email or Username', zh: '邮箱或用户名', ja: 'メールまたはID' },
  passwordLabel: { ko: '비밀번호', en: 'Password', zh: '密码', ja: 'パスワード' },
  displayNameLabel: { ko: '표시 이름', en: 'Display Name', zh: '显示名称', ja: '表示名' },
  adminIdLabel: { ko: '관리자 아이디', en: 'Admin ID', zh: '管理员账号', ja: '管理者ID' },
  adminPwLabel: { ko: '관리자 비밀번호', en: 'Admin Password', zh: '管理员密码', ja: '管理者パスワード' },
  adminLoginSubmit: { ko: '최고 관리자 접속', en: 'Sign In as Super Admin', zh: '登录最高管理员后台', ja: '最高管理者としてログイン' },
  adminHint: {
    ko: '최고 관리자 전용 로그인 창입니다. 승인된 관리자 계정으로 인증 후 권한·채팅응대 콘솔을 사용할 수 있습니다.',
    en: 'Dedicated Super Admin authentication portal. Sign in to unlock RBAC controls, invites, and live support chat replies.',
    zh: '最高管理员专用登录入口。验证授权账号后即可使用权限管理、邀请签发与实时客服回复控制台。',
    ja: '最高管理者専用の認証窓口です。認証後に建物別権限管理・招待発行・チャット応答コンソールを利用できます。',
  },
  socialConfirmTitle: { ko: '소셜 계정 연동 로그인', en: 'Connected Account Sign-In', zh: '第三方账号授权登录', ja: '外部アカウント連携ログイン' },
  socialConfirmDesc: {
    ko: '사용할 표시 이름과 이메일을 확인한 뒤 즉시 대시보드에 접속합니다.',
    en: 'Confirm your display name and email to enter the workspace immediately.',
    zh: '确认显示名称与邮箱后即可立即进入主控台。',
    ja: '表示名とメールアドレスを確認して、すぐにダッシュボードへ接続します。',
  },
  proceedLogin: { ko: '로그인 완료 및 입장', en: 'Complete Sign-In', zh: '确认登录并进入', ja: 'ログインを完了して入場' },
  cancel: { ko: '취소', en: 'Cancel', zh: '取消', ja: 'キャンセル' },

  // Dashboard KPIs
  kpiBilled: { ko: '이번 달 청구금액', en: 'Monthly Billed', zh: '本月应收总额', ja: '今月の請求金額' },
  kpiCollected: { ko: '수납 완료금액', en: 'Collected Amount', zh: '已收款金额', ja: '収納完了金額' },
  kpiOverdue: { ko: '미수금 잔액', en: 'Outstanding Balance', zh: '未收余额', ja: '未収残高' },
  kpiRate: { ko: '금액 기준 수납률', en: 'Collection Rate', zh: '金额收缴率', ja: '金額ベース収納率' },
  unitCountSuffix: { ko: '세대', en: 'Units', zh: '户', ja: '世帯' },
  statusPaid: { ko: '완납', en: 'Paid', zh: '已缴清', ja: '完納' },
  statusPartial: { ko: '부분납', en: 'Partial', zh: '部分缴纳', ja: '一部入金' },
  statusUnpaid: { ko: '미납', en: 'Unpaid', zh: '未缴', ja: '未納' },
  statusOverdue: { ko: '연체', en: 'Overdue', zh: '逾期', ja: '滞納' },
  monthlyChartTitle: { ko: '월별 청구 및 수납 추이 (250세대 포트폴리오)', en: 'Monthly Billing vs. Collection Trend (250 Units)', zh: '月度应收与实收趋势（250户）', ja: '月別請求・収納推移（250世帯）' },
  chartBilled: { ko: '청구', en: 'Billed', zh: '应收', ja: '請求' },
  chartCollected: { ko: '수납', en: 'Collected', zh: '实收', ja: '収納' },
  quickActions: { ko: '핵심 업무 바로가기', en: 'Quick Operations', zh: '核心业务快捷入口', ja: '主要業務クイック操作' },
  currencyWon: { ko: '원', en: 'KRW', zh: '韩元', ja: 'ウォン' },

  // 234 Districts & Community
  selectProvince: { ko: '시/도 선택 (17곳)', en: 'Select Province/City (17)', zh: '选择省/直辖市 (17)', ja: '市・道を選択 (17)' },
  selectDistrict: { ko: '행정자치구 선택 (234곳)', en: 'Select District (234)', zh: '选择行政区 (234)', ja: '行政区を選択 (234)' },
  allProvinces: { ko: '전체 시/도', en: 'All Provinces/Cities', zh: '全部省/市', ja: 'すべての市・道' },
  allDistricts: { ko: '전체 234개 자치구', en: 'All 234 Districts', zh: '全部 234 个行政区', ja: '全234行政区' },
  districtCountLabel: { ko: '표시된 행정자치구', en: 'Displayed Districts', zh: '已显示行政区', ja: '表示中の行政区' },
  searchPlaceholder: { ko: '건물명, 자치구, 게시글 검색...', en: 'Search buildings, districts, posts...', zh: '搜索楼栋、行政区或帖子...', ja: '建物・行政区・投稿を検索...' },
  addBuilding: { ko: '신규 건물 등록', en: 'Add Building', zh: '新增楼栋', ja: '新規建物登録' },
  addPost: { ko: '커뮤니티 글 작성', en: 'New Community Post', zh: '发布社区帖子', ja: 'コミュニティ投稿作成' },
  btnInquiry: { ko: '문의하기', en: 'Inquiry', zh: '咨询', ja: '問い合わせ' },
  btnCall: { ko: '전화걸기', en: 'Call', zh: '拨打电话', ja: '電話をかける' },
  occupancyLabel: { ko: '입주 현황', en: 'Occupancy', zh: '入住率', ja: '入居状況' },

  // OCR Section
  ocrTitle: { ko: 'AI OCR 임대차계약서 분석 및 원문 검수', en: 'AI OCR Lease Extraction & Original Review', zh: 'AI OCR 租赁合同识别与原文核验', ja: 'AI OCR 賃貸借契約解析・原本検収' },
  ocrUploadLabel: { ko: '계약서 파일 업로드 (PDF, JPG, PNG · 최대 20MB)', en: 'Upload Lease File (PDF, JPG, PNG · Max 20MB)', zh: '上传合同文件 (PDF, JPG, PNG · 最大 20MB)', ja: '契約書アップロード (PDF, JPG, PNG · 最大20MB)' },
  ocrPasteLabel: { ko: '또는 계약서 원문 텍스트 입력/수정', en: 'Or Paste / Edit Raw Contract Text', zh: '或输入/编辑合同原文内容', ja: 'または契約書原本テキストを入力・編集' },
  ocrAnalyzeBtn: { ko: 'AI OCR 자동 분석 실행', en: 'Run AI OCR Extraction', zh: '执行 AI OCR 自动识别', ja: 'AI OCR 自動解析を実行' },
  ocrConfirmBtn: { ko: '원문 검수 완료 및 계약 확정', en: 'Approve Review & Confirm Contract', zh: '完成核验并确认合同', ja: '原本検収完了・契約確定' },
  ocrConfirmedList: { ko: '확정 및 검수 계약 목록', en: 'Contracts & Review Queue', zh: '已确认及待审合同列表', ja: '確定・検収待ち契約一覧' },

  // Billing & Allocation
  allocTitle: { ko: '실시간 입금배분 시뮬레이션 및 실제 수납 등록', en: 'Live Payment Allocation Engine & Ledger Registration', zh: '实时入账分配模拟与正式收款登记', ja: 'リアルタイム入金配分・正式収納登録' },
  allocRentLabel: { ko: '월 임대료 (원)', en: 'Monthly Rent (KRW)', zh: '月租金 (韩元)', ja: '月額家賃 (ウォン)' },
  allocFeeLabel: { ko: '관리비 (원)', en: 'Maintenance Fee (KRW)', zh: '管理费 (韩元)', ja: '管理費 (ウォン)' },
  allocPaidLabel: { ko: '실제 입금액 (원)', en: 'Actual Payment (KRW)', zh: '实际付款金额 (韩元)', ja: '実際の入金額 (ウォン)' },
  allocTargetInvoice: { ko: '적용할 청구서 선택', en: 'Target Monthly Invoice', zh: '选择对应月度账单', ja: '適用対象の請求書を選択' },
  allocSubmitBtn: { ko: '배분 확정 및 수납 장부 저장', en: 'Commit Allocation to Ledger', zh: '确认分配并写入账簿', ja: '配分確定・収納台帳に保存' },
  generateInvoicesBtn: { ko: '확정 계약 기반 이번 달 청구 일괄 생성', en: 'Generate Monthly Invoices from Confirmed Leases', zh: '基于已确认合同批量生成本月账单', ja: '確定契約から今月の請求を一括生成' },

  // AI Complaint & RAG & Vendors
  complaintTitle: { ko: 'LLM · RAG 기반 AI 민원 에이전트 및 보수업체 관제', en: 'LLM · RAG AI Complaint Agent & Vendor Dispatch', zh: 'LLM · RAG 智能投诉代理与维修调度', ja: 'LLM・RAG AI苦情エージェント・業者手配' },
  complaintInputPlaceholder: { ko: '예: 화장실 세면대 아래에서 물을 틀 때마다 물이 새요...', en: 'e.g., Water leaks under the bathroom sink whenever the faucet runs...', zh: '例：卫生间洗手盆下方每次开水都会漏水...', ja: '例：洗面台の下から水を流すたびに水漏れします...' },
  complaintSubmitBtn: { ko: 'AI 민원 분석 및 역질문 실행', en: 'Analyze Complaint with AI Agent', zh: '提交 AI 代理分析并反问', ja: 'AIエージェントで分析・逆質問' },
  ragSearchPlaceholder: { ko: '250세대 규약·계약·매뉴얼 RAG 검색 (예: 누수 비용 부담, 야간 소음)', en: 'Search 250-unit RAG knowledge (e.g., leak responsibility, noise rules)', zh: '检索 250 户 RAG 知识库（例：漏水费用承担、夜间噪音）', ja: '250世帯RAG知識検索（例：水漏れ負担、騒音規約）' },
  ragSearchBtn: { ko: '근거 조항 검색', en: 'Search Clauses', zh: '检索依据条款', ja: '根拠条項を検索' },
  vendorSectionTitle: { ko: '검증된 협력 보수업체 (실데이터 · 가짜 URL 차단)', en: 'Verified Repair Contractors (Live Registry)', zh: '认证合作维修商（真实数据源）', ja: '認証済み協力修繕業者（実データ）' },
  assignWorkOrder: { ko: '시설관리자 업무 배정', en: 'Dispatch Work Order', zh: '派发维修工单', ja: '施設管理者へ作業割当' },
  completeWorkOrder: { ko: '현장 조치 완료', en: 'Mark Completed', zh: '标记处理完成', ja: '現場措置完了' },

  // ChatBot & Call UI
  chatTitle: { ko: 'MOA 실시간 통역·관리자 상담', en: 'MOA Live Translate & Support', zh: 'MOA 实时翻译·客服咨询', ja: 'MOA リアルタイム翻訳・相談' },
  chatWelcome: {
    ko: '안녕하세요! MOA 통합 임대관리 실시간 다국어 상담창입니다. 문의하실 내용이나 사진·파일·30초 음성을 보내주시면 자동 번역과 함께 담당 관리자가 응답합니다.',
    en: 'Welcome to MOA Property Support! Send text, photos, files, or a 30-second voice message. Auto-translation and admin consultation are ready.',
    zh: '您好！欢迎使用 MOA 智能租赁多语言客服中心。发送文字、图片、文件或最长 30 秒语音，系统将自动翻译并由管理员为您解答。',
    ja: 'こんにちは！MOA賃貸管理の多言語サポート窓口です。テキスト・写真・ファイル・30秒音声を送信すると自動翻訳付きで管理者が対応いたします。',
  },
  chatPlaceholder: { ko: '메시지를 입력하세요 (자동 번역 지원)...', en: 'Type a message (auto-translate ready)...', zh: '输入消息（支持自动翻译）...', ja: 'メッセージを入力（自動翻訳対応）...' },
  chatAutoTranslate: { ko: '자동번역 ON', en: 'Auto-Translate ON', zh: '自动翻译已开启', ja: '自動翻訳 ON' },
  chatTranslateOff: { ko: '원문보기', en: 'Original Only', zh: '仅看原文', ja: '原文のみ' },
  chatClearConfirm: { ko: '대화 기록 전체 삭제', en: 'Clear chat history', zh: '清空聊天记录', ja: 'チャット履歴を削除' },
  chatVoiceCall: { ko: '음성 채팅', en: 'Voice Call', zh: '语音通话', ja: '音声通話' },
  chatVideoCall: { ko: '영상 채팅', en: 'Video Call', zh: '视频通话', ja: 'ビデオ通話' },
  chatPhotoSend: { ko: '사진 전송', en: 'Photo', zh: '发送图片', ja: '写真送信' },
  chatFileSend: { ko: '파일 전송', en: 'File', zh: '发送文件', ja: 'ファイル送信' },
  chatRecord30s: { ko: '30초 음성 녹음', en: '30s Voice Rec', zh: '30秒录音', ja: '30秒録音' },
  chatRecordingStop: { ko: '녹음 중지 및 전송', en: 'Stop & Send', zh: '停止并发送', ja: '停止して送信' },
  chatAdminConsult: { ko: '관리자 상담', en: 'Admin Desk', zh: '管理员咨询', ja: '管理者相談' },
  callConnecting: { ko: 'WebRTC 음성 연결 중...', en: 'WebRTC Voice Connected', zh: 'WebRTC 语音通话中', ja: 'WebRTC 音声通話中' },
  callVideoActive: { ko: 'WebRTC 영상 통화 중', en: 'WebRTC Video Call Active', zh: 'WebRTC 视频通话中', ja: 'WebRTC ビデオ通話中' },
  callMute: { ko: '마이크 음소거', en: 'Mute Mic', zh: '麦克风静音', ja: 'マイクミュート' },
  callUnmute: { ko: '마이크 켜기', en: 'Unmute Mic', zh: '开启麦克风', ja: 'マイクON' },
  callSpeaker: { ko: '스피커', en: 'Speaker', zh: '扬声器', ja: 'スピーカー' },
  callEnd: { ko: '통화 종료', en: 'End Call', zh: '挂断通话', ja: '通話終了' },

  // FAQ 30
  faqTitle: { ko: '자주 묻는 질문 (FAQ 30선)', en: 'Frequently Asked Questions (30)', zh: '常见问题解答 (30条)', ja: 'よくある質問 (FAQ 30選)' },
  faqSubtitle: { ko: '질문을 클릭하면 상세 답변이 펼쳐집니다', en: 'Click any question to expand the answer', zh: '点击问题即可展开详细解答', ja: '質問をクリックすると回答が表示されます' },
  faqSearchPlaceholder: { ko: 'FAQ 질문 검색...', en: 'Search 30 FAQs...', zh: '搜索常见问题...', ja: 'FAQを検索...' },

  // Admin Console
  adminRbacTitle: { ko: '건물별 역할(RBAC) 및 7일 초대 링크 관리', en: 'Per-Building RBAC & 7-Day Invitations', zh: '分楼栋角色权限与 7 天邀请链接管理', ja: '建物別RBAC権限・7日間招待リンク管理' },
  adminChatTitle: { ko: '실시간 사용자 채팅 상담 답변 콘솔', en: 'Live Support Chat Reply Desk', zh: '实时用户聊天回复控制台', ja: 'リアルタイムチャット応答コンソール' },
  adminReplyPlaceholder: { ko: '사용자에게 보낼 관리자 답변 입력...', en: 'Write admin reply to user...', zh: '输入管理员回复内容...', ja: 'ユーザーへの管理者返信を入力...' },
  adminReplyBtn: { ko: '답변 전송', en: 'Send Reply', zh: '发送回复', ja: '返信を送信' },
  inviteBtn: { ko: '초대 링크 발급 (7일)', en: 'Issue 7-Day Invite', zh: '生成 7 天邀请链接', ja: '7日間招待リンク発行' },
  revokeBtn: { ko: '권한 회수', en: 'Revoke', zh: '撤销权限', ja: '権限剥奪' },
  auditLogTitle: { ko: '보안 감사 및 변경 이력', en: 'Security Audit Trail', zh: '安全审计与变更日志', ja: 'セキュリティ監査ログ' },
} as const;
