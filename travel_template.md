# [개발 요구정의서 템플릿] 여행 스케줄 플래너 웹페이지

> 여행지에 상관없이 쓰는 **여행 일정 플래너 웹페이지 개발 요구정의서**입니다.
> 화면 구조, 기능 요구사항, 데이터 모델, 기술 스택, 작업·배포 규칙을 정의합니다.
> 여행지마다 달라지는 내용은 **§12 여행 상세 일정** 하나에만 적습니다.

---

## 0. 사용 방법

### 0.1 처음 만들 때 — 여행 상세 일정만 전달
1. 새 프로젝트 폴더를 만들고 이 문서를 `travel_template.md` 로 복사
2. §12 에 여행 상세 일정을 붙여넣기 (형식은 자유, 아래 양식 권장)
3. 폴더에서 `claude` 실행 후 아래 프롬프트 입력

```
travel_template.md 를 개발 요구정의서로 삼아 여행 플래너 웹페이지를 만들어라.
여행 정보는 §12 여행 상세 일정에 있다.
```

Claude 는 §12 에서 여행지·기간·통화·교통수단·테마를 읽어 §7 설정값을 정하고, §1~§11 기준으로 구현합니다.
일정에서 빈 시간과 "미정"인 날은 §8 기준으로 추천 일정을 채웁니다.

### 0.2 그다음부터 — 추가 요구사항을 하나씩 전달
- 대화로 바로 요청 (예: "3일차 오후 투어 취소, 대신 해변 일정 넣어줘", "헤더 색을 노을 톤으로")
- 요구사항이 바뀔 때마다 Claude 가 §13 변경 이력에 날짜와 내용을 추가하고, 일정 데이터가 바뀌면 §9 운영 규칙을 따름
- 작업이 끝날 때마다 `docs/WORKLOG.md` 갱신

---

## 1. 개요

| 항목 | 내용 |
|---|---|
| 프로젝트명 | 여행 스케줄 플래너 (Travel Schedule Planner) |
| 목적 | 여행 일정을 날짜별·시간대별로 등록, 조회, 수정하는 단일 웹 화면 |
| 핵심 가치 | 간결한 UI, 모바일/데스크톱 반응형, 여행 중 빠른 일정 확인 |
| 사용 환경 | 여행 전 데스크톱에서 계획 → 여행 중 모바일에서 확인·체크 |

---

## 2. 기술 스택

| 구분 | 선택 | 비고 |
|---|---|---|
| 마크업 | HTML5 (`<dialog>`, `<time>`, ARIA) | 단일 `index.html` |
| 스타일 | CSS3 (Custom Properties, Grid/Flex, media query, `backdrop-filter`) | 전처리기 없음 |
| 스크립트 | Vanilla JavaScript (ES2020+, IIFE, `'use strict'`) | 프레임워크·번들러·npm 의존성 없음 |
| 폰트 | Pretendard Variable (jsDelivr CDN) | 외부 리소스는 이것 하나 |
| 상태 저장 | `window.localStorage` | 서버·DB 없음 |
| 배포 | GitHub Pages (main 브랜치 / root, `.nojekyll`) | 빌드 단계 없음 |
| 검증 | headless Chrome(스크린샷·CDP), Node.js(데이터 마이그레이션 시뮬레이션) | |
| 작업 도구 | Claude Code + UserPromptSubmit 훅(Node.js) | §10 |

Pretendard CDN:
`https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css`

---

## 3. 화면 구성 (Layout)

```
+-------------------------------------------------------+
|  [Header] 로고 / 여행 제목 / 기간 · N박 N일            |
|           [전체 일정 요약] [샘플 데이터 불러오기]      |
+-------------------------------------------------------+
|  [Tab Menu] Day 1 (M/D) | Day 2 (M/D) | ... | + 일자 추가 |
+-------------------------------------------------------+
|  [Main]                                               |
|  +------------------------+  +----------------------+ |
|  | 타임라인 일정 목록      |  | 신규 일정 등록 폼    | |
|  | (시간 오름차순 카드)    |  | (데스크톱: 우측 고정)| |
|  +------------------------+  +----------------------+ |
+-------------------------------------------------------+
  모바일(< 900px): 1단 배치, 폼은 바텀 시트 + 우하단 FAB "+ 일정 추가"
```

---

## 4. 화면별 상세 요구사항

### 4.1 헤더 (Header)
- 로고(여행지 테마 SVG, 파비콘도 같은 모양의 data URI), 여행 제목, `YYYY.MM.DD ~ YYYY.MM.DD · N박 N일`
- 브라우저 탭 제목: `{여행 제목} | 여행 플래너`
- 우측 버튼
  - **전체 일정 요약**: 다이얼로그. 총 일정 수·완료 수·예상 비용 합계, Day별 일정 목록(시간·아이콘·제목, 완료는 취소선, 주의 TIP 있으면 ⚠️), Day 제목 클릭 시 그 Day 로 이동
  - **샘플 데이터 불러오기**: confirm 후 현재 일정을 지우고 샘플 일정으로 초기화

### 4.2 날짜 탭 (Day Tabs)
- `Day N (M/D)` 탭, 가로 스크롤, 선택된 탭이 보이도록 자동 스크롤
- 탭 클릭 시 타임라인 갱신 + 폼 초기화
- **+ 일자 추가**: Day 를 하나 늘리고 종료일 자동 연장, 새 Day 로 이동
- 마지막으로 본 Day 를 저장해 새로고침 후 복원

