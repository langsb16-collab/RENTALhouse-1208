# Google AI Studio 소스 작성 주의사항 (무료 API 전용 + 먹통 방지)

> 다른 프로젝트 AI Studio 프롬프트에 그대로 복붙할 수 있는 체크리스트.
> 실제로 겪은 "버튼 먹통" 원인을 그대로 반영함.

---

## 💰 A. 무료 API만 사용 (비용 발생 절대 금지)

**원칙:** 무료 공개 소스 · 무료 모델 · 브라우저 내장 API · 무료 사용량 제공 API를 우선 적용한다.

**금지 사항 (반드시 준수):**
- ❌ 유료 AI 이미지 생성 API 사용 금지
- ❌ 유료 번역 API 사용 금지
- ❌ 유료 얼굴 분석 API 사용 금지
- ❌ 유료 헤어스타일 생성 API 사용 금지
- ❌ 유료 음성 인식 API 사용 금지
- ❌ 유료 구독형 외부 서비스 의존 금지
- ❌ 유료 API 자동 전환 금지
- ❌ 무료 사용량 초과 시 자동 결제 금지
- ❌ 사용자 동의 없는 유료 서비스 연결 금지

**무료 대체 수단 (우선순위):**

| 기능 | 유료(금지) | 무료 대체 |
|---|---|---|
| 번역 | DeepL 유료, Google Translate API | 브라우저 Intl / LibreTranslate 셀프호스팅 / Gemini 무료 티어 |
| 음성 인식 | Whisper 유료, Azure Speech | 브라우저 내장 `SpeechRecognition` (Web Speech API) |
| 음성 합성 | ElevenLabs | 브라우저 내장 `speechSynthesis` |
| 이미지 생성 | DALL·E, Midjourney | 무료 티어만, 없으면 기능 비활성 + 안내 |
| 얼굴/영상 분석 | 유료 Vision API | 브라우저 `face-detection` / MediaPipe(오픈소스, 클라이언트 실행) |
| 데이터/시세 | 유료 데이터벤더 | 공개 무료 엔드포인트(네이버·야후 등) fetch |
| 저장소 | 유료 DB | Cloudflare D1 무료 티어 / 브라우저 localStorage·IndexedDB |

**코드에 반드시 넣을 안전장치:**
```js
// 무료 한도 초과/키 없음 → 에러 대신 기능 비활성 + 안내 (자동 결제·전환 절대 금지)
if (!env.FREE_API_KEY) {
  return { disabled: true, reason: '무료 API 키 미설정 — 기능 비활성화됨' };
}
// 429(한도초과) 받으면 유료 전환하지 말고 사용자에게 안내만
if (res.status === 429) {
  return { error: '무료 사용량을 초과했습니다. 잠시 후 다시 시도해 주세요.' };
}
```
> 결제수단·유료플랜 연결 코드는 **작성 자체를 금지**.
> 유료가 불가피한 기능은 **구현하지 말고 "미지원"으로 표기**.

---

## 🔴 B. 먹통 방지 (Cloudflare 배포 호환)

### 1. 프론트 호출 API = 백엔드 구현 1:1 일치 (먹통 1위 원인)
AI Studio는 프론트만 만들고 `worker.ts`에 API를 안 넣는 경우가 많다.
```bash
# 배포 전 반드시 대조 — 차이 나면 그 버튼은 먹통
diff <(grep -rhoE "/api/[a-z0-9/_-]+" src/|sort -u) \
     <(grep -oE "/api/[a-z0-9/_-]+" worker.ts|sort -u)
```
경로·메서드(GET/POST)·path param 방식까지 정확히 일치시킬 것.
(예: `/api/analyze/005930`(path param) 와 `/api/analyze`(body) 는 서로 다른 것)

### 2. Node.js 모듈 금지 (Worker 런타임)
- ❌ `crypto` `fs` `path` `process.env` `Buffer` `@hono/node-server`
- ✅ 대체:
  - `crypto` → **Web Crypto API** (`crypto.subtle` / `crypto.randomUUID` / `crypto.getRandomValues`)
  - `fs`(파일 저장) → **D1 / KV / R2**
  - `process.env.X` → **worker `env.X`** (함수 인자로 전달)
  - 정적파일 → `env.ASSETS.fetch()` 또는 `_worker.js` + `_routes.json`

### 3. 데이터는 D1/IndexedDB에 영속 저장 (메모리 금지)
`const store = new Map()` 메모리 저장은 재배포·요청마다 소실된다.
- 회원·채팅·로그 등 영속 데이터 → **D1**(서버) 또는 **IndexedDB/localStorage**(클라이언트)
- `wrangler d1 create` → `migrations/*.sql` → **로컬·원격 둘 다** `migrations apply`
- 원격 마이그레이션(`--remote`) 빠뜨리면 배포 후 "no such table" 에러로 전부 먹통

### 4. 모델명·키 검증
- 존재하지 않는 모델명(`gemini-4-...` 등)이 박혀있으면 실제 모델(`gemini-2.5-flash` 등)로 교체
- 키는 코드·프론트(src/)에 넣지 말고 `wrangler pages secret put`으로 주입
- SDK보다 **REST 직접 호출**이 번들이 가볍고 안정적
- 키 없을 때 **에러 대신 fallback**으로 동작하게 (`if (!env.KEY) return fallback`)

### 5. 인증 규약 프론트-백 일치
- 프론트가 `Authorization: Bearer` 헤더를 **보내는 API / 안 보내는 API** 구분
- 백엔드에서 토큰 필수(401)로 막았는데 프론트가 토큰을 안 보내면 그 기능 먹통

### 6. 목업/가짜 금지
- `alert('준비중')`, 빈 `onClick`, `setTimeout` fake loading, 더미 URL/가짜 데이터 → **전부 실제 엔드포인트·실데이터로 교체**
- 외부 데이터 파싱 실패 시 **가짜로 채우지 말고** 해당 항목 제외 + 명확한 에러 메시지

### 7. 빌드/배포 점검
- `_worker.js` 번들 **10MB 이하** 확인 (SDK 많으면 초과)
- `_routes.json`으로 정적자산(`/assets/*`) 제외해 Worker 과호출 방지
- Pages는 `wrangler.toml`에 `pages_build_output_dir` 필수
- **배포 후 반드시 curl 검증**: health → 로그인 → 핵심기능 순으로 실제 응답 확인 (배포만 하고 끝내지 말 것)

### 8. 배포 전 자가 점검 한 줄
```bash
diff <(grep -rhoE "/api/[a-z0-9/_-]+" src/|sort -u) \
     <(grep -oE "/api/[a-z0-9/_-]+" worker.ts|sort -u)
```

---

## ✅ 요약 (AI Studio 프롬프트 맨 앞에 붙일 문장)

> "무료 공개 소스·무료 모델·브라우저 내장 API·무료 티어만 사용하고, 어떤 유료 API도 사용·자동 전환·자동 결제하지 마라.
> worker.ts는 Cloudflare Worker 런타임 호환으로(Node 모듈 금지, Web Crypto·D1 사용) 작성하고,
> 프론트가 호출하는 모든 `/api/*` 엔드포인트를 백엔드에 1:1로 실제 구현하라.
> 목업·alert·빈 버튼·fake loading·더미 데이터는 금지하고 모든 기능을 실데이터·영속 저장에 연결하라."
