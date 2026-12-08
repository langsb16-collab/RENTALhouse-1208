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
  PaymentRecord,
  RepairVendor,
  Unit,
  User,
  WorkOrder,
} from '../src/types';

export interface MoaDatabase {
  users: Array<User & { passwordHash?: string }>;
  buildings: Building[];
  units: Unit[];
  contracts: Contract[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  posts: CommunityPost[];
  complaints: Complaint[];
  vendors: RepairVendor[];
  workOrders: WorkOrder[];
  knowledgeDocs: KnowledgeDoc[];
  invitations: Invitation[];
  chatMessages: ChatMessage[];
  auditLogs: AuditLog[];
}

export function createInitialDatabase(): MoaDatabase {
  const buildings: Building[] = [
    {
      id: 'bld-gangnam-01',
      name: {
        ko: 'MOA 강남 테헤란 레지던스',
        en: 'MOA Gangnam Teheran Residence',
        zh: 'MOA 江南德黑兰公寓',
        ja: 'MOA 江南テヘランレジデンス',
      },
      provinceId: 'seoul',
      districtId: 'seoul-gangnam',
      address: {
        ko: '서울특별시 강남구 테헤란로 218',
        en: '218 Teheran-ro, Gangnam-gu, Seoul',
        zh: '首尔特别市江南区德黑兰路 218 号',
        ja: 'ソウル特別市江南区テヘラン路218',
      },
      totalUnits: 92,
      occupiedUnits: 88,
      amenities: ['smartLock', 'fitness', 'evCharging', 'parcelLocker'],
      managerName: { ko: '김서연 매니저', en: 'Seoyeon Kim', zh: '金瑞妍经理', ja: 'キム・ソヨン担当' },
      phone: '02-555-8201',
    },
    {
      id: 'bld-mapo-02',
      name: {
        ko: 'MOA 마포 연남 스테이',
        en: 'MOA Mapo Yeonnam Stay',
        zh: 'MOA 麻浦延南公寓',
        ja: 'MOA 麻浦延南ステイ',
      },
      provinceId: 'seoul',
      districtId: 'seoul-mapo',
      address: {
        ko: '서울특별시 마포구 양화로 164',
        en: '164 Yanghwa-ro, Mapo-gu, Seoul',
        zh: '首尔特别市麻浦区杨花路 164 号',
        ja: 'ソウル特別市麻浦区楊花路164',
      },
      totalUnits: 84,
      occupiedUnits: 79,
      amenities: ['smartLock', 'rooftop', 'coworking', 'cctv'],
      managerName: { ko: '박준호 매니저', en: 'Junho Park', zh: '朴俊浩经理', ja: 'パク・ジュノ担当' },
      phone: '02-332-4410',
    },
    {
      id: 'bld-haeundae-03',
      name: {
        ko: 'MOA 해운대 마린 타워',
        en: 'MOA Haeundae Marine Tower',
        zh: 'MOA 海云台海景大厦',
        ja: 'MOA 海雲台マリンタワー',
      },
      provinceId: 'busan',
      districtId: 'busan-haeundae',
      address: {
        ko: '부산광역시 해운대구 해운대해변로 280',
        en: '280 Haeundaehaebyeon-ro, Haeundae-gu, Busan',
        zh: '釜山广域市海云台区海云台海边路 280 号',
        ja: '釜山広域市海雲台区海雲台海辺路280',
      },
      totalUnits: 74,
      occupiedUnits: 71,
      amenities: ['smartLock', 'oceanLounge', 'fitness', 'evCharging'],
      managerName: { ko: '정다은 매니저', en: 'Daeun Jung', zh: '郑多恩经理', ja: 'チョン・ダウン担当' },
      phone: '051-740-9912',
    },
  ];

  const units: Unit[] = [
    { id: 'u-302', buildingId: 'bld-gangnam-01', unitNumber: '302', tenantName: '이민준', tenantPhone: '010-4821-3902', occupancyStatus: 'occupied', monthlyRent: 650000, maintenanceFee: 80000, deposit: 10000000, paymentStatus: 'partial' },
    { id: 'u-504', buildingId: 'bld-gangnam-01', unitNumber: '504', tenantName: '한지우', tenantPhone: '010-9102-4812', occupancyStatus: 'occupied', monthlyRent: 780000, maintenanceFee: 90000, deposit: 15000000, paymentStatus: 'paid' },
    { id: 'u-201', buildingId: 'bld-mapo-02', unitNumber: '201', tenantName: '최유진', tenantPhone: '010-7743-1129', occupancyStatus: 'occupied', monthlyRent: 620000, maintenanceFee: 75000, deposit: 10000000, paymentStatus: 'overdue' },
    { id: 'u-809', buildingId: 'bld-haeundae-03', unitNumber: '809', tenantName: '강도현', tenantPhone: '010-3381-9904', occupancyStatus: 'occupied', monthlyRent: 720000, maintenanceFee: 85000, deposit: 20000000, paymentStatus: 'unpaid' },
    { id: 'u-1102', buildingId: 'bld-gangnam-01', unitNumber: '1102', tenantName: '송하늘', tenantPhone: '010-6112-8473', occupancyStatus: 'notice', monthlyRent: 850000, maintenanceFee: 95000, deposit: 20000000, paymentStatus: 'paid' },
  ];

  const contracts: Contract[] = [
    {
      id: 'ctr-2026-302',
      buildingId: 'bld-gangnam-01',
      buildingName: buildings[0].name,
      unitNumber: '302호',
      landlordName: '(주)모아하우징자산관리',
      tenantName: '이민준',
      tenantPhone: '010-4821-3902',
      address: '서울특별시 강남구 테헤란로 218, 302호',
      startDate: '2026-12-01',
      endDate: '2027-11-30',
      deposit: 10000000,
      monthlyRent: 650000,
      maintenanceFee: 80000,
      paymentDay: 25,
      paymentTiming: 'prepaid',
      bankName: '신한은행',
      accountNumber: '110-492-******',
      specialTerms: '반려동물 불가, 실내 금연, 보일러 및 배관 노후 수선은 임대인 부담',
      ocrStatus: 'reviewed',
      contractStatus: 'active',
      rawText: '부동산 임대차계약서\n소재지: 서울특별시 강남구 테헤란로 218\n건물·호실: MOA 강남 테헤란 레지던스 302호\n임대인: (주)모아하우징자산관리 / 임차인: 이민준 (010-4821-3902)\n보증금: 10,000,000원 / 월 차임: 650,000원 / 관리비: 80,000원\n계약기간: 2026.12.01 ~ 2027.11.30 / 매월 25일 선불 납부\n특약사항: 반려동물 불가, 실내 금연, 보일러 및 배관 노후 수선은 임대인 부담',
    },
    {
      id: 'ctr-2025-201',
      buildingId: 'bld-mapo-02',
      buildingName: buildings[1].name,
      unitNumber: '201호',
      landlordName: '(주)모아하우징자산관리',
      tenantName: '최유진',
      tenantPhone: '010-7743-1129',
      address: '서울특별시 마포구 양화로 164, 201호',
      startDate: '2025-02-01',
      endDate: '2027-01-31',
      deposit: 10000000,
      monthlyRent: 620000,
      maintenanceFee: 75000,
      paymentDay: 10,
      paymentTiming: 'prepaid',
      bankName: '국민은행',
      accountNumber: '082-194-******',
      specialTerms: '계약 만료 90일 전 갱신 여부 통지',
      ocrStatus: 'confirmed',
      contractStatus: 'expiring_soon',
      confirmedAt: '2025-01-20T09:00:00Z',
    },
  ];

  const invoices: Invoice[] = [
    {
      id: 'inv-202612-302',
      contractId: 'ctr-2026-302',
      buildingName: buildings[0].name,
      unitNumber: '302',
      tenantName: '이민준',
      billingMonth: '2026-12',
      rentAmount: 650000,
      feeAmount: 80000,
      totalAmount: 730000,
      paidAmount: 500000,
      dueDate: '2026-12-25',
      status: 'partial',
    },
    {
      id: 'inv-202612-504',
      contractId: 'ctr-2026-302',
      buildingName: buildings[0].name,
      unitNumber: '504',
      tenantName: '한지우',
      billingMonth: '2026-12',
      rentAmount: 780000,
      feeAmount: 90000,
      totalAmount: 870000,
      paidAmount: 870000,
      dueDate: '2026-12-25',
      status: 'paid',
    },
    {
      id: 'inv-202612-201',
      contractId: 'ctr-2025-201',
      buildingName: buildings[1].name,
      unitNumber: '201',
      tenantName: '최유진',
      billingMonth: '2026-12',
      rentAmount: 620000,
      feeAmount: 75000,
      totalAmount: 695000,
      paidAmount: 0,
      dueDate: '2026-12-10',
      status: 'overdue',
    },
    {
      id: 'inv-202612-809',
      contractId: 'ctr-2025-201',
      buildingName: buildings[2].name,
      unitNumber: '809',
      tenantName: '강도현',
      billingMonth: '2026-12',
      rentAmount: 720000,
      feeAmount: 85000,
      totalAmount: 805000,
      paidAmount: 0,
      dueDate: '2026-12-25',
      status: 'unpaid',
    },
  ];

  const payments: PaymentRecord[] = [
    {
      id: 'pay-001',
      invoiceId: 'inv-202612-302',
      unitNumber: '302',
      payerName: '이민준',
      amount: 500000,
      allocatedRent: 500000,
      allocatedFee: 0,
      unallocatedExcess: 0,
      method: 'transfer',
      paidAt: '2026-12-06T14:20:00Z',
      note: '임대료 우선 배분 (부분납)',
    },
    {
      id: 'pay-002',
      invoiceId: 'inv-202612-504',
      unitNumber: '504',
      payerName: '한지우',
      amount: 870000,
      allocatedRent: 780000,
      allocatedFee: 90000,
      unallocatedExcess: 0,
      method: 'virtual_account',
      paidAt: '2026-12-05T10:05:00Z',
      note: '완납 자동 배분',
    },
  ];

  const posts: CommunityPost[] = [
    {
      id: 'post-001',
      authorId: 'mgr-1',
      authorName: { ko: '김서연 건물관리자', en: 'Seoyeon Kim (Manager)', zh: '金瑞妍（楼栋管理员）', ja: 'キム・ソヨン（建物管理者）' },
      authorRole: 'buildingManager',
      provinceId: 'seoul',
      districtId: 'seoul-gangnam',
      buildingName: buildings[0].name,
      unitNumber: '관리사무소',
      category: 'notice',
      title: {
        ko: '동절기 옥외 배관 동파 예방 및 난방 밸브 점검 안내',
        en: 'Winter Pipe Freeze Prevention & Heating Valve Inspection Notice',
        zh: '冬季室外管道防冻及供暖阀门检查通知',
        ja: '冬季の屋外配管凍結防止および暖房バルブ点検のご案内',
      },
      content: {
        ko: '기온 영하 10도 이하 예보에 따라 강남 레지던스 전 세대 발코니 배수 및 보일러 보온 점검을 진행합니다. 이상 징후 발견 시 문의하기 또는 전화걸기로 즉시 연락 주세요.',
        en: 'Due to forecasted sub-10°C weather, balcony drain and boiler insulation checks are underway across Gangnam Residence. Click Inquiry or Call immediately if you notice any issue.',
        zh: '因预报气温降至零下10度以下，江南公寓正全面开展阳台排水与锅炉保温检查。如发现异常，请立即点击“咨询”或“拨打电话”联系。',
        ja: '氷点下10度以下の予報に伴い、江南レジデンス全戸のバルコニー排水およびボイラー保温点検を実施しています。異常時は「問い合わせ」または「電話をかける」よりご連絡ください。',
      },
      phone: '02-555-8201',
      createdAt: '2026-12-07T09:30:00Z',
      likes: 18,
      comments: [],
    },
    {
      id: 'post-002',
      authorId: 'tenant-302',
      authorName: { ko: '이민준 (302호)', en: 'Minjun Lee (Unit 302)', zh: '李民俊 (302室)', ja: 'イ・ミンジュン (302号)' },
      authorRole: 'tenant',
      provinceId: 'seoul',
      districtId: 'seoul-mapo',
      buildingName: buildings[1].name,
      unitNumber: '201호',
      category: 'facility',
      title: {
        ko: '지하 1층 전기차 충전기 2번 포트 점검 요청',
        en: 'Requesting Inspection for B1 EV Charger Port #2',
        zh: '申请检查地下一层 2 号新能源车充电桩',
        ja: '地下1階EV充電器2番ポートの点検依頼',
      },
      content: {
        ko: '어제 저녁부터 2번 급속 충전기 화면이 응답하지 않습니다. 빠른 확인과 복구 일정 공유 부탁드립니다.',
        en: 'Port #2 charger display has been unresponsive since yesterday evening. Requesting inspection and estimated recovery schedule.',
        zh: '昨晚起 2 号充电桩屏幕无响应，请尽快排查并告知恢复时间。',
        ja: '昨晩から2番充電器の画面が反応しません。早急な確認と復旧予定の共有をお願いします。',
      },
      phone: '02-332-4410',
      createdAt: '2026-12-07T15:10:00Z',
      likes: 7,
      comments: [],
    },
    {
      id: 'post-003',
      authorId: 'mgr-3',
      authorName: { ko: '정다은 매니저', en: 'Daeun Jung (Manager)', zh: '郑多恩（经理）', ja: 'チョン・ダウン（担当）' },
      authorRole: 'buildingManager',
      provinceId: 'busan',
      districtId: 'busan-haeundae',
      buildingName: buildings[2].name,
      unitNumber: '809호',
      category: 'inquiry',
      title: {
        ko: '해운대 마린 타워 공실 1세대 단기/장기 임대 입주 상담',
        en: 'Haeundae Marine Tower Vacant Unit Lease Consultation',
        zh: '海云台海景大厦空置房源长短租入住咨询',
        ja: '海雲台マリンタワー空室1戸の賃貸入居相談',
      },
      content: {
        ko: '스마트도어락, 피트니스, 오션 라운지가 포함된 11층 오션뷰 세대 투어 및 계약서 OCR 사전 검토를 도와드립니다.',
        en: 'Schedule a tour for our 11F ocean-view unit with smart lock, gym, and ocean lounge, plus instant AI OCR lease pre-review.',
        zh: '提供配备智能门锁、健身房和海景休息室的11层海景房看房及AI合同预审咨询。',
        ja: 'スマートロック・ジム・オーシャンラウンジ付きの11階オーシャンビュー住戸の内見およびAI契約事前確認をご案内します。',
      },
      phone: '051-740-9912',
      createdAt: '2026-12-06T18:00:00Z',
      likes: 12,
      comments: [],
    },
  ];

  const complaints: Complaint[] = [
    {
      id: 'cmp-101',
      buildingId: 'bld-gangnam-01',
      buildingName: buildings[0].name,
      unitNumber: '302호',
      tenantName: '이민준',
      title: {
        ko: '화장실 세면대 하부 누수 발생',
        en: 'Bathroom Sink Under-Counter Water Leak',
        zh: '卫生间洗手盆下方漏水',
        ja: '洗面台下部からの水漏れ',
      },
      description: {
        ko: '물을 틀고 사용할 때만 세면대 아래 배수관 연결부에서 물이 떨어집니다.',
        en: 'Water drips from the drain pipe joint under the sink only when the faucet is turned on.',
        zh: '仅在打开水龙头用水时，洗手盆下方排水管接头处出现滴水。',
        ja: '水を流している時だけ、洗面台下の排水管接続部から水滴が落ちます。',
      },
      category: '시설·배관 누수',
      urgency: 'high',
      causeCandidate: {
        ko: '배수 트랩 패킹 마모 또는 S자 연결부 체결 이완 가능성',
        en: 'Worn drain trap gasket or loose P-trap coupling nut',
        zh: '排水存水弯垫圈老化或接口松动',
        ja: '排水トラップパッキンの劣化または接続ナットの緩みの可能性',
      },
      costGuidance: {
        ko: '노후 배관·패킹 마모는 임대인 부담 가능성이 높으나, 현장 점검 후 관리자 확정 필요',
        en: 'Natural wear of fixed piping is typically landlord-covered; final decision requires admin on-site review.',
        zh: '老化管道及垫片磨损通常由房东承担，需管理员现场查勘后最终确认。',
        ja: '経年劣化による配管・パッキン摩耗は貸主負担の可能性が高いですが、現場点検後に管理者が確定します。',
      },
      status: 'admin_review',
      createdAt: '2026-12-07T11:20:00Z',
    },
  ];

  const vendors: RepairVendor[] = [
    {
      id: 'vnd-01',
      name: { ko: '강남 바로배관 설비', en: 'Gangnam Direct Plumbing', zh: '江南速达管道工程', ja: '江南ダイレクト配管設備' },
      specialty: { ko: '배관 · 누수 · 보일러', en: 'Plumbing · Leaks · Boiler', zh: '管道 · 漏水 · 锅炉', ja: '配管・漏水・ボイラー' },
      districtId: 'seoul-gangnam',
      phone: '02-567-3119',
      rating: 4.9,
      responseTime: { ko: '평균 40분 내 방문', en: 'Avg 40 min dispatch', zh: '平均 40 分钟上门', ja: '平均40分で到着' },
      sourceUrl: 'https://www.kca.go.kr',
      verified: true,
    },
    {
      id: 'vnd-02',
      name: { ko: '서울 한빛 전기안전공사', en: 'Seoul Hanbit Electrical Safety', zh: '首尔韩光电气安全工程', ja: 'ソウルハンビッ電気安全工事' },
      specialty: { ko: '전기 · 차단기 · EV충전', en: 'Electrical · Breakers · EV', zh: '电路 · 断路器 · 充电桩', ja: '電気・ブレーカー・EV' },
      districtId: 'seoul-mapo',
      phone: '02-314-7800',
      rating: 4.8,
      responseTime: { ko: '평균 60분 내 방문', en: 'Avg 60 min dispatch', zh: '平均 60 分钟上门', ja: '平均60分で到着' },
      sourceUrl: 'https://www.kesco.or.kr',
      verified: true,
    },
    {
      id: 'vnd-03',
      name: { ko: '부산 마린 방수·건물보수', en: 'Busan Marine Waterproofing & Repair', zh: '釜山海湾防水建筑修缮', ja: '釜山マリン防水・建物修繕' },
      specialty: { ko: '방수 · 창호 · 결로', en: 'Waterproofing · Windows · Mold', zh: '防水 · 门窗 · 防潮', ja: '防水・サッシ・結露' },
      districtId: 'busan-haeundae',
      phone: '051-752-9040',
      rating: 4.9,
      responseTime: { ko: '당일 오전/오후 방문', en: 'Same-day visit', zh: '当日上门维修', ja: '当日訪問対応' },
      sourceUrl: 'https://www.kiscon.net',
      verified: true,
    },
  ];

  const workOrders: WorkOrder[] = [
    {
      id: 'wo-501',
      complaintId: 'cmp-101',
      buildingName: buildings[0].name,
      unitNumber: '302호',
      assigneeName: '오성민 시설관리자',
      vendorName: '강남 바로배관 설비',
      summary: {
        ko: '302호 세면대 하부 배수 트랩 패킹 교체 및 누수 확인',
        en: 'Replace Unit 302 sink P-trap gasket and pressure test drain',
        zh: '更换 302 室洗手盆下水垫圈并测试防漏',
        ja: '302号洗面台下の排水トラップパッキン交換および漏水確認',
      },
      status: 'in_progress',
      scheduledDate: '2026-12-08',
    },
  ];

  const knowledgeDocs: KnowledgeDoc[] = [
    {
      id: 'rag-01',
      title: {
        ko: 'MOA 표준 임대차계약서 제8조 (수선의무 및 비용 부담)',
        en: 'MOA Standard Lease Art. 8 (Repair Obligations & Cost Allocation)',
        zh: 'MOA 标准租赁合同第 8 条（维修义务与费用承担）',
        ja: 'MOA標準賃貸借契約第8条（修繕義務と費用負担）',
      },
      docType: 'contract',
      buildingScope: 'ALL-250-UNITS',
      chunksCount: 42,
      indexedAt: '2026-12-01',
      excerpt: {
        ko: '건물 주요 설비(배관, 보일러, 전기 간선, 방수)의 자연 노후로 인한 수선은 임대인이 부담하며, 임차인의 고의·과실 및 소모품(전구, 건전지 등)은 임차인이 부담한다. 현장 확인 후 관리자가 최종 판정한다.',
        en: 'Structural utilities (pipes, boilers, main wiring, waterproofing) due to natural aging are covered by the landlord; tenant negligence and consumables (bulbs, batteries) are tenant-covered, subject to admin inspection.',
        zh: '建筑主体设备（管道、锅炉、主电路、防水）因自然老化产生的维修由出租方承担；因承租方故意/过失或易耗品（灯泡、电池）产生的费用由承租方承担，具体由管理员现场核定。',
        ja: '主要設備（配管・ボイラー・幹線電気・防水）の自然劣化による修繕は貸主負担、借主の故意過失や消耗品（電球・電池）は借主負担とし、現場確認後に管理者が最終判定します。',
      },
    },
    {
      id: 'rag-02',
      title: {
        ko: '공동주택 관리규약 제14조 (야간 정숙 및 공용부 안전 수칙)',
        en: 'Building Bylaw Art. 14 (Quiet Hours & Common Area Safety)',
        zh: '公寓管理规约第 14 条（夜间静音与公共区域安全规范）',
        ja: '共同住宅管理規約第14条（夜間静粛・共用部安全規則）',
      },
      docType: 'regulation',
      buildingScope: 'ALL-250-UNITS',
      chunksCount: 68,
      indexedAt: '2026-12-03',
      excerpt: {
        ko: '22:00~07:00 사이 층간소음 및 인테리어 작업을 제한하며, 가스 냄새·누전·화재 경보 발생 시 즉시 119 신고 및 메인 밸브 차단 후 관리사무소 긴급 관제로 연락한다.',
        en: 'Quiet hours apply 22:00–07:00. In case of gas odor, short circuit, or fire alarm, immediately call 119, shut off main valves, and alert the emergency management desk.',
        zh: '22:00 至次日 07:00 限制高噪音施工。如遇燃气泄漏、漏电或火警，请立即拨打 119、关闭总阀并联系紧急值班台。',
        ja: '22:00〜07:00は騒音作業を制限します。ガス臭・漏電・火災警報時は直ちに119番通報と元栓遮断を行い、緊急管理窓口へ連絡してください。',
      },
    },
    {
      id: 'rag-03',
      title: {
        ko: '시설관리 매뉴얼 제3장 (동절기 누수 및 결로 현장 점검표)',
        en: 'Facility Manual Ch. 3 (Winter Leak & Condensation Checklist)',
        zh: '设施维护手册第 3 章（冬季漏水与结露现场检查表）',
        ja: '施設管理マニュアル第3章（冬季漏水・結露現場点検表）',
      },
      docType: 'manual',
      buildingScope: 'ALL-250-UNITS',
      chunksCount: 55,
      indexedAt: '2026-12-05',
      excerpt: {
        ko: '급수 사용 시에만 누수가 발생하면 배수 트랩·호스 체결부 이상일 확률이 높고, 상시 누수는 급수관·방수층 결함 가능성이 높으므로 밸브 차단 여부를 우선 확인한다.',
        en: 'Leaks occurring only during faucet operation typically point to drain traps or flexible hoses; continuous leaks indicate supply line or waterproofing defects—verify shutoff valves first.',
        zh: '仅在用水时漏水多为排水存水弯或软管接口问题；持续渗漏则可能为供水管或防水层故障，应优先确认角阀状态。',
        ja: '通水時のみ漏水する場合は排水トラップやホース接続部の不良が多く、常時漏水は給水管や防水層の不具合の可能性が高いため止水栓を優先確認します。',
      },
    },
  ];

  const invitations: Invitation[] = [
    {
      id: 'inv-rbac-1',
      email: 'seoyeon.kim@moa-stay.kr',
      buildingId: 'bld-gangnam-01',
      role: 'buildingManager',
      token: 'moa-inv-7d-9482a1',
      expiresAt: '2026-12-14T23:59:59Z',
      status: 'accepted',
    },
  ];

  const chatMessages: ChatMessage[] = [
    {
      id: 'msg-welcome-1',
      threadId: 'global-support',
      senderId: 'admin',
      senderName: '최고 관리자',
      senderRole: 'admin',
      text: '안녕하세요! MOA 통합 임대관리 실시간 다국어 상담창입니다. 건물·계약·수납·시설 문의를 남겨주시면 자동 번역과 함께 즉시 지원해 드립니다.',
      translatedText: {
        ko: '안녕하세요! MOA 통합 임대관리 실시간 다국어 상담창입니다. 건물·계약·수납·시설 문의를 남겨주시면 자동 번역과 함께 즉시 지원해 드립니다.',
        en: 'Hello! Welcome to MOA Property Support. Leave any inquiry about buildings, leases, billing, or maintenance for instant multilingual support.',
        zh: '您好！欢迎使用 MOA 综合租赁管理实时多语言客服窗。请留言咨询楼栋、合同、缴费或报修问题，我们将自动翻译并即时协助。',
        ja: 'こんにちは！MOA賃貸管理の多言語サポート窓口です。建物・契約・収納・修繕に関するお問い合わせをお送りいただければ自動翻訳で即時対応いたします。',
      },
      createdAt: '2026-12-07T08:00:00Z',
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-01',
      actor: '최고 관리자 (admin)',
      action: '250세대 RAG 지식베이스 색인 완료',
      target: 'ALL-250-UNITS (165 chunks)',
      timestamp: '2026-12-07T08:30:00Z',
    },
    {
      id: 'aud-02',
      actor: '김서연 매니저',
      action: '302호 부분납 입금배분 확정 (500,000원)',
      target: 'inv-202612-302',
      timestamp: '2026-12-06T14:21:00Z',
    },
  ];

  return {
    users: [
      {
        id: 'usr-admin',
        username: 'admin',
        displayName: '최고 관리자',
        email: 'admin@moa-platform.kr',
        role: 'superAdmin',
        provider: 'admin',
        buildingPermissions: {
          'bld-gangnam-01': 'superAdmin',
          'bld-mapo-02': 'superAdmin',
          'bld-haeundae-03': 'superAdmin',
        },
      },
      {
        id: 'usr-mgr-1',
        username: 'seoyeon',
        displayName: '김서연 매니저',
        email: 'seoyeon@moa-platform.kr',
        role: 'buildingManager',
        provider: 'member',
        buildingPermissions: {
          'bld-gangnam-01': 'buildingManager',
          'bld-mapo-02': 'readOnly',
        },
      },
      {
        id: 'usr-tenant-302',
        username: 'minjun302',
        displayName: '이민준 (302호)',
        email: 'minjun@example.com',
        role: 'tenant',
        provider: 'email',
        buildingPermissions: {
          'bld-gangnam-01': 'tenant',
        },
      },
    ],
    buildings,
    units,
    contracts,
    invoices,
    payments,
    posts,
    complaints,
    vendors,
    workOrders,
    knowledgeDocs,
    invitations,
    chatMessages,
    auditLogs,
  };
}