### 4.3 타임라인 (Timeline List)
- Day 헤더: `Day N · M/D (요일)` + `일정 n개 · 완료 n개 · 예상 비용 ○○`
- 일정은 **시간 오름차순** 카드로 표시
- 카드 항목: 완료 체크박스, 시간(`hh:mm AM/PM`), 카테고리 태그(아이콘+라벨), TIP 칩, "추천" 태그, 장소/활동명, 메모, 비용
- 카드 액션: [수정](폼에 채우기), [삭제](confirm)
- 완료 체크 시 취소선 + 흐림 처리
- 카드 왼쪽 테두리 등에 카테고리 색 적용
- 일정이 없으면: "등록된 일정이 없습니다. 새 일정을 추가해보세요!"

### 4.4 일정 등록/수정 폼 (Schedule Form)
- 데스크톱: 우측 패널 / 모바일: 바텀 시트(배경 클릭·✕로 닫기, 화면 크기 바뀌면 닫기)
- 입력 필드

| # | 필드 | 형식 | 규칙 |
|---|---|---|---|
| 1 | 시간 | `<input type="time">` (HH:mm) | 기본값 09:00 |
| 2 | 장소/활동명 | text | **필수**, 최대 60자 |
| 3 | 카테고리 | 배지 선택 (radiogroup) | 식사/관광/숙소/이동/기타, 기본 관광 |
| 4 | 비용 | number, `min=0` | 선택, 현지 통화 단위 |
| 5 | 메모 | textarea | 선택, 최대 100자, `0/100` 카운터 |

- 유효성 검증: 장소/활동명이 비어 있으면 "장소/활동명을 입력해야 등록할 수 있습니다." 표시 + 입력칸 강조 + 포커스, 입력하면 메시지 숨김
- 수정 모드: 제목 `일정 수정 · Day N`, 버튼 "수정 완료", [취소] 표시
- 등록/수정/삭제 후 토스트 메시지(2초)

### 4.5 일정 TIP 레이어 팝업
- 카드의 TIP 칩: `💡 TIP` / 주의 항목이 있으면 `⚠️ TIP`. TIP 이 없으면 `+ TIP`(마우스를 올렸을 때 표시, 터치 기기는 항상 표시)
- 클릭 시 다이얼로그(모바일은 바텀 시트 형태), [수정]·[삭제]·[✕]
- 항목 (표시 순서, `TIP_FIELDS` 로 정의)

| key | 아이콘·라벨 | 표시 방식 |
|---|---|---|
| warning | ⚠️ 주의 | 강조 행 |
| hours | 🕒 영업시간 | |
| closed | 🚫 휴무일 | |
| price | 💴 요금 | |
| reserve | 📋 사전정보·예약 | |
| parking | 🅿️ 주차 | |
| payment | 💳 결제 | |
| prepare | 🎒 준비물 | |
| tips | 💡 꿀팁 | 여러 줄 |
| address | 📍 주소 | "지도 열기 ↗" 구글 지도 링크 자동 생성 (현지어 주소 권장) |
| navcode | 🧭 내비 코드 (선택) | 렌터카 여행에서 내비 입력용 코드(예: 일본 맵코드). 코드마다 눌러서 복사 |
| phone | ☎️ 전화 | `tel:` 링크 |
| url | 🔗 참고 링크 | 줄바꿈으로 여러 개, 새 탭 |

- **대체 주차장** (렌터카 여행 선택 기능): 최대 5곳, 이름·24시간 여부 배지·최대요금·요금·구글 지도 링크(비우면 이름으로 검색). 편집 폼에서 추가/삭제
- **TIP 이 없을 때**: 안내 문구 + [TIP 작성하기] + [🔎 정보 검색]
- **편집**: 항목마다 placeholder 예시, textarea 는 내용 길이에 맞춰 높이 자동 조절. 모든 칸을 비우고 저장하면 삭제로 처리
- **최신화 장치**
  - 하단에 `정보 확인일 YYYY-MM-DD (n일 전) · 샘플 정보`
  - 30일이 지나면 "출발 전 다시 확인하세요" 경고 스타일
  - [🔎 최신 정보 검색] (구글 검색: `{일정 제목 키워드} {여행지}`), [✓ 오늘 확인함] (확인일을 오늘로)
  - 내비 코드 기능을 쓰면, 장소형 일정(식사·관광·숙소 또는 주소 있음)에 코드가 없을 때 "🔎 검색 / 입력하기" 안내

### 4.6 일정 표시 규칙
- **추천 일정**: Claude 가 채운 일정은 `recommended: true` → "추천" 태그로 확정 일정과 구분
- **대안 일정(A안/B안)**: 예약 성공 여부 등으로 갈리면 같은 시간대에 `(A안 · 조건) 제목` / `(B안 · 조건) 제목` 으로 함께 표시, 두 안 모두에 해당하면 `(A·B안 공통)`
- **식사 일정 제목**: `아침: / 점심: / 저녁:` 접두어 (검색 키워드 만들 때 자동 제거)

---

## 5. 데이터 모델

