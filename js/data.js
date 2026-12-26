/**
 * 여행 설정값 · 카테고리 · TIP 항목 · 샘플 TIP · 샘플 일정
 * (요구정의서 travel_template.md §5~§8)
 *
 * @typedef {'FOOD'|'TOUR'|'HOTEL'|'MOVE'|'ETC'} Category
 *
 * @typedef {Object} ScheduleItem
 * @property {string} id            샘플: 'demo-N'(바꾸지 않음) / 사용자: `${Date.now()}-${random}`
 * @property {number} day           1, 2, 3...
 * @property {string} time          'HH:mm'
 * @property {string} title         장소 또는 활동명
 * @property {Category} category
 * @property {number} [cost]        예상 비용 (엔)
 * @property {string} [memo]        최대 100자
 * @property {boolean} isCompleted
 * @property {boolean} [recommended] 추천 일정
 * @property {[number, number]} [geo] 지도 경로용 좌표 [위도, 경도] (근사값)
 * @property {TipInfo} [tip]
 * @property {boolean} [tipDeleted] 사용자가 TIP 을 삭제함 → 샘플 TIP 자동 복원 안 함
 *
 * @typedef {Object} TipInfo
 * @property {string} [warning] @property {string} [hours] @property {string} [closed]
 * @property {string} [price] @property {string} [reserve] @property {string} [parking]
 * @property {string} [payment] @property {string} [prepare] @property {string} [tips]
 * @property {string} [address] @property {string} [navcode] @property {string} [phone]
 * @property {string} [url]
 * @property {{name:string,is24h:boolean,maxFee?:string,fee?:string,mapUrl?:string}[]} [parkingSpots] 최대 5
 * @property {number} [rev]        샘플 TIP 버전 (DEMO_TIPS_REV)
 * @property {string} updatedAt    정보 확인일 'YYYY-MM-DD'
 * @property {'demo'|'user'} source
 *
 * @typedef {Object} TripPlan
 * @property {string} id           '{slug}-{YYYY}'
 * @property {string} title
 * @property {string} startDate    'YYYY-MM-DD'
 * @property {string} endDate
 * @property {number} totalDays
 * @property {number} [demoRev]    저장 데이터가 반영한 샘플 일정 버전 (DEMO_PLAN_REV)
 * @property {ScheduleItem[]} schedules
 */