```typescript
type Category = 'FOOD' | 'TOUR' | 'HOTEL' | 'MOVE' | 'ETC';

interface ScheduleItem {
  id: string;            // 샘플: 'demo-N'(명시적, 바꾸지 않음) / 사용자 추가: `${Date.now()}-${random}`
  day: number;           // 1, 2, 3...
  time: string;          // 'HH:mm'
  title: string;         // 장소 또는 활동명
  category: Category;
  cost?: number;         // 예상 비용 (현지 통화)
  memo?: string;         // 최대 100자
  isCompleted: boolean;
  recommended?: boolean; // 추천 일정
  tip?: TipInfo;
  tipDeleted?: boolean;  // 사용자가 TIP 을 삭제함 → 샘플 TIP 자동 복원 안 함
}

interface TipInfo {
  warning?, hours?, closed?, price?, reserve?, parking?, payment?, prepare?, tips?,
  address?, navcode?, phone?, url?: string;
  parkingSpots?: { name: string; is24h: boolean; maxFee?: string; fee?: string; mapUrl?: string }[]; // 최대 5
  rev?: number;             // 샘플 TIP 버전 (DEMO_TIPS_REV)
  updatedAt: string;        // 정보 확인일 'YYYY-MM-DD'
  source: 'demo' | 'user';  // demo: 샘플 갱신 시 자동 최신화 / user: 직접 수정 → 보존
}

interface TripPlan {
  id: string;               // '{slug}-{YYYY}'
  title: string;
  startDate: string;        // 'YYYY-MM-DD'
  endDate: string;
  totalDays: number;
  demoRev?: number;         // 저장 데이터가 반영한 샘플 일정 버전 (DEMO_PLAN_REV)
  schedules: ScheduleItem[];
}
```

**카테고리** (키는 고정, 라벨·아이콘·색은 여행지에 맞게 조정 가능)

| key | 라벨 | 기본 아이콘 |
|---|---|---|
| FOOD | 식사 | 🍜 |
| TOUR | 관광 | 🏝️ |
| HOTEL | 숙소 | 🏨 |
| MOVE | 이동 | ✈️ |
| ETC | 기타 | 📌 |

**localStorage 키**
- `travel-planner:{slug}` — TripPlan 전체
- `travel-planner:{slug}:day` — 마지막으로 본 Day
- slug 를 여행마다 다르게 해서 같은 도메인(GitHub Pages)에서 여행끼리 데이터가 섞이지 않게 함

---

## 6. 프로젝트 구조와 구현 기준

### 6.1 디렉터리
```
{slug}-travel/
├── index.html            # 헤더·탭·타임라인·폼·요약 dialog·TIP dialog·토스트
├── css/style.css         # 디자인 토큰 + 컴포넌트 + 반응형
├── js/data.js            # 설정값·카테고리·TIP 항목 정의, 샘플 TIP, 샘플 일정
├── js/app.js             # 저장·마이그레이션·렌더·폼·바텀시트·요약·TIP·이벤트
├── travel_template.md    # 이 요구정의서 (§12 일정, §13 변경 이력 포함)
├── CLAUDE.md             # Claude 작업 규칙 (§10.1)
├── README.md             # 소개·기능·배포 방식
├── docs/
│   ├── WORKLOG.md        # 작업 일지
│   └── prompt-history.md # 사용자 명령 자동 기록 (git 제외)
├── .claude/
│   ├── settings.json     # UserPromptSubmit 훅
│   └── log-prompt.js
├── .gitignore
├── .gitattributes
└── .nojekyll
```
스크립트 로드 순서: `js/data.js` → `js/app.js` (`data.js` 가 `window.*` 전역 제공)

### 6.2 `js/data.js`
| 항목 | 내용 |
|---|---|
| 상단 JSDoc | §5 인터페이스 |
| `window.TRIP_CONFIG` | §7 여행 설정값 |
| `window.CATEGORIES` | `{ KEY: { label, icon } }` |
| `window.TIP_FIELDS` | `[{ key, icon, label }]` (§4.5 순서, 내비 코드 안 쓰면 제외) |
| `window.DEMO_TIPS_REV` / `DEMO_TIPS_UPDATED` | 샘플 TIP 버전 / 확인일 (시작: `1` / 작성일) |
| `window.DEMO_PLAN_REV` | 샘플 일정 구성 버전 (시작: `1`) |
| `window.MAX_PARKING_SPOTS` | `5` |
| 공통 상수 | 여러 TIP 에서 반복되는 문구는 상수로 |
| `window.DEMO_TIPS` | `{ 'demo-N': TipInfo }` (updatedAt·rev·source 는 생성 시 붙임) |
| `window.createDemoPlan()` | `rows = [[id, day, time, category, title, memo, recommended], ...]` 를 Day 별 주석(`// Day 1 — M/D (요일) 주제`)으로 묶어 작성 → TripPlan 반환 |

### 6.3 `js/app.js`
- 전체를 IIFE 하나로 감싸고 `'use strict'`
- **상수는 모두 파일 맨 위, `let plan = load()` 보다 먼저 선언** (뒤에 두면 TDZ 오류 → 저장 데이터가 샘플로 초기화됨)
- 모듈 구성

| 영역 | 함수 |
|---|---|
| 저장 | `load()` → `migrateDemoPlan()` → `syncDemoTips()`, `loadDay()`, `save()`(실패 시 토스트) — 동기화는 `try` 밖에서 호출 |
| 유틸 | `parseDate`, `toYmd`, `dateOfDay`, `shortDate`, `formatTime`(12시간제), `formatCost`(통화 기호), `itemsOfDay`, `escapeHtml`, `toast` |
| 렌더 | `renderHeader`, `renderTabs`, `renderTimeline`, `renderCategoryBadges`, `render` |
| 폼 | `resetForm`, `fillForm`, `onSubmit` |
| 모바일 | `matchMedia('(max-width: 899px)')`, `openSheet`, `closeSheet` |
| 요약 | `renderSummary` |
| TIP | `tipChip`, `searchUrl`, `renderTipView`, `renderTipForm`, `parkingSpotsHtml`, `autosize`, `setTipMode`, `openTip`, `onTipSubmit`, `deleteTip`, `bindTipEvents` |
| 이벤트 | `bindEvents` — 이벤트 위임(`data-action`, `data-tip`, `data-goto`, `data-cat`) |

- 사용자 입력은 화면에 넣기 전에 모두 `escapeHtml`, 외부 링크는 `target="_blank" rel="noopener"`
- 마이그레이션 대상 판별: `saved.id === TRIP_CONFIG.planId` 일 때만

### 6.4 `css/style.css`
- `:root` 디자인 토큰: `--bg --sand --surface --surface-solid --text --muted --line --primary --primary-dark --primary-soft --danger --radius --shadow --shadow-lg`, 카테고리 색 `--c-FOOD --c-TOUR --c-HOTEL --c-MOVE --c-ETC`
- 컴포넌트 클래스(BEM 스타일): `.header(__inner/__brand/__title/__period/__actions)`, `.logo`, `.btn(--primary/--ghost)`, `.btn-sm(--danger)`, `.icon-btn`, `.link`, `.tabs`, `.tab`, `.main`, `.timeline`, `.card(.cat-*, .is-done)`, `.tag(--{CAT}, --rec)`, `.empty`, `.form-panel`, `.field`, `.badges`, `.badge`, `.dialog`, `.summary-*`, `.toast`, `.fab`, `.sheet-backdrop`, `.tip-*`, `.spots`, `.spot`, `.spot-edit`
- 테마: 여행지 분위기에 맞는 파스텔 팔레트, 헤더 그라데이션 + 장식 SVG(선택), 반투명 카드, 둥근 체크박스

---

## 7. 여행 설정값 (§12 에서 정함)

여행지마다 달라지는 값은 코드 곳곳에 흩어 두지 않고 `js/data.js` 의 `window.TRIP_CONFIG` 한 곳에 모읍니다.

```js
window.TRIP_CONFIG = {
  slug: '',             // 영문 소문자-하이픈 — 레포 이름 {slug}-travel, 저장 키
  planId: '',           // '{slug}-{YYYY}'
  destination: '',      // 한국어 여행지 이름 — 검색어·confirm 문구
  destinationLocal: '', // 현지어 지명 — 지도·내비 코드 검색
  currency: { symbol: '', step: 1 }, // 비용 표시 기호 / 입력 step
  useNavcode: false,    // 렌터카 + 내비 코드가 있는 지역이면 true
  useParkingSpots: false, // 렌터카 여행이면 true
};
```

| 화면에 반영되는 곳 | 사용하는 값 |
|---|---|
| `<title>`, 헤더 제목·기간 | TripPlan `title`, `startDate`, `endDate` |
| 로고 SVG, 파비콘, 팔레트 | §12 의 테마 |
| 활동명 placeholder, TIP placeholder | 여행지 실제 예시 |
| 비용 라벨 `비용 (선택, {통화})` | `currency` |
| 🔎 검색 링크 | `destination`, `destinationLocal` |
| "샘플 데이터 불러오기" confirm 문구 | `destination` |
| localStorage 키, 마이그레이션 판별 | `slug`, `planId` |

---

## 8. 샘플 일정·TIP 작성 기준

1. **확정 일정과 추천 일정 구분**: §12 에 적힌 일정 = `recommended: false`, Claude 가 채운 일정 = `true`
2. **빈 시간 채우기**: 투어 이후 시간, "미정"인 날을 동선이 이어지게 채움. 메모에 이동 정보(`A→차 약 20분`)
3. **식사 포함**: 매일 아침·점심·저녁
4. **요일·휴무일 대조**: 날짜별 요일·공휴일과 가게 휴무일이 겹치지 않게
5. **자연 조건 근거**: 일몰 스팟은 일몰 시각, 물놀이는 물때, 별 보기는 달 뜨는 시각과 다음 날 일정 기준
6. **항공·이동**: 출발 2시간 전 공항 도착, 귀국일은 체크아웃·반납·주유 등을 역산. 원본 일정의 명백한 오류(출발/도착 반대 등)는 바로잡고 WORKLOG 에 기록
7. **렌터카 여행**: 인수·반납·주유, 숙소 주차(대수·요금), 대체 주차장, 술 마시는 일정은 차를 숙소에 두고 도보
8. **예약이 불확실하면 A/B안**으로 같이 넣음
9. **TIP 은 웹 검색으로 확인한 사실만**: 확인 안 된 값은 넣지 않거나 "자료별 상이"로 표시, 안전 관련 정보는 `warning`
10. **메모는 100자 이내 한 줄**, 자세한 내용은 TIP 으로