(function () {
  'use strict';

  window.TRIP_CONFIG = {
    slug: 'ostyn',
    planId: 'ostyn-2027',
    title: '오타루·삿포로·도쿄·요코하마·나고야 겨울 여행',
    startDate: '2027-01-02',
    endDate: '2027-01-17',
    destination: '일본',
    destinationLocal: '日本',
    currency: { symbol: '¥', step: 100 },
    useNavcode: false,      // 대중교통 여행
    useParkingSpots: false, // 렌터카 없음
  };

  /** 로고(파비콘 공용) — 눈 덮인 산 + 붉은 해 + 눈송이 */
  window.LOGO_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#8ea6ff"/><stop offset="1" stop-color="#c7a8ff"/></linearGradient></defs>' +
    '<rect width="64" height="64" rx="16" fill="url(#lg)"/>' +
    '<circle cx="44" cy="20" r="7" fill="#ff8a9b"/>' +
    '<path d="M6 50 L26 22 L35 33 L40 27 L58 50 Z" fill="#4b5fc9"/>' +
    '<path d="M20 30.5 L26 22 L32 30 L29 28.5 L26 31 L23 28.5 Z" fill="#fff"/>' +
    '<g stroke="#fff" stroke-width="2" stroke-linecap="round">' +
    '<path d="M14 12v10M9 17h10M10.5 13.5l7 7M17.5 13.5l-7 7"/></g>' +
    '<rect x="6" y="50" width="52" height="4" rx="2" fill="#fff" opacity=".85"/>' +
    '</svg>';

  window.CATEGORIES = {
    FOOD: { label: '식사', icon: '🍣' },
    TOUR: { label: '관광', icon: '⛩️' },
    HOTEL: { label: '숙소', icon: '🏨' },
    MOVE: { label: '이동', icon: '🚄' },
    ETC: { label: '기타', icon: '📌' },
  };

  const ALL_TIP_FIELDS = [
    { key: 'warning', icon: '⚠️', label: '주의' },
    { key: 'hours', icon: '🕒', label: '영업시간' },
    { key: 'closed', icon: '🚫', label: '휴무일' },
    { key: 'price', icon: '💴', label: '요금' },
    { key: 'reserve', icon: '📋', label: '사전정보·예약' },
    { key: 'parking', icon: '🅿️', label: '주차' },
    { key: 'payment', icon: '💳', label: '결제' },
    { key: 'prepare', icon: '🎒', label: '준비물' },
    { key: 'tips', icon: '💡', label: '꿀팁' },
    { key: 'address', icon: '📍', label: '주소' },
    { key: 'navcode', icon: '🧭', label: '내비 코드' },
    { key: 'phone', icon: '☎️', label: '전화' },
    { key: 'url', icon: '🔗', label: '참고 링크' },
  ];
  window.TIP_FIELDS = ALL_TIP_FIELDS.filter(
    (f) => (f.key !== 'navcode' || window.TRIP_CONFIG.useNavcode) &&
           (f.key !== 'parking' || window.TRIP_CONFIG.useParkingSpots)
  );

  window.DEMO_TIPS_REV = 5;
  window.DEMO_TIPS_UPDATED = '2026-12-27';
  window.DEMO_PLAN_REV = 5;
  window.MAX_PARKING_SPOTS = 5;

  /* ---------- 공통 문구 ---------- */
  const SNOW_WARNING = '눈길·빙판길 미끄럼 주의 — 미끄럼 방지 신발 또는 탈착식 아이젠 권장';
  const WINTER_PREPARE = '방한 외투·장갑·모자, 핫팩, 보조배터리(추위에 배터리 빨리 닳음)';
  const TOUR_PREPARE = WINTER_PREPARE + ', 간식·물, 여권(본인 확인용)';
  const TOUR_TIPS = '버스 번호·가이드 연락처를 미리 캡처\n집결 10분 전 도착, 지각 시 대기 없이 출발할 수 있음\n투어 내 방문 순서·시각은 날씨·도로 사정에 따라 바뀜';
  const CHIIKAWA_TIPS = '매장마다 한정 메뉴·굿즈가 다름\n오픈 직후·주말·연휴에는 대기열, 정리권·입장 제한 운영 여부는 공식 SNS 공지로 확인';
  const IC_CARD = 'Suica·PASMO·Kitaca 등 교통 IC 카드(모바일 Suica 포함)로 JR·지하철 대부분 이용 가능';

  /** 샘플 TIP — 확인되지 않은 영업시간·요금은 넣지 않고 "자료별 상이"로 표시 */
  window.DEMO_TIPS = {
    'demo-1': {
      tips: '대한항공은 인천공항 제2여객터미널(T2)\n셀프 체크인·자동 수하물 위탁을 쓰면 대기 시간 단축',
      prepare: '여권, 전자항공권, Visit Japan Web 입국 QR(사전 등록)',
    },
    'demo-3': {
      tips: 'Visit Japan Web QR 을 미리 띄워두면 입국심사·세관 통과가 빠름\n국제선 → 국내선 터미널은 실내 연결통로로 도보 이동',
    },
    'demo-4': {
      tips: '국내선 터미널 2층 쇼핑 구역에 기념품점이 모여 있음\n1/8 에 다시 오므로 첫날은 구경 위주, 큰 쇼핑은 마지막 날에',
    },
    'demo-5': {
      tips: '신치토세공항역에서 JR 쾌속 에어포트 탑승, 오타루 직통이 아니면 삿포로에서 환승\n' + IC_CARD,
      reserve: '지정석(u시트)은 혼잡 시간대에 미리 확보하면 편함',
    },
    'demo-8': {
      warning: SNOW_WARNING,
      reserve: '입장 대기 상황은 공식 SNS 공지 확인 (자료별 상이)',
      hours: '굿즈 9:30~17:30 · 베이비카스테라 10:00~17:00 (2026년 자료, 변동 가능)',
      tips: CHIIKAWA_TIPS + '\n같은 건물(사카이마치 6-1)의 테이크아웃 매장은 "치이카와 베이비카스테라" — 대기 공간이 좁아 붐비는 날은 일찍 마감할 수 있음\n줄이 길면 오르골당·운하를 먼저 보고 다시 도전',
    },
    'demo-10': {
      tips: '오후에는 카페가 붐비므로 여유롭게 먹으려면 오픈 직후 방문\n오픈 시간은 자료별 상이 — 방문 전 공식 사이트 확인',
    },
    'demo-157': {
      warning: SNOW_WARNING + '\n겨울에는 선로가 눈에 덮여 잘 안 보일 수 있음',
      tips: '실제 쓰이던 선로와 건널목 차단기가 남은 약 1.6km 폐선 산책로\n"미나미오타루역 쪽 철길 포토존"의 정확한 위치를 찾지 못해 대체 장소로 넣음 — 따로 알고 있는 스폿이 있으면 이 일정의 제목·좌표를 고쳐 쓰기',
    },
    'demo-12': {
      warning: SNOW_WARNING + '\n운하 가장자리는 눈에 덮여 경계가 잘 안 보임',
      tips: '아사쿠사바시(浅草橋) 쪽이 운하 대표 포토존\n해가 일찍 지므로(16시대) 가스등이 켜진 뒤가 예쁨',
    },
    'demo-14': {
      tips: '도미 인 체인은 대욕장과 밤 무료 야식 소바(요나키 소바) 서비스가 유명 — 제공 시간은 프런트 확인',
    },
    'demo-22': {
      tips: '징기스칸은 옷에 냄새가 많이 배므로 겉옷은 가게 비닐·봉투에 보관\n인기점이라 예약 시간 엄수',
    },
    'demo-23': {
      tips: '스스키노 교차로의 대형 니카 위스키 간판은 삿포로 야경 대표 사진 스폿\n교차로 대각선 건너편 인도에서 찍으면 간판 전체가 들어옴',
    },
    'demo-25': {
      tips: '삿포로는 술자리 마무리로 파르페를 먹는 "시메 파르페" 문화가 유명\n인기점은 밤 늦게까지 줄 서므로 대기 시간 고려',
    },
    'demo-27': {
      tips: '이시야 제과 "시로이 코이비토" 테마파크 — 공장 견학 구역·과자 만들기 체험(예약제)\n겨울에는 정원 일루미네이션 (기간 확인)',
      reserve: '과자 만들기 체험은 사전 예약 권장',
    },
    'demo-32': {
      reserve: '시간제 무제한 — 제한 시간·마지막 주문 시각은 예약 시 확인',
      tips: '게 껍데기용 가위·장갑을 받으면 속도가 빨라짐',
    },
    'demo-36': { warning: SNOW_WARNING, prepare: TOUR_PREPARE, tips: TOUR_TIPS },
    'demo-37': {
      tips: '겨울 명물 "펭귄 산책"은 적설 상황에 따라 진행 (하루 1~2회, 시각은 현지 안내 확인)\n실외 이동이 많아 방한 필수',
    },
    'demo-46': {
      warning: SNOW_WARNING,
      prepare: TOUR_PREPARE,
      tips: '1/5 투어 집결지(오도리공원)와 다름 — TV 타워 아래 투어리스트 인포메이션 센터 앞\n' + TOUR_TIPS,
      address: '札幌市中央区大通西1丁目 さっぽろテレビ塔 1F ツーリストインフォメーションセンター前',
    },
    'demo-181': {
      warning: '수요일 휴관으로 안내하는 자료가 있음 (1/6 은 수요일) — 휴관이면 대체 코스를 투어사에 확인',
      hours: '겨울(11~3월) 10:00~16:00 (최종 입장 15:45)',
      closed: '자료별 상이 — "수요일" 또는 "정기 휴일 없음", 겨울 임시 휴관 있음',
      price: '무료',
      tips: '풍경 사진가 마에다 신조의 사진 갤러리\n건물 옆 자작나무 숲길이 포토존',
      phone: '0166-92-3355',
      url: 'https://www.takushinkan.shop/',
    },
    'demo-182': {
      tips: '자유시간 60분에 주문 대기까지 포함 — 역에서 가까운 가게로 후보 2곳 정해두기\n버스 출발 10분 전 복귀',
    },
    'demo-51': {
      hours: '겨울 12:00~20:45 (가게별 상이)',
      tips: '신후라노 프린스 호텔 숲속의 통나무 공방 상점가\n밤 조명과 눈 덮인 오두막이 포토존, 수공예품 쇼핑',
    },
    'demo-158': {
      reserve: '인기점은 오픈 전부터 줄 — 오픈 15분 전 도착 권장',
      tips: '수프 맛·매운 단계·밥 양을 고르는 방식\n상호가 정해지면 이 일정의 제목과 좌표를 고쳐 쓰면 지도 경로에 표시됨',
    },
    'demo-159': {
      hours: '10:00~20:00 (개업 당시 발표 기준, 변동 가능)',
      address: '札幌市中央区南1条西3-3 札幌PARCO本館 B2',
      tips: CHIIKAWA_TIPS + '\n삿포로역이 아니라 오도리의 삿포로 파르코 본관 — 지하철 오도리역 직결',
    },
    'demo-62': {
      hours: '09:00~21:00 (LO 20:30)',
      phone: '0123-25-8880',
      url: 'https://www.hokkaido-airports.com/ko/new-chitose/spend/shop/312/',
      tips: '국내선 터미널 3층, 보안검색 전이라 탑승 전에 들르기 좋음\n11~15시 혼잡 — 붐비면 터미널 구경을 먼저 하고 시간 조정\n수프 맛·매운 단계를 고르는 방식, 대표 메뉴는 부드러운 치킨 레그와 야채',
    },
    'demo-64': {
      tips: '국내선 터미널에 로이스 초콜릿 월드, 도라에몽 와쿠와쿠 스카이파크, 홋카이도 라멘 도장 등 볼거리가 모여 있음\n출발 45분 전에는 보안검색 통과',
    },
    'demo-68': {
      tips: '게이큐선으로 시나가와 → JR 야마노테선 이케부쿠로 → JR 사이쿄선 주조\n큰 짐이 있으면 출퇴근 시간 혼잡 주의\n' + IC_CARD,
    },
    'demo-72': {
      reserve: '오픈런 — 대기 상황·정리권 여부는 공식 SNS 공지 확인',
      tips: CHIIKAWA_TIPS + '\n구라즈쿠리 거리와 가까워 이후 관광 동선이 이어짐',
    },
    'demo-76': {
      tips: '도미 모양 오미쿠지를 낚싯대로 낚는 "다이 미쿠지"(鯛みくじ)가 SNS 명물\n인연·결혼 신사로 유명해 커플 방문 많음',
    },
    'demo-78': {
      reserve: '오마카세는 지각·노쇼 시 위약금이 있는 경우가 많음 — 예약 확인 메일 캡처',
      tips: '상호·위치가 정해지면 이 일정에 좌표를 넣으면 지도 경로에 표시됨',
    },
    'demo-161': {
      tips: '롯폰기 힐스 게야키자카 — 언덕 끝에 도쿄 타워가 정면으로 보이는 대표 스폿\n겨울 일루미네이션 기간이 끝났을 수 있음 (기간 확인)\n차도로 나가지 말고 인도에서 촬영',
    },
    'demo-83': {
      tips: '시바공원 언덕(4호지 부근)이 도쿄 타워 정면 구도로 유명\n밤에는 라이트업으로 분위기가 달라져 낮/밤 비교 사진 추천',
    },
    'demo-166': {
      warning: '일본 휴대전화 번호 없이는 정리권 신청 불가 — 12/22 입장분부터 SMS 인증에 "SMS 수신 가능한 일본 국내 휴대전화 번호" 필요 (공식 발표). 한국 번호 로밍은 해당 안 됨',
      hours: '10:00~20:00 (행사 기간 2026-12-19~2027-01-17)',
      closed: '1/1',
      reserve: '1/10 은 입장 정리권 필수 기간(~1/11), 1인 1일 1회\n"치이카와 포켓" 공식 LINE 으로 신청 (일반 치이카와 LINE 과 다른 계정)\n13:00 이후 입장분은 각 회차 1시간 전 접수 — 18:00 입장이면 당일 17:00 신청\n접수 직후 마감되는 경우가 많음, 입장 시작부터 1시간 유효',
      prepare: '얼굴 사진 등록, 신분증과 똑같은 이름 입력, 신분증 원본(여권) — 사본·스크린샷 불가',
      tips: '17:00 은 시부야 스카이에 있을 시간 — LINE 친구 추가·사진 등록 준비를 미리 끝내고 휴대전화로 바로 신청\n20:00 에 닫아서 이케부쿠로에서 가장 먼저 방문\n여행용 데이터 eSIM 은 전화번호가 없는 상품이 많음 — 일본 휴대전화 번호와 SMS 수신이 되는지 확인\n정리권이 없으면 건너뛰고 파르코(레스토랑·라멘)로\n접수 방법이 또 바뀔 수 있다고 공지됨 — 방문 전날 공식 X(@chiikawa_pt_jp) 확인',
      address: '西武池袋本店 1階 特設会場（明治通り側）',
      url: 'https://www.sogo-seibu.jp/ikebukuro/topics/chiikawa-pocket052026\nhttps://news.yahoo.co.jp/articles/2b21b69239339a94ee4809d3a151420c2226f53a',
    },
    'demo-168': {
      warning: '12/26~1/11 방문분 좌석 매진 (12/17 자료 기준) — 취소표가 없으면 식사 불가',
      hours: '카페 11:00~21:30 (LO 20:30), 굿즈숍 11:00~21:00',
      closed: '1/12~3월(예정) 식사 공간 리뉴얼 휴업, 굿즈숍은 영업',
      reserve: '로손티켓(ローチケ) 사전 예매제 — 취소표가 나오는지 수시로 확인\n당일권은 매일 나오지 않음, 전날 밤 매장 X(@THEGUEST_ikb) 공지 확인',
      tips: '좌석 이용 약 60분\n좌석을 못 구하면 굿즈숍만 보고 8층 라멘으로, 구하면 식사 후 라멘은 20:00 무렵\n같은 건물 지하 2층에 치이카와랜드 이케부쿠로점도 있음 (11:00~21:00) — 시간이 남으면',
      address: '池袋PARCO 本館 7F',
      url: 'https://l-tike.com/event/mevent/?mid=704741',
    },
    'demo-170': {
      hours: '11:00~20:00',
      reserve: '평소 자유 입장 — 신상품 발매일 등은 LINE 추첨·선착 예약이 필요할 수 있음',
      address: '東京都新宿区新宿3-30-13 新宿マルイ本館 1F',
      url: 'https://chiikawa-info.jp/magical_store/shinjuku/',
    },
    'demo-171': {
      hours: '10:30~20:30',
      reserve: '평소 자유 입장 — 신상품 발매일은 LINE 예약제일 수 있음',
      tips: '키디랜드 신주쿠점 안에 있음\n상품별 1회 계산당 1개 구매 제한이 있을 수 있음',
      address: '東京都新宿区新宿3-23-17 オカダヤビル 2F',
    },
    'demo-173': {
      hours: '11:00~20:00 (최종 입장 19:30)',
      reserve: '오픈~15:00: 우선 입장권(노벨티 + 1,000엔 구매권, Japanticket) 소지자 우선\n15:00 이후: 공식 X(@chiikawabakery)의 디지털 정리권, 14:50 부터 발급\n1월분 우선 입장권 판매 일정은 확인 못함 — 공식 사이트 확인',
      tips: '13:30 방문은 우선 입장권이 있어야 안정적 — 없으면 자리가 날 때만 입장 가능\n못 들어가면 치이카와랜드를 먼저 보고 14:50 에 디지털 정리권 → 15:00 이후 재도전 (15:30 출발 전까지)\n호출 후 15분 안에 매장 도착해야 함',
      address: '東京都渋谷区神宮前4-30-3 東急プラザ表参道「オモカド」3F',
      url: 'https://chiikawabakery.jp/reservation/',
    },
    'demo-174': {
      hours: '11:00~20:00',
      reserve: '평소 자유 입장 — 신상품 코너는 발매일에 LINE 예약제일 수 있음',
      tips: '키디랜드 하라주쿠점 안에 있음',
      address: '東京都渋谷区神宮前6-1-9 キデイランド原宿店 1F',
    },
    'demo-176': {
      hours: '11:00~22:00 (최종 입장 21:00)',
      reserve: '저녁은 예약 없이 줄 서서 입장 (LivePocket 예약 우선은 11:00~14:00 만)',
      tips: '대기가 길 수 있음 — 9월 16시에 약 60명 대기 사례\n늦어도 20:00 전에는 줄 서기\n굿즈는 식사한 사람만 구매 가능, 1인 1그릇\n종료일 미정 매장 — 방문 전 영업 여부 확인',
      address: '池袋PARCO 本館 8F',
      url: 'https://cafe.parco.jp/event/reservation/chiikawaramenbuta_ikebukuro?area=029688',
    },
    'demo-177': {
      hours: '10:00~22:30 (최종 입장 21:20)',
      price: '온라인 성인 ¥3,400 (15:00 이후) / ¥2,700 (15:00 이전), 현장 구매는 ¥300 추가',
      reserve: '날짜·시간 지정 티켓 — 방문 2주 전 0시(일본 시간) 판매 시작, 1/10 분은 12/27 부터\n일몰 시간대는 빨리 매진되므로 16:00 표를 바로 예매',
      warning: '비·강풍이면 옥상 폐쇄 (46층 실내 전망대는 운영)',
      prepare: '방한 외투·장갑 — 옥상은 바람이 강함',
      tips: '옥상에는 가방·모자·머플러·삼각대·셀카봉 반입 불가, 46층 로커(¥100, 반환식) 이용\n퇴장 후 재입장 불가, 체류 시간 제한 없음\n1/10 일몰은 16:45 무렵 — 16:00 입장이면 낮·일몰·야경 시작까지 볼 수 있음',
      address: '渋谷スクランブルスクエア 14F 입구',
      phone: '03-4221-0229',
      url: 'https://www.shibuya-scramble-square.com/sky/ticket/',
    },
    'demo-97': {
      tips: 'OMO7 이 보내준 1/11 타임테이블 기준 (16:30~16:45)\n프로그램 내용·참가 방법은 체크인 때 스테이 가이드에서 확인',
    },
    'demo-102': {
      reserve: '오픈런 — 고마치도리는 주말·연휴에 매우 혼잡',
      tips: CHIIKAWA_TIPS,
    },
    'demo-106': {
      warning: '실제 철도 건널목 — 차도·선로 안에서 촬영 금지, 현지 경비원 안내 따르기',
      tips: '슬램덩크 오프닝 장면으로 유명한 에노덴 건널목\n열차와 바다가 함께 나오는 구도는 언덕 위 인도 쪽에서',
    },
    'demo-107': {
      tips: '겨울 에노시마 일루미네이션 "쇼난의 보석"(湘南の宝石) — 사무엘 코킹 원·전망등대 일대 (기간·요금 확인)\n에노시마 다리에서 보는 일몰과 후지산 실루엣도 포토존',
    },
    'demo-113': {
      tips: '쇼와 레트로 거리를 재현한 관내가 포토존\n여러 가게를 돌려면 미니 라멘 사이즈로 주문\n입장료·영업시간은 자료별 상이 — 방문 전 확인',
    },
    'demo-125': {
      closed: '화요일 휴원 (공휴일·특별 기간 예외 있음, 방문 전 확인)',
      reserve: '티켓은 날짜 지정 사전 구매제 (해외용 판매 사이트 이용) — 구역별 입장 조건 확인',
      tips: '아이치 엑스포 기념공원 안에 구역이 흩어져 있어 공원 내 이동 시간이 꽤 걸림\n리니모 아이치큐하쿠키넨코엔역 하차',
      prepare: WINTER_PREPARE + ', 티켓 QR, 여권',
    },
    'demo-127': {
      reserve: '13:00 예약 — 입장 시간 엄수',
      tips: '실내 전시라 추운 날 오후 일정으로 좋음',
    },
    'demo-129': {
      tips: '히쓰마부시는 ① 그대로 ② 양념(파·김·와사비) ③ 오차즈케 순으로 세 가지 방식으로 먹고, 마지막은 마음에 든 방식으로\n인기점이라 대기 번호표 발급 후 주변 쇼핑',
    },
    'demo-131': {
      tips: '나고야역 미들랜드 스퀘어 최상층의 야외형 전망 회랑\n운영 종료 시각 전 마지막 입장 시간 확인 (자료별 상이)',
    },
    'demo-133': { warning: SNOW_WARNING, prepare: TOUR_PREPARE, tips: TOUR_TIPS },
    'demo-135': {
      warning: SNOW_WARNING + '\n갓쇼즈쿠리 민가는 실제 주민 거주지 — 사유지 출입·드론 금지',
      tips: '시로야마 전망대에서 마을 전체를 내려다보는 구도가 대표 포토존',
    },
    'demo-139': { warning: SNOW_WARNING, prepare: TOUR_PREPARE + ', 온천용 수건', tips: TOUR_TIPS },
    'demo-141': {
      tips: '일본 3대 명천 중 하나로 꼽히는 온천 마을\n족욕 시설이 곳곳에 있어 짧은 시간에도 즐길 수 있음',
      prepare: '작은 수건, 문신이 있으면 입욕 가능 여부 확인',
    },
    'demo-149': {
      tips: '천수각(대천수)은 목조 복원 공사로 내부 입장 불가 상태가 이어지고 있음 — 혼마루고텐(본환어전) 관람이 중심\n짐은 숙소에 맡기고 가볍게',
      hours: '자료별 상이 — 방문 전 공식 사이트 확인',
    },
    'demo-154': {
      tips: '대한항공은 주부국제공항 제1터미널\n출국 전 면세 구역 쇼핑 시간 고려',
      prepare: '여권, 전자항공권, 액체류 기내 반입 규정 확인',
    },
  };

  /** 샘플 TIP 생성 (rev·확인일·source 부착) */
  window.buildDemoTip = function (id) {
    const t = window.DEMO_TIPS[id];
    if (!t) return undefined;
    return Object.assign(JSON.parse(JSON.stringify(t)), {
      rev: window.DEMO_TIPS_REV,
      updatedAt: window.DEMO_TIPS_UPDATED,
      source: 'demo',
    });
  };

  /* ---------- 좌표 (지도 경로용 근사값) ---------- */
  const P = {
    ICN: [37.4692, 126.4335], CTS: [42.7752, 141.6923],
    OTARU_ST: [43.1979, 140.9937], DORMY: [43.1972, 140.9948],
    CHII_OTARU: [43.1918, 141.0045], KAMAEI: [43.1938, 141.0030], LETAO: [43.1903, 141.0075],
    ORGEL: [43.1895, 141.0085], CANAL: [43.1993, 141.0008], KUROSAWA: [43.1966, 140.9985],
    KITAICHI: [43.1945, 141.0028], TEMIYA: [43.1983, 140.9985],
    SAPPORO_ST: [43.0687, 141.3508], SUSUKINO_ST: [43.0556, 141.3530], QUINTESSA: [43.0528, 141.3548],
    HITSUJIZA: [43.0540, 141.3520], NIKKA: [43.0555, 141.3535], TANUKI: [43.0580, 141.3520],
    PARFAIT: [43.0548, 141.3510], SHIROI: [43.0886, 141.2715], RAMEN_YOKOCHO: [43.0552, 141.3542],
    CLOCK: [43.0625, 141.3536], TVTOWER: [43.0611, 141.3564], KANIZA: [43.0545, 141.3550],
    DONKI_SAP: [43.0577, 141.3555], ODORI_BUS: [43.0598, 141.3505],
    ASAHIYAMA: [43.7684, 142.4799], SHIROHIGE: [43.4795, 142.6380], XTREE: [43.5560, 142.4250],
    SHIKISAI: [43.4765, 142.4710], TAKUSHINKAN: [43.5400, 142.4380], BIEI_ST: [43.5910, 142.4625], NINGLE: [43.3200, 142.3540],
    SUMIRE: [43.0546, 141.3518], JINGU: [43.0540, 141.3080],
    MARUYAMA: [43.0560, 141.3170], PARCO_SAP: [43.0589, 141.3530],
    IZAKAYA_SAP: [43.0560, 141.3540],
    HND: [35.5494, 139.7798], JUJO: [35.7600, 139.7220], JUJO_GINZA: [35.7592, 139.7212],
    KAWAGOE_ST: [35.9070, 139.4826], CHII_KAWAGOE: [35.9225, 139.4830], TOKI: [35.9245, 139.4832],
    UNAGI: [35.9205, 139.4850], KASHIYA: [35.9265, 139.4810], HIKAWA: [35.9283, 139.4885],
    GINZA: [35.6717, 139.7650], ROPPONGI: [35.6595, 139.7300],
    SHIBA: [35.6567, 139.7480],
    SEIBU_IKE: [35.7287, 139.7117], PARCO_IKE: [35.7302, 139.7118],
    MARUI_SHIN: [35.6906, 139.7048], OKADAYA: [35.6932, 139.7018],
    OMOKADO: [35.6686, 139.7055], KIDDY_HARA: [35.6676, 139.7060],
    SHIBUYA_SKY: [35.6584, 139.7022],
    OMO7: [35.4440, 139.6370], CHINATOWN: [35.4425, 139.6450], AKARENGA: [35.4527, 139.6425],
    NOGE: [35.4495, 139.6295], KAMAKURA_ST: [35.3192, 139.5503], CHII_KAMA: [35.3212, 139.5518],
    HACHIMANGU: [35.3259, 139.5564], SHIRASU: [35.3200, 139.5510], DAIBUTSU: [35.3167, 139.5358],
    KOKOMAE: [35.3065, 139.5005], ENOSHIMA: [35.2995, 139.4800], YOKOHAMA_ST: [35.4658, 139.6223],
    RAMEN_MUSEUM: [35.5100, 139.6150], SHINYOKO_ST: [35.5070, 139.6175],
    NAGOYA_ST: [35.1709, 136.8815], IBIS: [35.1690, 136.8850], NORITAKE: [35.1803, 136.8810],
    BASELAYER: [35.1680, 136.9050], GHIBLI: [35.1700, 137.0870], HORAIKEN: [35.1665, 136.9075],
    MIDLAND: [35.1700, 136.8855], MIRAI: [35.1723, 136.9083], TAKAYAMA: [36.1400, 137.2600],
    SHIRAKAWA: [36.2570, 136.9060], YABATON: [35.1630, 136.9055], MAGOME: [35.5270, 137.5650],
    GERO: [35.8060, 137.2440], DONKI_SAKAE: [35.1692, 136.9095], KISHIMEN: [35.1675, 136.9065],
    YAMACHAN: [35.1662, 136.9085], CASTLE: [35.1856, 136.8992], OSU: [35.1595, 136.9020],
    NGO: [34.8584, 136.8054],
  };

  /**
   * 샘플 일정. rows = [id, day, time, category, title, memo, recommended, geo]
   * id 는 'demo-N' 으로 고정 — 일정을 옮겨도 바꾸지 않음 (§9)
   */
  window.createDemoPlan = function () {
    const C = window.TRIP_CONFIG;
    const rows = [
      // Day 1 — 1/2 (토) 인천 → 신치토세 → 오타루
      [1, 1, '06:00', 'MOVE', '인천공항 제2터미널 도착 · 체크인', '출발 2시간 전 도착 (대한항공은 T2)', true, P.ICN],
      [2, 1, '08:00', 'MOVE', '대한항공 인천 → 신치토세 (08:00~10:45)', 'ICN→CTS 약 2시간 45분', false, P.ICN],
      [3, 1, '11:00', 'MOVE', '신치토세공항 도착 · 입국심사', '입국심사 후 국내선 터미널로 도보 이동', false, P.CTS],
      [4, 1, '11:15', 'ETC', 'ANA 기념품점 구경 (국내선 터미널)', '약 30분', false, P.CTS],
      [5, 1, '11:50', 'MOVE', 'JR 쾌속 에어포트 → 오타루', '신치토세공항→오타루 약 75분 (직통 아니면 삿포로 환승)', true, P.OTARU_ST],
      [6, 1, '13:10', 'HOTEL', '도미 인 프리미엄 오타루 · 짐 맡기기', '오타루역 앞 도보 1분, 조식 포함 1박', false, P.DORMY],
      [9, 1, '13:40', 'FOOD', '점심: 가마에이 오뎅(어묵) 공장직매점', '역→도보 약 15분, 갓 튀긴 어묵으로 점심', false, P.KAMAEI],
      [8, 1, '14:30', 'TOUR', '치이카와 모구모구 혼포 오타루점 + 치이카와 베이커리(베이비카스테라)', '계속 도전 — 대기 길면 오르골당 들렀다 재도전, 60~120분 예상', false, P.CHII_OTARU],
      [11, 1, '16:30', 'TOUR', '오타루 오르골당 본관', '치이카와→도보 약 5분, 증기시계 포토존', false, P.ORGEL],
      [12, 1, '18:00', 'TOUR', '오타루 운하 야경 산책', '오르골당→도보 약 15분, 가스등 포토존', false, P.CANAL],
      [13, 1, '19:00', 'FOOD', '저녁: 와규 쿠로사와', '운하→도보 이동', false, P.KUROSAWA],
      [14, 1, '21:00', 'HOTEL', '체크인 · 대욕장에서 피로 풀기', '휴식 및 취침', false, P.DORMY],

      // Day 2 — 1/3 (일) 오타루 → 삿포로
      [15, 2, '08:00', 'FOOD', '아침: 도미 인 호텔 조식', '조식 포함', false, P.DORMY],
      [16, 2, '08:30', 'HOTEL', '체크아웃 · 프런트에 짐 맡기기', '르타오 오픈런 위해 일찍, 15:00 스스키노 도착 목표', false, P.DORMY],
      [10, 2, '09:00', 'TOUR', '르타오 본점 오픈런', '역→도보 약 20분, 오후는 혼잡 — 오픈 직후 여유롭게 먹기', false, P.LETAO],
      [17, 2, '10:20', 'TOUR', '(A안 · 어제 못 갔으면) 치이카와 모구모구 혼포 오타루점', '어제 방문했으면 B안으로', false, P.CHII_OTARU],
      [18, 2, '10:20', 'TOUR', '(B안 · 어제 다녀왔으면) 기타이치 글라스 3호관 · 사카이마치 거리', '석유램프 홀 카페 포토존', true, P.KITAICHI],
      [157, 2, '12:30', 'TOUR', '철길 포토존: 구 데미야선 산책로 (旧手宮線)', '미나미오타루역 쪽 정확한 스폿 미확인 — 대체 포토존, 오타루역→도보 약 10분', false, P.TEMIYA],
      [20, 2, '13:30', 'MOVE', '짐 찾기 → JR 오타루 → 삿포로 → 지하철 스스키노', 'JR 쾌속 약 35분 + 난보쿠선 2정거장', true, P.SAPPORO_ST],
      [21, 2, '14:45', 'HOTEL', '퀸테사 호텔 삿포로 스스키노 63 체크인', '5박(1/3~1/8), 조식 없음', false, P.QUINTESSA],
      [24, 2, '17:00', 'ETC', '다누키코지 상점가 산책·쇼핑', '숙소→도보 약 10분, 아케이드라 눈 와도 OK', true, P.TANUKI],
      [23, 2, '19:30', 'TOUR', '스스키노 니카 간판 교차로 포토존', '삿포로 대표 야경 스폿, 저녁 전 들르기', true, P.NIKKA],
      [22, 2, '20:00', 'FOOD', '저녁: 징기스칸 히츠지자', '니카 간판→도보 이동', false, P.HITSUJIZA],
      [25, 2, '21:45', 'FOOD', '디저트: 시메 파르페 (스스키노 파르페 전문점)', '삿포로 밤 디저트 문화, 대기 고려', true, P.PARFAIT],
      [26, 2, '22:45', 'HOTEL', '숙소 복귀 · 휴식', '', true, P.QUINTESSA],

      // Day 3 — 1/4 (월) 삿포로 시내
      [27, 3, '10:00', 'TOUR', '시로이 코이비토 파크', '스스키노→오도리 환승→도자이선 미야노사와 약 25분', true, P.SHIROI],
      [28, 3, '12:30', 'FOOD', '점심: 원조 라멘 요코초 (스스키노)', '미야노사와→스스키노 약 30분', true, P.RAMEN_YOKOCHO],
      [29, 3, '14:00', 'TOUR', '삿포로 시계탑', '외관 포토존, 길 건너편에서 촬영', true, P.CLOCK],
      [30, 3, '14:40', 'TOUR', '오도리 공원 · 삿포로 TV 타워 전망대', '시계탑→도보 약 5분', true, P.TVTOWER],
      [31, 3, '16:00', 'ETC', '삿포로역 쇼핑 (다이마루·스텔라플레이스)', '오도리→도보/지하철 약 10분', true, P.SAPPORO_ST],
      [32, 3, '18:00', 'FOOD', '저녁: 카니자 (All you can eat crab KANIZA Sapporo)', '게 무제한, 삿포로역→지하철 스스키노', false, P.KANIZA],
      [33, 3, '19:45', 'ETC', '돈키호테 다누키코지 · 내일 투어 간식 구입', '간단한 저녁 일정, 핫팩·간식', true, P.DONKI_SAP],
      [34, 3, '20:30', 'HOTEL', '숙소 복귀 · 일찍 취침', '내일 07:20 오도리공원 집결', true, P.QUINTESSA],

      // Day 4 — 1/5 (화) 버스투어 ① 아사히야마·비에이
      [35, 4, '06:55', 'MOVE', '숙소 출발 → 오도리공원 집결지', '스스키노→오도리 도보 약 15분 (눈길)', true, P.QUINTESSA],
      [36, 4, '07:20', 'MOVE', '버스투어 집결 (오도리공원, 07:30 출발)', '07:20까지 집결', false, P.ODORI_BUS],
      [37, 4, '10:30', 'TOUR', '아사히야마 동물원', '투어 일정 (시각은 예상)', false, P.ASAHIYAMA],
      [38, 4, '13:30', 'TOUR', '흰수염폭포 (시로히게 폭포)', '투어 일정', false, P.SHIROHIGE],
      [39, 4, '14:30', 'TOUR', '크리스마스트리 나무 (비에이)', '투어 일정', false, P.XTREE],
      [40, 4, '15:10', 'TOUR', '사계채의 언덕 (시키사이노오카)', '투어 일정', false, P.SHIKISAI],
      [41, 4, '18:15', 'MOVE', '스스키노역 하차 (18:00~18:30)', '', false, P.SUSUKINO_ST],
      [42, 4, '18:45', 'FOOD', '저녁: 미소라멘 스미레 스스키노점', '삿포로 미소라멘 대표 가게', true, P.SUMIRE],
      [43, 4, '20:00', 'HOTEL', '숙소 복귀 · 스파에서 휴식', '', true, P.QUINTESSA],

      // Day 5 — 1/6 (수) 버스투어 ② 비에이·후라노 (체류 시간은 투어 안내, 도착 시각은 예상)
      [45, 5, '08:10', 'ETC', '숙소 출발 · 편의점 아침거리·간식 챙기기', '스스키노→TV 타워 도보 약 15분 (눈길), 점심은 13시 무렵', true, P.QUINTESSA],
      [46, 5, '08:40', 'MOVE', '버스투어 집결 (삿포로 TV 타워 아래, 08:50 출발)', '삿포로 투어리스트 인포메이션 센터 앞, 08:40까지 집결', false, P.TVTOWER],
      [48, 5, '11:20', 'TOUR', '크리스마스트리 나무', '투어 일정 35분 (시각은 예상)', false, P.XTREE],
      [181, 5, '12:10', 'TOUR', '탁신관 (拓真館)', '투어 일정 30분 (시각은 예상)', false, P.TAKUSHINKAN],
      [182, 5, '13:00', 'FOOD', '점심: 비에이역 주변 자유시간', '투어 일정 60분 (시각은 예상), 가게 미정', false, P.BIEI_ST],
      [49, 5, '14:30', 'TOUR', '흰수염폭포', '투어 일정 25분 (시각은 예상)', false, P.SHIROHIGE],
      [51, 5, '15:55', 'TOUR', '닝구르 테라스', '투어 일정 50분 (시각은 예상), 해 질 무렵 조명', false, P.NINGLE],
      [53, 5, '18:30', 'MOVE', '삿포로 TV 타워 도착 (18:30~19:00)', '', false, P.TVTOWER],
      [52, 5, '19:15', 'FOOD', '저녁: 오도리·다누키코지 주변', '가게 미정, TV 타워→숙소 가는 길', true, P.TANUKI],
      [54, 5, '20:30', 'HOTEL', '숙소 복귀 · 휴식', '다누키코지→도보 약 10분', false, P.QUINTESSA],

      // Day 6 — 1/7 (목) 삿포로 시내 (추천)
      [158, 6, '10:45', 'FOOD', '아침 겸 점심: 수프카레 오픈런 (스스키노, 상호 미정)', '대부분 11:00 오픈 — 오픈 15분 전 도착', false, null],
      [55, 6, '12:30', 'TOUR', '홋카이도 신궁 · 마루야마 공원 설경', '도자이선 마루야마코엔역→도보 약 15분', true, P.JINGU],
      [56, 6, '14:00', 'FOOD', '카페: 마루야마 카페 거리 디저트', '신궁→도보 약 10분, 점심은 수프카레로 해결해 가볍게', true, P.MARUYAMA],
      [159, 6, '15:30', 'ETC', '치이카와랜드 삿포로 파르코점 (본관 지하 2층)', '마루야마코엔→도자이선 오도리역 직결, 삿포로역 아님', false, P.PARCO_SAP],
      [59, 6, '18:30', 'FOOD', '저녁: 스스키노 해산물 이자카야 (로바타야키)', '파르코→도보 약 10분, 그 전까지 오도리·다누키코지 쇼핑', true, P.IZAKAYA_SAP],
      [60, 6, '20:30', 'HOTEL', '숙소 복귀 · 짐 정리', '내일 체크아웃', true, P.QUINTESSA],

      // Day 7 — 1/8 (금) 삿포로 → 신치토세 → 하네다 → 주조
      [61, 7, '10:30', 'HOTEL', '체크아웃', '', false, P.QUINTESSA],
      [63, 7, '10:45', 'MOVE', '지하철 → 삿포로역 → JR 쾌속 에어포트 → 신치토세공항', '삿포로역→공항 약 37분, 점심은 공항에서', true, P.CTS],
      [62, 7, '12:00', 'FOOD', '점심: 수프카레 GARAKU 신치토세공항점', '국내선 터미널 3층, 보안검색 전 · 11~15시 혼잡', false, P.CTS],
      [64, 7, '13:15', 'ETC', '국내선 터미널 둘러보기 · ANA 기념품점 재방문', '로이스 초콜릿 월드·라멘 도장 등', false, P.CTS],
      [65, 7, '15:00', 'MOVE', '보안검색 · 탑승구 이동', '출발 45분 전', true, P.CTS],
      [66, 7, '15:45', 'MOVE', 'JAL 신치토세 → 하네다 (15:45~17:35)', '하네다 제1터미널 도착', false, P.CTS],
      [67, 7, '17:35', 'MOVE', '하네다공항 도착', '', false, P.HND],
      [68, 7, '18:00', 'MOVE', '하네다 → 주조역 (게이큐·JR)', '시나가와→이케부쿠로→사이쿄선 주조, 약 70분', true, P.JUJO],
      [69, 7, '19:15', 'HOTEL', '주조역 인근 민박 체크인 (3박)', '정확한 위치 미정', false, P.JUJO],
      [70, 7, '19:45', 'FOOD', '저녁: 주조 긴자 상점가 주변', '숙소 근처 레트로 상점가 — 시내까지 가지 않고 가볍게', true, P.JUJO_GINZA],

      // Day 8 — 1/9 (토) 가와고에
      [71, 8, '08:50', 'MOVE', '주조 → JR 사이쿄선 → 가와고에', '환승 없이 약 40분, 역→버스/도보 약 15분', true, P.KAWAGOE_ST],
      [72, 8, '10:00', 'TOUR', '치이카와 모구모구 혼포 가와고에점 (오픈런)', '오픈 시간 맞춰, 무리하지 않기', false, P.CHII_KAWAGOE],
      [73, 8, '11:30', 'TOUR', '도키노카네(시간의 종) · 구라즈쿠리 거리', '에도 거리 포토존', true, P.TOKI],
      [74, 8, '12:15', 'FOOD', '점심: 가와고에 장어덮밥', '가와고에 명물 우나기', true, P.UNAGI],
      [75, 8, '13:45', 'TOUR', '가시야 요코초 (과자 골목)', '막과자·고구마 간식', true, P.KASHIYA],
      [76, 8, '14:45', 'TOUR', '가와고에 히카와 신사', '도미 오미쿠지, 도보 약 15분', true, P.HIKAWA],
      [77, 8, '16:00', 'MOVE', '가와고에 → 긴자 (도부 도조선 · 마루노우치선)', '이케부쿠로 환승, 약 60분', false, P.GINZA],
      [160, 8, '17:00', 'TOUR', '긴자 산책', '와코 시계탑·주오도리, 저녁 전 가볍게', false, P.GINZA],
      [161, 8, '18:00', 'TOUR', '롯폰기 도쿄 타워 포토 스팟 (롯폰기 힐스 게야키자카)', '긴자→히비야선 롯폰기 약 10분', false, P.ROPPONGI],
      [78, 8, '19:00', 'FOOD', '저녁: 스시 오마카세 (도쿄 시내, 상호 미정)', '예약 시간 엄수 — 롯폰기에서 이동 시간 확인', false, null],
      [79, 8, '21:00', 'HOTEL', '숙소 복귀 · 휴식', '도심→주조 약 40분', true, P.JUJO],

      // Day 9 — 1/10 (일) 도쿄 치이카와 투어: 신주쿠 → 하라주쿠 → 시부야 → 이케부쿠로
      [165, 9, '10:20', 'MOVE', '주조 → 신주쿠 (JR 사이쿄선)', '환승 없이 약 15분 + 도보, 11:00 오픈에 맞춤', true, P.JUJO],
      [170, 9, '11:00', 'ETC', '신주쿠 ①: 매지컬 치이카와 스토어 (마루이 본관 1층)', '약 30분, 11:00 오픈런', false, P.MARUI_SHIN],
      [171, 9, '11:35', 'ETC', '신주쿠 ②: 치이카와랜드 (오카다야 빌딩 2층)', '약 25분, 마루이→도보 약 5분', false, P.OKADAYA],
      [179, 9, '12:00', 'FOOD', '점심: 신주쿠역 동쪽 출구 주변', '약 60분, 가게 미정. 저녁이 라멘이라 다른 메뉴 추천', false, P.OKADAYA],
      [172, 9, '13:05', 'MOVE', '신주쿠 → 하라주쿠 (JR 야마노테선)', '도보 포함 약 25분', true, P.OMOKADO],
      [173, 9, '13:30', 'ETC', '하라주쿠 ①: 치이카와 베이커리 (오모카도 3층)', '약 45분. 15시 전은 우선 입장권 소지자 우선, 못 들어가면 ② 먼저', false, P.OMOKADO],
      [174, 9, '14:20', 'ETC', '하라주쿠 ②: 치이카와랜드 (키디랜드 하라주쿠점)', '약 40분 + 여유 30분(베이커리 재도전: 14:50 정리권)', false, P.KIDDY_HARA],
      [175, 9, '15:30', 'MOVE', '하라주쿠 → 시부야 스카이', '전철 한 정거장 또는 도보 약 20분, 16:00 입장 시간 엄수', true, P.SHIBUYA_SKY],
      [177, 9, '16:00', 'TOUR', '시부야 스카이 (일몰)', '약 75분, 일몰 16:45 무렵. 티켓은 12/27부터 판매. 17:00 포켓 정리권 신청', false, P.SHIBUYA_SKY],
      [180, 9, '17:20', 'MOVE', '시부야 → 이케부쿠로 (JR 사이쿄선 · 야마노테선)', '도보 포함 약 40분', true, P.SEIBU_IKE],
      [166, 9, '18:00', 'ETC', '이케부쿠로 ①: 치이카와 포켓 팝업 (세이부 1층)', '약 40분, 20:00 마감이라 먼저. 정리권 + 일본 번호 SMS 인증 필수(TIP)', false, P.SEIBU_IKE],
      [168, 9, '18:45', 'ETC', '이케부쿠로 ②: 치이카와 레스토랑 (파르코 7층)', '굿즈숍 약 30분(21:00 마감). 좌석 매진 — 취소표가 있으면 식사 60분', false, P.PARCO_IKE],
      [176, 9, '19:20', 'FOOD', '저녁: 치이카와 라멘 부타 (이케부쿠로 파르코 8층)', '대기 포함 약 90분, 예약 없이 줄 서기. 최종 입장 21:00', false, P.PARCO_IKE],
      [178, 9, '21:00', 'HOTEL', '숙소 복귀 · 휴식 (이케부쿠로 → 주조)', 'JR 사이쿄선 약 10분 + 도보', true, P.JUJO],

      // Day 10 — 1/11 (월·성인의 날) 도쿄 → 요코하마 (OMO7 타임테이블 우선)
      [92, 10, '09:30', 'MOVE', '체크아웃 → 하마마쓰초 (JR 사이쿄선 · 게이힌토호쿠선)', '아카바네 환승 약 45분, 큰 짐은 역 코인로커', false, P.JUJO],
      [83, 10, '10:30', 'TOUR', '도쿄 타워 포토존 (시바공원)', '하마마쓰초→도보 약 15분', false, P.SHIBA],
      [162, 10, '11:40', 'MOVE', '하마마쓰초 → 간나이 (JR 게이힌토호쿠 · 네기시선)', '환승 없이 약 50분, 14:00 체크인 목표', false, P.OMO7],
      [93, 10, '12:35', 'HOTEL', 'OMO7 요코하마 · 짐 맡기기', '간나이역 앞, 조식 포함 2박', false, P.OMO7],
      [94, 10, '12:45', 'FOOD', '점심: 요코하마 차이나타운', '간나이→도보 약 10분, 14:00 체크인에 맞춰 1시간 내로', true, P.CHINATOWN],
      [96, 10, '14:00', 'HOTEL', 'OMO7 요코하마 체크인 · 스테이 가이드 & 관내 투어', '약 30분 (퍼블릭 스페이스·카페·객실)', false, P.OMO7],
      [95, 10, '14:40', 'TOUR', '야마시타 공원 → 아카렌가 창고', '숙소→도보 약 15분, 16:30 전 숙소 복귀', true, P.AKARENGA],
      [97, 10, '16:30', 'ETC', 'OMO 액티비티 "Noge Hopping Selection" (16:30~16:45)', 'OMO7 타임테이블', false, P.OMO7],
      [98, 10, '17:30', 'FOOD', '저녁: OMO Dining 알라카르트 (17:30~19:30)', '음식·음료 라스트오더 20:00', false, P.OMO7],
      [99, 10, '20:00', 'ETC', 'OMO7 "Elevated Moods, Hama-Night" (20:00~22:30)', 'OMO7 타임테이블', false, P.OMO7],

      // Day 11 — 1/12 (화) 가마쿠라 · 에노시마
      [100, 11, '06:45', 'FOOD', '아침: OMO Dining 모닝 뷔페 (06:45 촬영 타임)', '뷔페 전경 촬영은 06:45, 촬영 안 하면 자유롭게', false, P.OMO7],
      [101, 11, '09:00', 'MOVE', '간나이 → 요코하마 → JR 요코스카선 가마쿠라', '약 40분', true, P.KAMAKURA_ST],
      [102, 11, '10:00', 'TOUR', '치이카와 모구모구 혼포 가마쿠라점 (오픈런)', '고마치도리, 무리하지 않기', false, P.CHII_KAMA],
      [103, 11, '11:30', 'TOUR', '쓰루가오카 하치만구', '고마치도리→도보 약 10분', true, P.HACHIMANGU],
      [104, 11, '12:30', 'FOOD', '점심: 시라스동 (가마쿠라 명물)', '가마쿠라역 주변', true, P.SHIRASU],
      [105, 11, '13:40', 'TOUR', '에노덴 → 하세 · 가마쿠라 대불(고토쿠인)', '가마쿠라→하세 약 5분 + 도보', true, P.DAIBUTSU],
      [106, 11, '15:00', 'TOUR', '가마쿠라코코마에 건널목 (슬램덩크 포토존)', '에노덴 하세→가마쿠라코코마에 약 10분', true, P.KOKOMAE],
      [107, 11, '16:00', 'TOUR', '에노시마 · 일몰과 겨울 일루미네이션', '에노덴 에노시마역→도보, 일몰 약 16시 50분', true, P.ENOSHIMA],
      [108, 11, '18:30', 'MOVE', '에노시마 → 후지사와 → 요코하마', '약 40분', true, P.YOKOHAMA_ST],
      [109, 11, '19:15', 'FOOD', '저녁: 요코하마 이에케이 라멘 (요코하마역 주변)', '요코하마 대표 진한 돈코츠쇼유', true, P.YOKOHAMA_ST],
      [110, 11, '20:30', 'HOTEL', '숙소 복귀 · 휴식', '요코하마→간나이 네기시선 약 5분', true, P.OMO7],

      // Day 12 — 1/13 (수) 요코하마 → 나고야
      [163, 12, '07:30', 'FOOD', '아침: OMO Bakery 또는 OMO Dining 모닝 뷔페', 'Bakery 07:00~09:30 · 뷔페 07:00~10:00(입장 09:30까지)', false, P.OMO7],
      [164, 12, '09:00', 'TOUR', 'OMO 레인저 투어 "Yokohama legacy walk" (09:00~10:10)', 'OMO7 타임테이블', false, P.OMO7],
      [111, 12, '10:30', 'HOTEL', '체크아웃', '11:00까지', false, P.OMO7],
      [112, 12, '10:45', 'MOVE', '간나이 → 신요코하마 (시영 지하철 블루라인)', '환승 없이 약 25분', true, P.RAMEN_MUSEUM],
      [113, 12, '11:15', 'FOOD', '점심: 신요코하마 라멘 박물관', '쇼와 레트로 포토존, 미니 라멘으로 여러 집', false, P.RAMEN_MUSEUM],
      [114, 12, '12:45', 'MOVE', '신요코하마역 도착 (출발 30분 전)', '박물관→역 도보 약 5분', false, P.SHINYOKO_ST],
      [115, 12, '13:18', 'MOVE', '신칸센 신요코하마 → 나고야 (13:18~14:39)', '', false, P.SHINYOKO_ST],
      [116, 12, '14:39', 'MOVE', '나고야역 도착', '', false, P.NAGOYA_ST],
      [117, 12, '15:00', 'HOTEL', '이비스 스타일 나고야 체크인', '나고야역 인근, 조식 없음 1박', false, P.IBIS],
      [118, 12, '15:45', 'TOUR', '노리타케의 숲', '붉은 벽돌 공장·정원 포토존, 역→도보 약 15분', true, P.NORITAKE],
      [119, 12, '17:30', 'HOTEL', '숙소 휴식', '', true, P.IBIS],
      [120, 12, '19:00', 'FOOD', '저녁: 스시 오마카세 (나고야 시내, 상호 미정)', '예약 시간 엄수', false, null],
      [121, 12, '21:00', 'ETC', '가벼운 저녁 산책 · 편의점 들러 숙소 복귀', '내일 아침 숙소 이동', true, P.IBIS],

      // Day 13 — 1/14 (목) 지브리 파크
      [122, 13, '08:00', 'MOVE', '체크아웃 → 사카에로 이동', '나고야→히가시야마선 사카에 약 5분', false, P.IBIS],
      [123, 13, '08:30', 'HOTEL', '베이스 레이어 호텔 유니온 나고야 사카에 · 짐 맡기기', '조식 없음 3박, 체크인 전 짐만 보관', false, P.BASELAYER],
      [124, 13, '08:50', 'MOVE', '사카에 → 후지가오카 → 리니모 → 아이치큐하쿠키넨코엔', '약 50분', true, P.GHIBLI],
      [125, 13, '10:00', 'TOUR', '지브리 파크 입장 (오픈 시간)', '', false, P.GHIBLI],
      [126, 13, '12:00', 'FOOD', '점심: 지브리 파크 내 푸드트럭', '', false, P.GHIBLI],
      [127, 13, '13:00', 'TOUR', '지브리의 대창고 입장 (13:00 예약)', '', false, P.GHIBLI],
      [128, 13, '17:00', 'MOVE', '지브리 파크 퇴장 → 사카에', '약 50분', false, P.GHIBLI],
      [129, 13, '18:00', 'FOOD', '저녁: 히쓰마부시 (아쓰타 호라이켄 마쓰자카야점)', '사카에, 대기 시 번호표', false, P.HORAIKEN],
      [130, 13, '19:30', 'HOTEL', '호텔 체크인', '', false, P.BASELAYER],
      [131, 13, '20:15', 'TOUR', '미들랜드 스퀘어 스카이 프롬나드 야경', '사카에→나고야 히가시야마선 약 5분', false, P.MIDLAND],
      [132, 13, '21:30', 'HOTEL', '숙소 복귀 · 휴식', '내일 07:40 미라이 타워 집결', false, P.BASELAYER],

      // Day 14 — 1/15 (금) 버스투어 ③ 다카야마·시라카와고
      [133, 14, '07:40', 'MOVE', '버스투어 집결 (주부전력 미라이 타워 1층, 07:50 출발)', '숙소→도보', false, P.MIRAI],
      [134, 14, '11:00', 'TOUR', '다카야마 산마치 거리', '투어 일정 (시각은 예상)', false, P.TAKAYAMA],
      [135, 14, '14:00', 'TOUR', '시라카와고 갓쇼즈쿠리 마을', '투어 일정', false, P.SHIRAKAWA],
      [136, 14, '18:40', 'MOVE', '미라이 타워 하차', '', false, P.MIRAI],
      [137, 14, '19:00', 'FOOD', '저녁: 미소카츠 야바톤 야바초 본점', '미라이 타워→도보 약 15분', false, P.YABATON],
      [138, 14, '20:30', 'HOTEL', '숙소 복귀 · 휴식', '', false, P.BASELAYER],

      // Day 15 — 1/16 (토) 버스투어 ④ 마고메주쿠·게로 온천
      [139, 15, '08:15', 'MOVE', '버스투어 집결 (미라이 타워 1층, 08:25 출발)', '숙소→도보', false, P.MIRAI],
      [140, 15, '11:00', 'TOUR', '마고메주쿠', '투어 일정, 나카센도 언덕 숙장 마을', false, P.MAGOME],
      [141, 15, '14:00', 'TOUR', '게로 온천', '투어 일정', false, P.GERO],
      [142, 15, '18:00', 'MOVE', '미라이 타워 하차', '', false, P.MIRAI],
      [143, 15, '18:10', 'ETC', '돈키호테 쇼핑 (약 1시간)', '사카에 지점', false, P.DONKI_SAKAE],
      [144, 15, '19:20', 'HOTEL', '숙소에 짐 두기', '', false, P.BASELAYER],
      [145, 15, '19:40', 'FOOD', '저녁 ①: 기시멘', '나고야 명물 납작우동', false, P.KISHIMEN],
      [146, 15, '20:40', 'FOOD', '저녁 ②: 이자카야 데바사키 (세카이노 야마짱 등)', '나고야식 닭날개 튀김', false, P.YAMACHAN],
      [147, 15, '22:00', 'HOTEL', '숙소 복귀 · 짐 정리', '', false, P.BASELAYER],

      // Day 16 — 1/17 (일) 나고야 → 인천
      [148, 16, '09:30', 'HOTEL', '체크아웃 · 짐 맡기기', '', false, P.BASELAYER],
      [149, 16, '10:00', 'TOUR', '나고야성', '사카에→메이조선 시야쿠쇼역 약 10분', false, P.CASTLE],
      [150, 16, '12:00', 'TOUR', '오스 상점가 · 오스칸논', '쇼핑 (부족하면 여기서 마무리)', false, P.OSU],
      [151, 16, '12:30', 'FOOD', '점심: 오스 상점가 먹거리', '길거리 음식·나고야 명물', true, P.OSU],
      [152, 16, '14:15', 'HOTEL', '호텔에서 짐 찾기', '오스→사카에 도보 약 15분', true, P.BASELAYER],
      [153, 16, '14:45', 'MOVE', '사카에 → 나고야역 → 메이테쓰 μSKY → 주부국제공항', '나고야역→공항 약 30분', true, P.NGO],
      [154, 16, '16:00', 'MOVE', '주부국제공항 도착 (16:30까지)', '출발 2시간 이상 전 도착', false, P.NGO],
      [155, 16, '18:20', 'MOVE', '대한항공 나고야 → 인천 (18:20~20:30)', '', false, P.NGO],
      [156, 16, '20:30', 'ETC', '인천공항 도착 · 여행 끝', '수고했어요!', false, P.ICN],
    ];

    const schedules = rows.map(([n, day, time, category, title, memo, recommended, geo]) => {
      const id = 'demo-' + n;
      const item = { id, day, time, title, category, isCompleted: false };
      if (memo) item.memo = memo;
      if (recommended) item.recommended = true;
      if (geo) item.geo = geo.slice();
      const tip = window.buildDemoTip(id);
      if (tip) item.tip = tip;
      return item;
    });

    return {
      id: C.planId,
      title: C.title,
      startDate: C.startDate,
      endDate: C.endDate,
      totalDays: 16,
      demoRev: window.DEMO_PLAN_REV,
      schedules,
    };
  };
})();