---

## 9. 운영 규칙 (추가 요구사항 반영 시)

사용자 브라우저에는 완료 체크, 직접 쓴 TIP, 직접 추가한 일정이 저장되어 있습니다. 샘플을 고쳐도 이것들은 지워지면 안 됩니다.

| 변경 종류 | 할 일 |
|---|---|
| TIP 내용 수정 | `DEMO_TIPS_REV` +1, `DEMO_TIPS_UPDATED` = 확인 날짜 → `source:'demo'` 이고 rev 가 낮은 TIP 만 교체 |
| 샘플 제목/메모 문구 교체 | 옛 문구를 `OUTDATED_DEMO_TEXT.title / .memo` 에 추가 → 사용자가 고치지 않은 경우에만 교체 |
| 일정 추가·삭제·날짜/시간 이동 | `DEMO_PLAN_REV` +1, `DEMO_PLAN_MIGRATIONS[새 REV] = { remove: [], reschedule: [], add: [] }` + 날짜·사유 주석 |
| 새 샘플 일정 | 다음 번호 id(`demo-{최대값+1}`). 기존 id 는 일정을 옮겨도 그대로 |

- `reschedule` 은 `day, time, title, category, memo, recommended` 만 새 값으로 덮음 (완료 체크·TIP 유지)
- 마이그레이션을 바꾸면 Node 로 시뮬레이션: 이전 버전 저장 데이터 → 새 버전 로드 → id 목록이 새 샘플과 일치 / 완료 체크·사용자 TIP·사용자 일정 보존 확인
- 화면·기능 요구사항이 바뀌면 이 문서 §13 에 기록

---

## 10. Claude 작업 환경

### 10.1 `CLAUDE.md`
```markdown
# {여행지} 여행 플래너 ({slug}-travel)

- 개발 요구정의서: `travel_template.md` (§12 여행 상세 일정, §13 변경 이력)
- 작업 일지: `docs/WORKLOG.md` — **작업 단계가 끝날 때마다 갱신할 것** (재부팅 후 이어하기용)
- 사용자 명령 기록: `docs/prompt-history.md` — UserPromptSubmit 훅이 자동 누적
- 재부팅 후 이어하기: 이 폴더에서 `claude --continue` (직전 대화) 또는 `claude --resume` (목록 선택)

## 구조
- `index.html`, `css/style.css`, `js/data.js`(설정값·샘플 일정), `js/app.js` — 빌드 없는 정적 SPA (GitHub Pages 배포)
- 상태는 `localStorage` 에 저장, "샘플 데이터 불러오기"로 초기 일정 복원
- 샘플 TIP 을 고치면 `DEMO_TIPS_REV` +1, `DEMO_TIPS_UPDATED` 를 확인 날짜로
- 샘플 일정을 추가·삭제·이동하면 `DEMO_PLAN_REV` +1, `app.js` 의 `DEMO_PLAN_MIGRATIONS` 에 반영 (샘플 id 는 바꾸지 않음)
- 커밋·푸시는 사용자 확인 후
```

### 10.2 `.claude/settings.json`
```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/log-prompt.js\"" }
        ]
      }
    ]
  }
}
```

### 10.3 `.claude/log-prompt.js`
```js
// UserPromptSubmit hook: 사용자가 입력한 명령을 docs/prompt-history.md 에 누적 저장
const fs = require('fs');
const path = require('path');
let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  try {
    const data = JSON.parse(input);
    const dir = path.join(data.cwd || process.cwd(), 'docs');
    fs.mkdirSync(dir, { recursive: true });
    const ts = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
    const entry = `\n## ${ts} (session ${String(data.session_id || '').slice(0, 8)})\n\n${data.prompt}\n`;
    fs.appendFileSync(path.join(dir, 'prompt-history.md'), entry, 'utf8');
  } catch (e) {
    // 로깅 실패는 작업을 막지 않음
  }
});
```

### 10.4 기타 파일
`.gitignore`
```gitignore
# Claude 개인 설정 / 로컬 명령 기록 (공개 레포에 올리지 않음)
.claude/settings.local.json
docs/prompt-history.md
```
`.gitattributes`
```gitattributes
# 줄바꿈을 LF 로 고정 (Windows core.autocrlf=true 의 CRLF 변환 경고 방지)
* text=auto eol=lf
```
`.nojekyll` — 빈 파일

`docs/WORKLOG.md`
```markdown
# 작업 일지

## YYYY-MM-DD
- [x] 완료한 작업 (세부는 들여쓰기)
- [ ] 남은 작업
- 미커밋 상태 (사용자 확인 후 커밋/푸시)
- 확인 필요: 예약 여부, 영업시간 등

### 결정/메모
- 결정한 이유(근거·출처), 원본 일정에서 바로잡은 것, 취소된 일정
```

---

## 11. 비기능 요구사항 · 검증 · 배포

### 11.1 비기능 요구사항
- 반응형: 375px 이상 모바일, 1024px 이상 데스크톱에서 깨짐 없음. 분기점 899px(1단·바텀 시트·FAB), 420px(소형 화면 보정)
- 접근성: `role="tab"/"radio"`, `aria-selected/checked`, `aria-live` 토스트, `:focus-visible`, `prefers-reduced-motion` 시 애니메이션 끄기
- 첫 진입 시 샘플 일정 자동 표시 (빈 화면 금지)
- 저장 실패·손상 데이터에도 앱이 멈추지 않음 (손상 시 샘플로 대체, 정상 데이터는 절대 덮어쓰지 않음)

### 11.2 검증
1. headless Chrome 으로 1280px / 375px 렌더링 스크린샷 확인
2. headless Chrome + CDP 로 등록·수정·완료 체크가 새로고침·브라우저 재실행 후에도 남는지, 마지막 Day 가 복원되는지 확인
3. 폼 검증, 빈 Day 안내 문구, 요약 다이얼로그, TIP 작성·수정·삭제·확인일 갱신
4. 마이그레이션이 있으면 §9 Node 시뮬레이션

### 11.3 배포
1. `git init -b main` → 첫 커밋
2. GitHub 에 `{slug}-travel` 레포 생성·push (`gh repo create {slug}-travel --public --source . --push`)
3. Settings → Pages → Branch `main` / `(root)` → `https://{user}.github.io/{slug}-travel/`
4. 레포 생성·push·Pages 설정은 사용자 확인 후 진행

---

## 12. 여행 상세 일정 (처음 사용할 때 여기만 채움)

> 아래 양식은 권장 형식입니다. 아는 것만 적고, 모르는 것은 "미정"으로 두면 됩니다.

```markdown
### 기본 정보
- 여행지: 일본의 오타루, 삿포로, 도쿄, 요코하마, 나고야
- 기간: 2027-01-02 ~ 2027-01-17
- 인원/성향: 2명/커플
- 교통수단: 대중교통(버스와 신칸센을 포함한 열차와 지하철), 도보, 렌트는 고려하고 있지않음
- 숙소: 여행 상세에서 설명하겠음
- 원하는 테마/분위기: 미식, 포토존, SNS유명한 곳

### 일정
# M/D
- 항공편: 대한항공 2027.01.02 08:00~10:45 (출발[INC] → 도착[CTS])
          일본항공(JAL) 2027.01.08 15:45~17:35 (출발[CTS] → 도착[HND])
          대한항공 2027.01.17 18:20~20:30 (출발[NGO] → 도착[INC])
- 확정 일정: 업체/장소, 집결지, 집결 시간, 소요 시간, 내용
- 이후 미정

# M/D
- ...

### 참고사항 (추천 요청 등)
- 미정인 날은 추천 일정으로 채워줘
- 식사 일정도 포함(호텔 내 조식이 없다면 기본적으로 아침식사는 pass하도록 한다.)
- 특별히 넣고 싶은 것: 날짜마다 별도로 지도에 이동의 트레이스를 찍는 가시성이 있었으면 좋겠다.
```

<!-- 여기에 여행 상세 일정을 붙여넣기 -->
# 2027.01.02
- 인천공항 도착 예정 시간 상정해서 기입할 것
- 신치토세공항 도착(입국심사까지 하면 오전 11:00 이후 예상) 후 국내선에 위치한 ANA 기념품점을 30분 정도 둘러보고 '오타루'로 향하는 교통수단을 이용하여 '오타루' 도착
- 오타루역 앞에 위치한 도미 인 프리미엄 오타루에서 1박을 할 예정이며 조식이 포함되어있다.
- 오타루에 있는 '치이카와 모구모구 혼포'를 먼저 들린다.(60~120분 소요 예상)
- 그 외 시간에 가마에이 오뎅, 르타오, 오르골, 오타루 운하를 방문할 예정
- 저녁은 '와규 쿠로사와'에서 해결한다. 이후 숙소로 돌아가서 대욕장에서 피로를 푼 후 휴식 및 취침.

# 2027.01.03
- 조식이 예정되어있으므로 08:00에 맞춰 조식을 먹는다.
- 10:00 체크아웃하여 15:00 까지 삿포로의 스스키노역 도착을 목표로 두어 나머지 관광을 한다.('치이카와 모구모구 혼포'를 어제 방문하지 못했으면 해당일에 시행)
- 삿포로의 숙소는 스스키노역 주변에 위치한 '퀸테사 호텔 삿포로 스스키노 63 릴렉스&스파'이다. 8일까지 5박이며 조식은 포함되어 있지않다. 스스키노역 도착 시 바로 체크인.
- 17:00 에 스스키노 주변에 위치한 징기스칸 '히츠지자'를 방문할 예정이다.
- 이후 일정 미정

# 2027.01.04
- 삿포로 시내 일정 미정
- 18:00 에 'All you can eat crab KANIZA Sapporo'('카니자'로 명칭한다.) 방문
- 이후 일정 미정이나 간단한 저녁스케줄이 있었으면한다.(다음 날 투어가 일찍 예정되어있음)

# 2027.01.05
- 버스투어가 예정되어있다. 집합은 오도리공원 07:30에 출발하므로 07:20까지 집결예정. 투어 일정은 아사히야마동물원, 흰수염폭포, 크리스마스트리, 사계채의 언덕 예정
- 복귀는 스스키노역에서 하차 18:00~18:30 도착 예정.
- 이후 저녁식사와 일정 미정

# 2027.01.06
- 버스투어가 예정되어있다. 집합은 오도리공원 11:50에 출발하므로 11:40까지 집결예정. 투어 일정은 사계채의 언덕, 크리스마스트리, 흰수염폭포, 청의호수, 닝구르테라스 예정
- 복귀는 오도리역에서 하차 22:10 도착 예정.(늦게 복귀하니 웬만하면 저녁식사나 간식거리 챙기는게 필수)
- 이후 숙소 복귀하여 휴식 및 취침

# 2027.01.07
- 삿포로 시내 일정 미정

# 2027.01.08
- 체크아웃 후 15:45 도쿄 하네다 행 비행기를 타야하는 일정이 있다.
- 사이일정으로 아침겸점심으로 수프카레를 먹고 신치토세 공항 내에 있는 ANA 기념품점을 한 번 더 방문한다. 그리고 국내선에 위치한 공항을 둘러보는 일정을 즐긴다.
- 하네다 공항 도착 후 도쿄 내 주조역(이케부쿠로 주변 역) 인근에 위치한 민박 3박을 이용한다. 숙소 자세한 위치는 미정.
- 저녁식사는 도쿄 시내에서 먹을지 숙소 주변에서 먹을지 미정.

# 2027.01.09
- 근교 가와고에를 방문할 예정이다. 가서의 일정은 '치이카와 모구모구 혼포'를 오픈런(10:00) 할 예정. 오픈시간에 맞춰 갈 예정이니 무리하게 가지않을 것이다.
- 그 이후 가와고에 내 일정 미정.
- 20:00 에 도쿄 시내에 위치한 스시 오마카세(상호명 모름)에서 저녁식사를 할 예정. 이후 간단한 저녁스케줄 진행 후 숙소 복귀 후 휴식 및 취침.

# 2027.01.10
- 09:00 숙소에서 나오는 것을 목표로 한다. 이케부쿠로 포함한 그 외 지역에 있는 '치이카와 굿즈 헌팅'을 시작.
- 일정은 '헌팅'만 있는게 아닌 가벼운 관광도 목표로 하고 있음.(신주쿠 스카이트리, 아사쿠사, 낮 도쿄 타워 포토존 정도)
- 점심, 저녁식사 미정
- 저녁에는 밤 도쿄 타워 포토존을 다닐 예정
- 이후 숙소 복귀하여 휴식 및 취침

# 2027.01.11
- 도쿄에서 요코하마로 넘어가는 일정. 웬만하면 10:00에 나올 예정.
- 요코하마는 일반 전철을 이용해서 넘어간다.(시간에 따라 전철 이용 노선 바뀔 수 있음)
- 점심식사는 미정.
- 요코하마 도착. 숙소는 간나이 역 앞에 위치한 'OMO7요코하마 by 호시노 리조트'를 이용할 예정이며 조식이 포함된 2박을 한다.
- 리조트 내에서 제공하는 액티비티 체험 프로그램으로 일정을 보낼 예정이다.
- 저녁식사는 미정.
- 리조트 내에서 제공하는 클럽 일정 참가예정.

# 2027.01.12
- 근교 가마쿠라를 방문할 예정이다. 가서의 일정은 '치이카와 모구모구 혼포'를 오픈런(10:00) 할 예정. 오픈시간에 맞춰 갈 예정이니 무리하게 가지않을 것이다.
- 그 이후 가마쿠라 내 일정 미정.
- 점심, 저녁식사 일정 미정.

# 2027.01.13
- 체크아웃 후 요코하마 내에서 아침 겸 점식을 먹은 후 나고야로 이동.
- 나고야까지는 신요코하마역에서 13:18 출발, 14:39 도착 예정 신칸센을 이용할 예정. 최소 30분 전까지는 신 요코하마 역 도착할 것.
- 나고야 도착 후 나고야 역 인근에 위치한 'IBIS STYLE NAGOYA' 조식없는 1박 이용할 예정.
- 19:00 에 나고야 시내에 위치한 스시 오마카세(상호명 모름)에서 저녁식사를 할 예정. 이후 간단한 저녁스케줄 진행 후 숙소 복귀 후 휴식 및 취침.

# 2027.01.14
- 체크아웃 후 모든 짐을 챙겨서 다음 숙소로 이동한다.
- 숙소는 'BASE LAYER HOTEL_UNION NAGOYA SAKAE' 조식없는 3박. 시간이 일러 체크인은 하지 못하고 짐만 맡긴다.
- 나고야 지브리 파크가 일정이 있음. 오픈시간에 맞춰 입장할 예정.
- 점심은 내부의 푸드트럭을 이용하여 해결할 예정.
- 지브리 파크 내에 있는 '대창고' 입장은 13:00에 예약이 되어 있음.
- 17:00 에 나올 예정으로 이후 저녁식사 일정 미정(히츠마부시). 이후 체크인.
- 이후 야경을 볼 수 있는 스카이프롬나드를 방문 후 다음 날 버스 투어가 예정되어있으므로 숙소에 복귀하여 휴식 후 취침.

# 2027.01.15
- 버스투어가 예정되어있다. 집합은 중부전력 미라이 타워 1층 공간 07:50에 출발하므로 07:40까지 집결예정. 투어 일정은 다카야마, 시라카와고 예정
- 복귀는 집결지와 동일. 하차 18:40 도착 예정.
- 저녁식사 미정(미소카츠).
- 이후 숙소 복귀하여 휴식 및 취침

# 2027.01.16
- 버스투어가 예정되어있다. 집합은 중부전력 미라이 타워 1층 공간 08:25에 출발하므로 08:15까지 집결예정. 투어 일정은 마고메주쿠, 게로 온천 예정
- 복귀는 집결지와 동일. 하차 18:00 도착 예정.
- 돈키호테에서 쇼핑 1시간 정도 하고 숙소에서 맡기고 저녁식사하러 나옴.
- 저녁식사 미정(기시멘 이후 이자카야에서 테바사키).
- 이후 숙소 복귀하여 휴식 및 취침

# 2027.01.17
- 체크아웃 후 나고야 성, 오스 상점가 정도로 간단한 시내 관광(쇼핑이 모자르다면 쇼핑)을 한 후 16:30 까지는 '추부국제공항'에 도착할 것.
- 18:30 인천 귀국행을 탑승출발을 하여 인천 도착 후 여행을 마침.

---

## 13. 추가 요구사항 · 변경 이력

> 처음 만든 뒤 전달한 추가 요구사항을 날짜순으로 기록합니다. (Claude 가 작업할 때 추가)

| 날짜 | 요구사항 | 반영 내용 |
|---|---|---|
| 2026-12-25 | 첫 구현 (모바일 반응형) | §1~§11 기준 구현, §12 일정 156개·TIP 41개, 추천 일정 채움 |
| 2026-12-25 | §12 "날짜마다 지도에 이동 트레이스" | 타임라인 위 지도 패널(Leaflet + OpenStreetMap 타일): 방문 순서 번호 핀, 경로선(80km 이상 점선), 카드 번호→지도 위치, 구글 지도 경로 링크, "전체 경로 보기". §2 외부 리소스에 Leaflet 추가. `ScheduleItem.geo?: [위도, 경도]` 추가, 폼에 "지도 좌표(선택)" 필드, `reschedule` 대상에 `geo` 포함 |
| 2026-12-25 | 상세 일정 수정 (Day1·2·6~12, OMO7 타임테이블 우선) | Day1 삼각시장 삭제·가마에이 점심·치이카와(+베이비카스테라) 계속 도전·르타오는 Day2 오픈런으로 / Day2 스시야도리 삭제, 철길 포토존(구 데미야선, 대체) 추가, 히츠지자 20:00 / Day6 수프카레 오픈런·치이카와랜드 파르코 추가, 맥주 박물관·로프웨이 삭제 / Day7 점심 GARAKU 공항점 / Day8 긴자·롯폰기 도쿄 타워 후 오마카세 19:00 / Day9 굿즈 헌팅·식사만 / Day10 도쿄 타워 후 14:00 체크인, OMO7 프로그램 / Day11·12 OMO7 조식·레인저 투어. `DEMO_PLAN_REV` 2, `DEMO_TIPS_REV` 2 |
| 2026-12-27 | 1/10(Day9) 동선 변경: 이케부쿠로(레스토랑·랜드·포켓) → 신주쿠(매지컬·랜드) → 하라주쿠(베이커리·랜드) → 시부야(라멘·스카이), 포켓 SMS 인증 최신 정보 | Day9 기존 5개 삭제, demo-165~178 추가(이동·체류 시간 배분), TIP 9개 추가. 오픈 시각 때문에 이케부쿠로는 포켓→랜드→레스토랑 순. `DEMO_PLAN_REV` 3, `DEMO_TIPS_REV` 3 |
| 2026-12-27 | 1/10(Day9) 순서 변경: 11:00 신주쿠 → 12:00 점심 → 13:30 하라주쿠 → 16:00 시부야 스카이 → 18:00 이케부쿠로(라멘·레스토랑·포켓) | 시간 재배분, 라멘은 시부야점 → 이케부쿠로점, 이케부쿠로 치이카와랜드 삭제. 마감 시각 때문에 이케부쿠로는 포켓→레스토랑→라멘 순. `DEMO_PLAN_REV` 4, `DEMO_TIPS_REV` 4 |
| 2026-12-27 | 1/6(Day5) 버스투어 변경: TV 타워 아래 투어리스트 인포메이션 센터 앞 08:40 집결·08:50 출발, 크리스마스트리(35분)·탁신관(30분)·비에이역 점심(60분)·흰수염폭포(25분)·닝구르테라스(50분), 18:30~19:00 TV 타워 도착. 니조시장 삭제 | Day5 재구성: 니조시장·사계채의 언덕·청의 호수 삭제, 탁신관·비에이역 점심 추가, 저녁은 투어 후 시내로. `DEMO_PLAN_REV` 5, `DEMO_TIPS_REV` 5 |
| 2026-12-27 | 1/10(Day9) 시부야 스카이 삭제, 동선에 맞춰 시간 재배분 | 시부야 이동·스카이 삭제, 하라주쿠 15:50 출발 → 이케부쿠로 16:30 도착(기존 18:00), 숙소 복귀 19:30. `DEMO_PLAN_REV` 6, `DEMO_TIPS_REV` 6 |
