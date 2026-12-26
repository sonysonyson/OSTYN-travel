/* 여행 스케줄 플래너 — 저장·마이그레이션·렌더·폼·바텀시트·요약·TIP·지도·이벤트 */
(function () {
  'use strict';

  /* =========================================================
     상수 (반드시 plan = load() 보다 먼저 — TDZ 방지)
     ========================================================= */
  const CFG = window.TRIP_CONFIG;
  const CATEGORIES = window.CATEGORIES;
  const TIP_FIELDS = window.TIP_FIELDS;
  const DEMO_TIPS = window.DEMO_TIPS || {};
  const DEMO_TIPS_REV = window.DEMO_TIPS_REV || 1;
  const DEMO_PLAN_REV = window.DEMO_PLAN_REV || 1;
  const MAX_PARKING_SPOTS = window.MAX_PARKING_SPOTS || 5;

  const STORAGE_KEY = `travel-planner:${CFG.slug}`;
  const DAY_KEY = `${STORAGE_KEY}:day`;
  const BACKUP_KEY = `${STORAGE_KEY}:corrupt-backup`;
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const DEFAULT_TIME = '09:00';
  const DEFAULT_CAT = 'TOUR';
  const TITLE_MAX = 60;
  const MEMO_MAX = 100;
  const STALE_DAYS = 30;
  const TOAST_MS = 2000;
  const LONG_HOP_KM = 80;          // 이 거리 이상은 점선(항공·장거리 버스)
  const SAME_SPOT_KM = 0.06;       // 연속 일정이 이 거리 안이면 지도에서 한 지점으로 묶음
  const MAX_ROUTE_POINTS = 10;     // 구글 지도 경로 링크 지점 수 제한
  const MEAL_PREFIX = /^(아침\s*겸\s*점심|아침|점심|저녁(\s*[①②③]+)?|디저트)\s*:\s*/;
  const PLAN_PREFIX = /^\((?:[AB]안|A·B안 공통)[^)]*\)\s*/;
  const RESCHEDULE_FIELDS = ['day', 'time', 'title', 'category', 'memo', 'recommended', 'geo'];
  const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

  /** 샘플 문구를 바꿀 때 옛 문구를 넣는다: { 'demo-N': ['옛 제목', ...] } (§9) */
  const OUTDATED_DEMO_TEXT = { title: {}, memo: {} };

  /**
   * 샘플 일정 구성 변경 이력 (§9). 키 = 새 DEMO_PLAN_REV
   * 예) 2: { remove: ['demo-17'], reschedule: ['demo-30'], add: ['demo-157'] }, // 2027-01-01 사유
   */
  const DEMO_PLAN_MIGRATIONS = {
    // 2026-12-25 사용자 수정 요청: Day1·2·6~12 재구성, OMO7 타임테이블 우선
    2: {
      remove: ['demo-7', 'demo-19', 'demo-57', 'demo-58', 'demo-80', 'demo-82', 'demo-85', 'demo-86', 'demo-90', 'demo-91'],
      reschedule: [
        'demo-8', 'demo-9', 'demo-10', 'demo-11', 'demo-16', 'demo-22', 'demo-23', 'demo-24', 'demo-25', 'demo-26',
        'demo-55', 'demo-56', 'demo-59', 'demo-62', 'demo-63', 'demo-64', 'demo-77', 'demo-78', 'demo-79',
        'demo-81', 'demo-83', 'demo-84', 'demo-87', 'demo-88', 'demo-89', 'demo-92', 'demo-93', 'demo-94',
        'demo-95', 'demo-96', 'demo-97', 'demo-98', 'demo-99', 'demo-100', 'demo-111', 'demo-112', 'demo-113',
      ],
      add: ['demo-157', 'demo-158', 'demo-159', 'demo-160', 'demo-161', 'demo-162', 'demo-163', 'demo-164'],
    },
    // 2026-12-27 사용자 수정 요청: Day9(1/10) 이케부쿠로→신주쿠→하라주쿠→시부야 치이카와 투어로 교체
    3: {
      remove: ['demo-81', 'demo-84', 'demo-87', 'demo-88', 'demo-89'],
      add: [
        'demo-165', 'demo-166', 'demo-167', 'demo-168', 'demo-169', 'demo-170', 'demo-171',
        'demo-172', 'demo-173', 'demo-174', 'demo-175', 'demo-176', 'demo-177', 'demo-178',
      ],
    },
    // 2026-12-27 사용자 수정 요청: Day9 순서를 신주쿠→하라주쿠→시부야→이케부쿠로로 변경
    4: {
      remove: ['demo-167', 'demo-169'],
      reschedule: [
        'demo-165', 'demo-166', 'demo-168', 'demo-170', 'demo-171', 'demo-172',
        'demo-173', 'demo-174', 'demo-175', 'demo-176', 'demo-177', 'demo-178',
      ],
      add: ['demo-179', 'demo-180'],
    },
    // 2026-12-27 사용자 수정 요청: Day5(1/6) 버스투어 시간·코스 변경 (TV 타워 08:40 집결), 니조시장 삭제
    5: {
      remove: ['demo-44', 'demo-47', 'demo-50'],
      reschedule: ['demo-45', 'demo-46', 'demo-48', 'demo-49', 'demo-51', 'demo-52', 'demo-53', 'demo-54'],
      add: ['demo-181', 'demo-182'],
    },
    // 2026-12-27 사용자 수정 요청: Day9 시부야 스카이 삭제, 하라주쿠→이케부쿠로 시간 재배분
    6: {
      remove: ['demo-175', 'demo-177'],
      reschedule: ['demo-166', 'demo-168', 'demo-174', 'demo-176', 'demo-178', 'demo-180'],
    },
  };

  const MOBILE_MQ = window.matchMedia('(max-width: 899px)');

  const TIP_PLACEHOLDERS = {
    warning: '예: 눈길·빙판길 미끄럼 주의',
    hours: '예: 10:00~18:00 (겨울 단축 영업 확인)',
    closed: '예: 화요일',
    price: '예: 성인 ¥1,000',
    reserve: '예: 공식 사이트 사전 예약 필수',
    parking: '예: 전용 주차장 20대, 1시간 ¥500',
    payment: '예: 현금만 / 교통 IC 카드 가능',
    prepare: '예: 방한 장갑, 핫팩',
    tips: '예: 오픈 직후가 덜 붐빔\n2층 창가가 포토존',
    address: '예: 北海道小樽市堺町7-16',
    navcode: '예: 493 690 123*45',
    phone: '예: +81-134-00-0000',
    url: '예: https://example.com\n(줄바꿈으로 여러 개)',
  };

  /* =========================================================
     DOM
     ========================================================= */
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = {
    logo: $('#logo'), favicon: $('#favicon'),
    title: $('#tripTitle'), period: $('#tripPeriod'),
    btnSummary: $('#btnSummary'), btnSample: $('#btnSample'),
    tabs: $('#tabs'),
    dayHeading: $('#dayHeading'), dayStats: $('#dayStats'), cards: $('#cards'),
    mapPanel: $('#mapPanel'), map: $('#map'), mapEmpty: $('#mapEmpty'), mapCount: $('#mapCount'), routeLink: $('#routeLink'), btnFitAll: $('#btnFitAll'),
    formPanel: $('#formPanel'), formTitle: $('#formTitle'), form: $('#scheduleForm'),
    fTime: $('#fTime'), fTitle: $('#fTitle'), fCost: $('#fCost'), fMemo: $('#fMemo'), fGeo: $('#fGeo'),
    titleError: $('#titleError'), geoError: $('#geoError'), memoCount: $('#memoCount'), costLabel: $('#costLabel'),
    catBadges: $('#catBadges'), btnSubmit: $('#btnSubmit'), btnCancelEdit: $('#btnCancelEdit'),
    btnSheetClose: $('#btnSheetClose'), backdrop: $('#sheetBackdrop'), fab: $('#fab'),
    summaryDialog: $('#summaryDialog'), summaryBody: $('#summaryBody'),
    tipDialog: $('#tipDialog'), tipTitle: $('#tipTitle'), tipBody: $('#tipBody'),
    toast: $('#toast'),
  };

  /* =========================================================
     상태
     ========================================================= */
  let toastTimer = 0;
  let editingId = null;
  let selectedCat = DEFAULT_CAT;
  let tipItemId = null;
  let tipSpots = [];
  let leafletMap = null;
  let mapLayer = null;
  let currentStops = [];
  let markers = [];

  let plan = load();
  let currentDay = loadDay();

  /* =========================================================
     저장 · 마이그레이션
     ========================================================= */
  function isValidPlan(p) {
    return !!p && typeof p === 'object' && Array.isArray(p.schedules) &&
      typeof p.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.startDate) &&
      Number.isFinite(p.totalDays) && p.totalDays >= 1;
  }

  function load() {
    let saved = null;
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (e) {
      saved = null;
    }
    if (!isValidPlan(saved)) {
      if (raw) { // 손상 데이터는 백업만 남기고 샘플로 대체
        try { localStorage.setItem(BACKUP_KEY, raw); } catch (e) { /* 무시 */ }
      }
      const fresh = window.createDemoPlan();
      persist(fresh);
      return fresh;
    }
    saved.schedules = saved.schedules.filter((s) => s && typeof s === 'object' && s.id);
    // 동기화는 try 밖에서 — 이 여행의 저장 데이터일 때만
    if (saved.id === CFG.planId) {
      migrateDemoPlan(saved);
      syncDemoTips(saved);
      persist(saved);
    }
    return saved;
  }

  function migrateDemoPlan(saved) {
    const demo = window.createDemoPlan();
    const demoById = new Map(demo.schedules.map((s) => [s.id, s]));
    const from = Number(saved.demoRev) || 1;

    for (let rev = from + 1; rev <= DEMO_PLAN_REV; rev++) {
      const m = DEMO_PLAN_MIGRATIONS[rev];
      if (!m) continue;
      if (m.remove && m.remove.length) {
        saved.schedules = saved.schedules.filter((s) => !m.remove.includes(s.id));
      }
      (m.reschedule || []).forEach((id) => {
        const cur = saved.schedules.find((s) => s.id === id);
        const next = demoById.get(id);
        if (!cur || !next) return;
        RESCHEDULE_FIELDS.forEach((k) => {
          if (next[k] === undefined) delete cur[k];
          else cur[k] = clone(next[k]);
        });
      });
      (m.add || []).forEach((id) => {
        if (saved.schedules.some((s) => s.id === id) || !demoById.has(id)) return;
        saved.schedules.push(clone(demoById.get(id)));
      });
    }
    if (from < DEMO_PLAN_REV) {
      if (demo.totalDays > saved.totalDays) {
        saved.totalDays = demo.totalDays;
        saved.endDate = toYmd(addDays(parseDate(saved.startDate), saved.totalDays - 1));
      }
      saved.demoRev = DEMO_PLAN_REV;
    }

    // 사용자가 고치지 않은 옛 샘플 문구만 교체
    saved.schedules.forEach((s) => {
      const next = demoById.get(s.id);
      if (!next) return;
      ['title', 'memo'].forEach((k) => {
        const olds = OUTDATED_DEMO_TEXT[k][s.id];
        if (olds && olds.includes(s[k])) s[k] = next[k];
      });
    });
  }

  function syncDemoTips(p) {
    p.schedules.forEach((s) => {
      if (!DEMO_TIPS[s.id] || s.tipDeleted) return;
      const t = s.tip;
      if (!t || (t.source === 'demo' && (Number(t.rev) || 0) < DEMO_TIPS_REV)) {
        s.tip = window.buildDemoTip(s.id);
      }
    });
  }

  function persist(p) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
      return true;
    } catch (e) {
      return false;
    }
  }

  function save() {
    if (!persist(plan)) toast('저장에 실패했습니다. 브라우저 저장 공간을 확인하세요.');
  }

  function loadDay() {
    let d = 1;
    try { d = parseInt(localStorage.getItem(DAY_KEY), 10) || 1; } catch (e) { d = 1; }
    return Math.min(Math.max(d, 1), plan.totalDays);
  }

  function saveDay() {
    try { localStorage.setItem(DAY_KEY, String(currentDay)); } catch (e) { /* 무시 */ }
  }

  /* =========================================================
     유틸
     ========================================================= */
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function parseDate(ymd) { const [y, m, d] = ymd.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function toYmd(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function todayYmd() { return toYmd(new Date()); }
  function dateOfDay(day) { return addDays(parseDate(plan.startDate), day - 1); }
  function shortDate(d) { return `${d.getMonth() + 1}/${d.getDate()}`; }
  function dotDate(d) { return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`; }
  function weekday(d) { return WEEKDAYS[d.getDay()]; }

  function formatTime(hhmm) {
    const [h, m] = String(hhmm || '00:00').split(':').map(Number);
    const ampm = h < 12 ? 'AM' : 'PM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${pad(h12)}:${pad(m || 0)} ${ampm}`;
  }

  function formatCost(n) {
    return `${CFG.currency.symbol}${Math.round(Number(n) || 0).toLocaleString('ko-KR')}`;
  }

  function itemsOfDay(day) {
    return plan.schedules
      .filter((s) => s.day === day)
      .sort((a, b) => a.time.localeCompare(b.time) || a.title.localeCompare(b.title, 'ko'));
  }

  function findItem(id) { return plan.schedules.find((s) => s.id === id); }

  function escapeHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-show'), TOAST_MS);
  }

  function newId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

  function validGeo(g) {
    return Array.isArray(g) && g.length === 2 && g.every(Number.isFinite) &&
      Math.abs(g[0]) <= 90 && Math.abs(g[1]) <= 180;
  }

  function parseGeo(text) {
    const nums = String(text).match(/-?\d+(?:\.\d+)?/g);
    if (!nums || nums.length !== 2) return null;
    const g = nums.map(Number);
    return validGeo(g) ? g : null;
  }

  function distanceKm(a, b) {
    const R = 6371;
    const toRad = (x) => (x * Math.PI) / 180;
    const dLat = toRad(b[0] - a[0]);
    const dLng = toRad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function hasTipContent(tip) {
    if (!tip) return false;
    return TIP_FIELDS.some((f) => String(tip[f.key] || '').trim()) ||
      (CFG.useParkingSpots && Array.isArray(tip.parkingSpots) && tip.parkingSpots.length > 0);
  }

  function daysSince(ymd) {
    if (!ymd) return null;
    const diff = Math.floor((parseDate(todayYmd()) - parseDate(ymd)) / 86400000);
    return Number.isFinite(diff) ? diff : null;
  }

  function mapsLink(query) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  /** 지도 정류장: 좌표가 있는 일정을 시간순으로, 가까운 연속 일정은 한 지점으로 묶음 */
  function buildStops(items) {
    const stops = [];
    items.forEach((s) => {
      if (!validGeo(s.geo)) return;
      const last = stops[stops.length - 1];
      if (last && distanceKm(last.geo, s.geo) < SAME_SPOT_KM) last.items.push(s);
      else stops.push({ geo: s.geo, items: [s] });
    });
    return stops;
  }

  function stopNumberOf(id) {
    const i = currentStops.findIndex((st) => st.items.some((s) => s.id === id));
    return i < 0 ? 0 : i + 1;
  }

  /* =========================================================
     렌더
     ========================================================= */
  function renderHeader() {
    const start = parseDate(plan.startDate);
    const end = dateOfDay(plan.totalDays);
    el.title.textContent = plan.title;
    el.period.textContent = `${dotDate(start)} ~ ${dotDate(end)} · ${plan.totalDays - 1}박 ${plan.totalDays}일`;
    document.title = `${plan.title} | 여행 플래너`;
  }

  function renderTabs() {
    let html = '';
    for (let d = 1; d <= plan.totalDays; d++) {
      const sel = d === currentDay;
      html += `<button type="button" class="tab" role="tab" id="tab-${d}" aria-controls="timeline" aria-selected="${sel}" tabindex="${sel ? 0 : -1}" data-day="${d}">Day ${d} <small>(${shortDate(dateOfDay(d))})</small></button>`;
    }
    html += '<button type="button" class="tab tab--add" data-action="add-day">＋ 일자 추가</button>';
    el.tabs.innerHTML = html;
    scrollTabIntoView();
  }

  /** 선택된 탭이 탭 줄 안에 보이게 — 이미 다 보이면 움직이지 않음 */
  function scrollTabIntoView() {
    const active = el.tabs.querySelector('[aria-selected="true"]');
    if (!active) return;
    // offsetLeft 는 .tabs 가 아닌 바깥 sticky 영역 기준이라 PC(가운데 정렬 여백)에서 어긋남 → 화면 좌표로 계산
    const box = el.tabs.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(el.tabs).paddingLeft) || 0;
    if (tab.left >= box.left + pad && tab.right <= box.right - pad) return;
    const target = el.tabs.scrollLeft + (tab.left - box.left) - (box.width - tab.width) / 2;
    el.tabs.scrollTo({ left: Math.max(0, target) });
  }

  function renderTimeline() {
    const items = itemsOfDay(currentDay);
    const date = dateOfDay(currentDay);
    const done = items.filter((s) => s.isCompleted).length;
    const cost = items.reduce((sum, s) => sum + (Number(s.cost) || 0), 0);
    el.dayHeading.textContent = `Day ${currentDay} · ${shortDate(date)} (${weekday(date)})`;
    el.dayStats.textContent = `일정 ${items.length}개 · 완료 ${done}개 · 예상 비용 ${formatCost(cost)}`;
    document.getElementById('timeline').setAttribute('aria-labelledby', `tab-${currentDay}`);

    currentStops = buildStops(items);

    if (!items.length) {
      el.cards.innerHTML = '<li class="empty">등록된 일정이 없습니다. 새 일정을 추가해보세요!</li>';
      return;
    }
    el.cards.innerHTML = items.map(cardHtml).join('');
  }

  function cardHtml(s) {
    const cat = CATEGORIES[s.category] ? s.category : 'ETC';
    const c = CATEGORIES[cat];
    const n = stopNumberOf(s.id);
    const cost = Number(s.cost) > 0 ? `<p class="card__cost">${escapeHtml(formatCost(s.cost))}</p>` : '';
    const memo = s.memo ? `<p class="card__memo">${escapeHtml(s.memo)}</p>` : '';
    const pin = n ? `<button type="button" class="pin-btn" data-action="locate" data-id="${escapeHtml(s.id)}" aria-label="지도에서 ${n}번 위치 보기" title="지도에서 보기">${n}</button>` : '';
    return `
      <li class="card cat-${cat}${s.isCompleted ? ' is-done' : ''}" data-id="${escapeHtml(s.id)}">
        <label class="check" title="완료 체크">
          <input type="checkbox" data-action="toggle" data-id="${escapeHtml(s.id)}" ${s.isCompleted ? 'checked' : ''} aria-label="${escapeHtml(s.title)} 완료">
          <span aria-hidden="true"></span>
        </label>
        <div class="card__body">
          <div class="card__meta">
            ${pin}
            <time class="card__time" datetime="${escapeHtml(s.time)}">${formatTime(s.time)}</time>
            <span class="tag tag--${cat}">${c.icon} ${escapeHtml(c.label)}</span>
            ${s.recommended ? '<span class="tag tag--rec">추천</span>' : ''}
            ${tipChip(s)}
          </div>
          <h3 class="card__title">${escapeHtml(s.title)}</h3>
          ${memo}${cost}
        </div>
        <div class="card__actions">
          <button type="button" class="btn-sm" data-action="edit" data-id="${escapeHtml(s.id)}">수정</button>
          <button type="button" class="btn-sm btn-sm--danger" data-action="delete" data-id="${escapeHtml(s.id)}">삭제</button>
        </div>
      </li>`;
  }

  function renderCategoryBadges() {
    el.catBadges.innerHTML = Object.entries(CATEGORIES).map(([key, c]) => {
      const on = key === selectedCat;
      return `<button type="button" class="badge" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-cat="${key}" style="--bc: var(--c-${key})">${c.icon} ${escapeHtml(c.label)}</button>`;
    }).join('');
  }

  function render() {
    renderHeader();
    renderTabs();
    renderTimeline();
    renderMap();
  }

  /* =========================================================
     지도 (일자별 이동 경로)
     ========================================================= */
  function ensureMap() {
    if (leafletMap || !window.L) return !!leafletMap;
    leafletMap = window.L.map(el.map, { scrollWheelZoom: false, zoomSnap: 0.5 });
    window.L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTR }).addTo(leafletMap);
    mapLayer = window.L.layerGroup().addTo(leafletMap);
    leafletMap.on('focus', () => leafletMap.scrollWheelZoom.enable());
    leafletMap.on('blur', () => leafletMap.scrollWheelZoom.disable());
    return true;
  }

  function routeUrl(stops) {
    let pts = stops.map((st) => st.geo);
    if (pts.length > MAX_ROUTE_POINTS) {
      const step = (pts.length - 1) / (MAX_ROUTE_POINTS - 1);
      pts = Array.from({ length: MAX_ROUTE_POINTS }, (_, i) => pts[Math.round(i * step)]);
    }
    if (pts.length === 1) return mapsLink(pts[0].join(','));
    return 'https://www.google.com/maps/dir/' + pts.map((g) => `${g[0]},${g[1]}`).join('/') + '/';
  }

  function renderMap() {
    const stops = currentStops;
    el.mapCount.textContent = stops.length ? `${stops.length}곳` : '';
    el.routeLink.hidden = !stops.length;
    if (stops.length) el.routeLink.href = routeUrl(stops);
    el.btnFitAll.hidden = !stops.length || mainCluster(stops).length === stops.length;

    if (!stops.length) {
      el.map.hidden = true;
      el.mapEmpty.hidden = false;
      el.mapEmpty.textContent = '지도 좌표가 있는 일정이 없습니다. 일정에 좌표를 넣으면 이동 경로가 표시됩니다.';
      return;
    }
    if (!window.L) {
      el.map.hidden = true;
      el.mapEmpty.hidden = false;
      el.mapEmpty.textContent = '지도를 불러오지 못했습니다 (네트워크 확인). 아래 링크로 구글 지도에서 경로를 볼 수 있습니다.';
      return;
    }
    el.map.hidden = false;
    el.mapEmpty.hidden = true;
    ensureMap();
    mapLayer.clearLayers();
    markers = [];

    // 경로선: 장거리 구간은 점선
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1].geo;
      const b = stops[i].geo;
      const long = distanceKm(a, b) >= LONG_HOP_KM;
      window.L.polyline([a, b], {
        color: long ? '#8a93b8' : '#5b74f0',
        weight: long ? 2.5 : 4,
        opacity: 0.85,
        dashArray: long ? '6 8' : null,
      }).addTo(mapLayer);
    }

    stops.forEach((st, i) => {
      const first = st.items[0];
      const allDone = st.items.every((s) => s.isCompleted);
      const icon = window.L.divIcon({
        className: 'pin-wrap',
        html: `<span class="pin${allDone ? ' is-done' : ''}" style="--pin: var(--c-${CATEGORIES[first.category] ? first.category : 'ETC'})">${i + 1}</span>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
        popupAnchor: [0, -12],
      });
      const popup = '<div class="map-popup">' + st.items.map((s) =>
        `<div class="${s.isCompleted ? 'is-done' : ''}"><b>${i + 1}. ${formatTime(s.time)}</b>${escapeHtml(s.title)}</div>`
      ).join('') + '</div>';
      const m = window.L.marker(st.geo, { icon, title: `${i + 1}. ${first.title}`, keyboard: true })
        .bindPopup(popup, { maxWidth: 260 })
        .on('click', () => flashCard(first.id))
        .addTo(mapLayer);
      markers.push(m);
    });

    fitMap();
  }

  /** 장거리 구간(점선)으로 나뉜 묶음 중 지점이 가장 많은 묶음 — 기본 화면은 이 동네에 맞춤 */
  function mainCluster(stops) {
    const groups = [[stops[0]]];
    for (let i = 1; i < stops.length; i++) {
      if (distanceKm(stops[i - 1].geo, stops[i].geo) >= LONG_HOP_KM) groups.push([]);
      groups[groups.length - 1].push(stops[i]);
    }
    return groups.reduce((a, b) => (b.length > a.length ? b : a));
  }

  function fitMap(showAll) {
    if (!leafletMap || !currentStops.length || !el.mapPanel.open) return;
    leafletMap.invalidateSize();
    const target = showAll ? currentStops : mainCluster(currentStops);
    if (target.length === 1) {
      leafletMap.setView(target[0].geo, 14, { animate: false });
    } else {
      // 애니메이션 중 화면 크기가 바뀌면 이전 화면에 멈추는 문제가 있어 즉시 이동
      leafletMap.fitBounds(target.map((st) => st.geo), { padding: [28, 28], maxZoom: 15, animate: false });
    }
  }

  function locateOnMap(id) {
    const n = stopNumberOf(id);
    if (!n) return;
    el.mapPanel.open = true;
    el.mapPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!leafletMap || !markers[n - 1]) return;
    requestAnimationFrame(() => {
      leafletMap.invalidateSize();
      leafletMap.setView(currentStops[n - 1].geo, Math.max(leafletMap.getZoom(), 15));
      markers[n - 1].openPopup();
    });
  }

  function flashCard(id) {
    const card = el.cards.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!card) return;
    card.classList.add('is-flash');
    setTimeout(() => card.classList.remove('is-flash'), 1400);
  }

  /* =========================================================
     폼
     ========================================================= */
  function setCategory(key) {
    selectedCat = CATEGORIES[key] ? key : DEFAULT_CAT;
    renderCategoryBadges();
  }

  function hideErrors() {
    el.titleError.hidden = true;
    el.geoError.hidden = true;
    el.fTitle.classList.remove('is-invalid');
    el.fGeo.classList.remove('is-invalid');
  }

  function resetForm() {
    editingId = null;
    el.form.reset();
    el.fTime.value = DEFAULT_TIME;
    el.fCost.value = '';
    el.fGeo.value = '';
    el.memoCount.textContent = '0';
    hideErrors();
    setCategory(DEFAULT_CAT);
    el.formTitle.textContent = `새 일정 등록 · Day ${currentDay}`;
    el.btnSubmit.textContent = '일정 등록';
    el.btnCancelEdit.hidden = true;
  }

  function fillForm(item) {
    editingId = item.id;
    hideErrors();
    el.fTime.value = item.time || DEFAULT_TIME;
    el.fTitle.value = item.title || '';
    el.fCost.value = Number(item.cost) > 0 ? item.cost : '';
    el.fMemo.value = item.memo || '';
    el.fGeo.value = validGeo(item.geo) ? item.geo.join(', ') : '';
    el.memoCount.textContent = String(el.fMemo.value.length);
    setCategory(item.category);
    el.formTitle.textContent = `일정 수정 · Day ${item.day}`;
    el.btnSubmit.textContent = '수정 완료';
    el.btnCancelEdit.hidden = false;
  }

  function onSubmit(e) {
    e.preventDefault();
    hideErrors();
    const title = el.fTitle.value.trim().slice(0, TITLE_MAX);
    if (!title) {
      el.titleError.hidden = false;
      el.fTitle.classList.add('is-invalid');
      el.fTitle.focus();
      return;
    }
    const geoText = el.fGeo.value.trim();
    const geo = geoText ? parseGeo(geoText) : null;
    if (geoText && !geo) {
      el.geoError.hidden = false;
      el.fGeo.classList.add('is-invalid');
      el.fGeo.focus();
      return;
    }
    const costNum = el.fCost.value === '' ? NaN : Number(el.fCost.value);
    const data = {
      time: /^\d{2}:\d{2}$/.test(el.fTime.value) ? el.fTime.value : DEFAULT_TIME,
      title,
      category: selectedCat,
      cost: Number.isFinite(costNum) && costNum > 0 ? Math.round(costNum) : undefined,
      memo: el.fMemo.value.trim().slice(0, MEMO_MAX) || undefined,
      geo: geo || undefined,
    };

    if (editingId) {
      const item = findItem(editingId);
      if (item) {
        Object.keys(data).forEach((k) => {
          if (data[k] === undefined) delete item[k];
          else item[k] = data[k];
        });
      }
      toast('일정을 수정했습니다.');
    } else {
      const item = { id: newId(), day: currentDay, isCompleted: false };
      Object.keys(data).forEach((k) => { if (data[k] !== undefined) item[k] = data[k]; });
      plan.schedules.push(item);
      toast('일정을 등록했습니다.');
    }
    save();
    resetForm();
    render();
    if (MOBILE_MQ.matches) closeSheet();
  }

  /* =========================================================
     모바일 바텀 시트
     ========================================================= */
  function openSheet() {
    if (!MOBILE_MQ.matches) return;
    el.formPanel.classList.add('is-open');
    el.backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => el.fTitle.focus({ preventScroll: true }), 300);
  }

  function closeSheet() {
    el.formPanel.classList.remove('is-open');
    el.backdrop.hidden = true;
    document.body.style.overflow = '';
  }

  /* =========================================================
     요약
     ========================================================= */
  function renderSummary() {
    const all = plan.schedules;
    const done = all.filter((s) => s.isCompleted).length;
    const cost = all.reduce((sum, s) => sum + (Number(s.cost) || 0), 0);
    let html = `
      <div class="summary-stats">
        <div class="summary-stat"><b>${all.length}</b><span>총 일정</span></div>
        <div class="summary-stat"><b>${done}</b><span>완료</span></div>
        <div class="summary-stat"><b>${escapeHtml(formatCost(cost))}</b><span>예상 비용</span></div>
      </div>`;
    for (let d = 1; d <= plan.totalDays; d++) {
      const items = itemsOfDay(d);
      const date = dateOfDay(d);
      html += `<section class="summary-day">
        <button type="button" class="summary-day__title" data-goto="${d}">
          <span>Day ${d} · ${shortDate(date)} (${weekday(date)})</span><small>${items.length}개 ›</small>
        </button>`;
      if (!items.length) {
        html += '<p class="summary-empty">등록된 일정 없음</p>';
      } else {
        html += '<ul class="summary-list">' + items.map((s) => {
          const c = CATEGORIES[s.category] || CATEGORIES.ETC;
          const warn = s.tip && String(s.tip.warning || '').trim() ? ' ⚠️' : '';
          return `<li><time datetime="${escapeHtml(s.time)}">${formatTime(s.time)}</time><span aria-label="${escapeHtml(c.label)}">${c.icon}</span><span class="${s.isCompleted ? 'is-done' : ''}">${escapeHtml(s.title)}${warn}</span></li>`;
        }).join('') + '</ul>';
      }
      html += '</section>';
    }
    el.summaryBody.innerHTML = html;
  }

  /* =========================================================
     TIP
     ========================================================= */
  function tipChip(s) {
    const id = escapeHtml(s.id);
    if (hasTipContent(s.tip)) {
      const warn = String(s.tip.warning || '').trim();
      return `<button type="button" class="tip-chip${warn ? ' tip-chip--warn' : ''}" data-tip="${id}">${warn ? '⚠️' : '💡'} TIP</button>`;
    }
    return `<button type="button" class="tip-chip tip-chip--empty" data-tip="${id}" aria-label="TIP 작성">＋ TIP</button>`;
  }

  function searchKeyword(title) {
    return String(title).replace(PLAN_PREFIX, '').replace(MEAL_PREFIX, '')
      .replace(/\s*\((?:\d{1,2}:\d{2}[^)]*|상호 미정|[^)]*출발[^)]*)\)/g, '').trim();
  }

  function searchUrl(item) {
    const q = `${searchKeyword(item.title)} ${CFG.destination}`;
    return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  }

  function linkify(url) {
    const u = url.trim();
    if (!/^https?:\/\//i.test(u)) return escapeHtml(u);
    return `<a class="link" href="${escapeHtml(u)}" target="_blank" rel="noopener">${escapeHtml(u)}</a>`;
  }

  function tipValueHtml(key, value, item) {
    const v = String(value).trim();
    switch (key) {
      case 'address':
        return `${escapeHtml(v)}<br><a class="link" href="${escapeHtml(mapsLink(v))}" target="_blank" rel="noopener">지도 열기 ↗</a>`;
      case 'navcode':
        return v.split(/\n+/).filter(Boolean).map((code) =>
          `<button type="button" class="btn-sm tip-copy" data-action="tip-copy" data-copy="${escapeHtml(code.trim())}">📋 ${escapeHtml(code.trim())}</button>`
        ).join('');
      case 'phone':
        return `<a class="link" href="tel:${escapeHtml(v.replace(/[^\d+]/g, ''))}">${escapeHtml(v)}</a>`;
      case 'url': {
        const urls = v.split(/\n+/).filter((u) => u.trim());
        return '<ul>' + urls.map((u) => `<li>${linkify(u)}</li>`).join('') + '</ul>';
      }
      default:
        return escapeHtml(v);
    }
  }

  function isPlaceItem(item) {
    return ['FOOD', 'TOUR', 'HOTEL'].includes(item.category) || !!(item.tip && item.tip.address);
  }

  function parkingSpotsHtml(spots) {
    if (!CFG.useParkingSpots || !spots || !spots.length) return '';
    return `<div class="tip-row"><dt>🅿️ 대체 주차장</dt><dd><ul class="spots">${spots.map((p) => `
      <li class="spot"><b>${escapeHtml(p.name)}</b>${p.is24h ? '<span class="tag tag--MOVE">24시간</span>' : ''}
        ${p.maxFee ? `<div>최대요금 ${escapeHtml(p.maxFee)}</div>` : ''}
        ${p.fee ? `<div>요금 ${escapeHtml(p.fee)}</div>` : ''}
        <a class="link" href="${escapeHtml(p.mapUrl || mapsLink(p.name))}" target="_blank" rel="noopener">지도 ↗</a></li>`).join('')}
    </ul></dd></div>`;
  }

  function renderTipView(item) {
    const tip = item.tip;
    el.tipTitle.textContent = `TIP · ${item.title}`;
    if (!hasTipContent(tip)) {
      return `<div class="tip-empty">
        <p>아직 TIP 이 없습니다.<br>영업시간·예약·꿀팁을 적어두면 여행 중 바로 확인할 수 있어요.</p>
        <div class="tip-actions">
          <button type="button" class="btn btn--primary" data-action="tip-edit">TIP 작성하기</button>
          <a class="btn" href="${escapeHtml(searchUrl(item))}" target="_blank" rel="noopener">🔎 정보 검색</a>
        </div></div>`;
    }
    let rows = '';
    TIP_FIELDS.forEach((f) => {
      const v = String(tip[f.key] || '').trim();
      if (!v) return;
      rows += `<div class="tip-row${f.key === 'warning' ? ' tip-row--warn' : ''}"><dt>${f.icon} ${escapeHtml(f.label)}</dt><dd>${tipValueHtml(f.key, v, item)}</dd></div>`;
    });
    if (!String(tip.address || '').trim() && validGeo(item.geo)) {
      rows += `<div class="tip-row"><dt>📍 위치</dt><dd><a class="link" href="${escapeHtml(mapsLink(item.geo.join(',')))}" target="_blank" rel="noopener">지도 열기 ↗</a> <small>(근사 좌표)</small></dd></div>`;
    }
    rows += parkingSpotsHtml(tip.parkingSpots);
    if (CFG.useNavcode && isPlaceItem(item) && !String(tip.navcode || '').trim()) {
      const q = `${searchKeyword(item.title)} ${CFG.destinationLocal} マップコード`;
      rows += `<div class="tip-row"><dt>🧭 내비 코드</dt><dd><a class="link" href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">🔎 검색</a> / <button type="button" class="btn-sm" data-action="tip-edit">입력하기</button></dd></div>`;
    }

    const ago = daysSince(tip.updatedAt);
    const stale = ago !== null && ago > STALE_DAYS;
    const agoText = ago === null ? '' : ago <= 0 ? '오늘' : `${ago}일 전`;
    return `<dl class="tip-rows">${rows}</dl>
      <div class="tip-foot${stale ? ' is-stale' : ''}">
        <div>정보 확인일 <strong>${escapeHtml(tip.updatedAt || '-')}</strong>${agoText ? ` (${agoText})` : ''} · ${tip.source === 'demo' ? '샘플 정보' : '직접 작성'}
          ${stale ? '<br><strong>⚠️ 확인한 지 30일이 지났습니다. 출발 전 다시 확인하세요.</strong>' : ''}</div>
        <div class="tip-foot__btns">
          <a class="btn-sm" href="${escapeHtml(searchUrl(item))}" target="_blank" rel="noopener">🔎 최신 정보 검색</a>
          <button type="button" class="btn-sm" data-action="tip-verify">✓ 오늘 확인함</button>
          <button type="button" class="btn-sm" data-action="tip-edit">수정</button>
          <button type="button" class="btn-sm btn-sm--danger" data-action="tip-delete">삭제</button>
        </div>
      </div>`;
  }

  function spotEditHtml(p, i) {
    return `<div class="spot-edit" data-spot="${i}">
      <input type="text" data-spot-field="name" placeholder="주차장 이름" value="${escapeHtml(p.name || '')}">
      <label><input type="checkbox" data-spot-field="is24h" ${p.is24h ? 'checked' : ''}> 24시간</label>
      <input type="text" data-spot-field="maxFee" placeholder="최대요금 (예: 1일 ¥1,000)" value="${escapeHtml(p.maxFee || '')}">
      <input type="text" data-spot-field="fee" placeholder="요금 (예: 30분 ¥200)" value="${escapeHtml(p.fee || '')}">
      <input type="url" data-spot-field="mapUrl" placeholder="구글 지도 링크 (비우면 이름으로 검색)" value="${escapeHtml(p.mapUrl || '')}">
      <button type="button" class="btn-sm btn-sm--danger" data-action="spot-remove" data-index="${i}">삭제</button>
    </div>`;
  }

  function renderTipForm(item) {
    const tip = item.tip || {};
    el.tipTitle.textContent = `TIP 편집 · ${item.title}`;
    let html = '<form class="tip-form" id="tipForm" novalidate>';
    TIP_FIELDS.forEach((f) => {
      html += `<div class="field"><label for="tip-${f.key}">${f.icon} ${escapeHtml(f.label)}</label>
        <textarea id="tip-${f.key}" name="${f.key}" rows="1" placeholder="${escapeHtml(TIP_PLACEHOLDERS[f.key] || '')}">${escapeHtml(tip[f.key] || '')}</textarea></div>`;
    });
    if (CFG.useParkingSpots) {
      html += `<div class="field"><span class="field__label">🅿️ 대체 주차장 (최대 ${MAX_PARKING_SPOTS}곳)</span>
        <div class="spots" id="spotList">${tipSpots.map(spotEditHtml).join('')}</div>
        <button type="button" class="btn-sm" data-action="spot-add" ${tipSpots.length >= MAX_PARKING_SPOTS ? 'disabled' : ''}>＋ 주차장 추가</button></div>`;
    }
    html += `<p class="field__help">모든 칸을 비우고 저장하면 TIP 이 삭제됩니다.</p>
      <div class="tip-form__actions">
        <button type="button" class="btn" data-action="tip-cancel">취소</button>
        <button type="submit" class="btn btn--primary">저장</button>
      </div></form>`;
    return html;
  }

  function autosize(ta) {
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight + 2}px`;
  }

  function readSpots() {
    const list = el.tipBody.querySelectorAll('[data-spot]');
    tipSpots = Array.from(list).map((row) => ({
      name: row.querySelector('[data-spot-field="name"]').value.trim(),
      is24h: row.querySelector('[data-spot-field="is24h"]').checked,
      maxFee: row.querySelector('[data-spot-field="maxFee"]').value.trim(),
      fee: row.querySelector('[data-spot-field="fee"]').value.trim(),
      mapUrl: row.querySelector('[data-spot-field="mapUrl"]').value.trim(),
    }));
  }

  function setTipMode(mode) {
    const item = findItem(tipItemId);
    if (!item) return;
    if (mode === 'edit') {
      tipSpots = clone((item.tip && item.tip.parkingSpots) || []);
      el.tipBody.innerHTML = renderTipForm(item);
      el.tipBody.querySelectorAll('textarea').forEach(autosize);
      const first = el.tipBody.querySelector('textarea');
      if (first) first.focus();
    } else {
      el.tipBody.innerHTML = renderTipView(item);
    }
    el.tipBody.scrollTop = 0;
  }

  function openTip(id, mode) {
    tipItemId = id;
    setTipMode(mode || 'view');
    if (!el.tipDialog.open) el.tipDialog.showModal();
  }

  function onTipSubmit(e) {
    e.preventDefault();
    const item = findItem(tipItemId);
    if (!item) return;
    const form = e.target;
    const next = {};
    TIP_FIELDS.forEach((f) => {
      const v = form.elements[f.key].value.trim();
      if (v) next[f.key] = v;
    });
    if (CFG.useParkingSpots) {
      readSpots();
      const spots = tipSpots.filter((p) => p.name).slice(0, MAX_PARKING_SPOTS).map((p) => {
        const o = { name: p.name, is24h: !!p.is24h };
        ['maxFee', 'fee', 'mapUrl'].forEach((k) => { if (p[k]) o[k] = p[k]; });
        return o;
      });
      if (spots.length) next.parkingSpots = spots;
    }
    if (!Object.keys(next).length) {
      item.tip = undefined;
      delete item.tip;
      item.tipDeleted = true;
      toast('TIP 을 삭제했습니다.');
    } else {
      item.tip = Object.assign(next, { updatedAt: todayYmd(), source: 'user' });
      item.tipDeleted = false;
      toast('TIP 을 저장했습니다.');
    }
    save();
    renderTimeline();
    setTipMode('view');
  }

  function deleteTip() {
    const item = findItem(tipItemId);
    if (!item || !confirm('이 일정의 TIP 을 삭제할까요?')) return;
    delete item.tip;
    item.tipDeleted = true;
    save();
    renderTimeline();
    setTipMode('view');
    toast('TIP 을 삭제했습니다.');
  }

  function bindTipEvents() {
    el.tipBody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const item = findItem(tipItemId);
      switch (btn.dataset.action) {
        case 'tip-edit': setTipMode('edit'); break;
        case 'tip-cancel': setTipMode('view'); break;
        case 'tip-delete': deleteTip(); break;
        case 'tip-verify':
          if (item && item.tip) {
            item.tip.updatedAt = todayYmd();
            save();
            setTipMode('view');
            toast('정보 확인일을 오늘로 바꿨습니다.');
          }
          break;
        case 'tip-copy': {
          const text = btn.dataset.copy || '';
          (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
            .then(() => toast(`복사했습니다: ${text}`))
            .catch(() => toast('복사하지 못했습니다.'));
          break;
        }
        case 'spot-add':
          readSpots();
          if (tipSpots.length < MAX_PARKING_SPOTS) tipSpots.push({ name: '', is24h: false });
          rerenderSpots();
          break;
        case 'spot-remove':
          readSpots();
          tipSpots.splice(Number(btn.dataset.index), 1);
          rerenderSpots();
          break;
        default: break;
      }
    });
    el.tipBody.addEventListener('input', (e) => {
      if (e.target.tagName === 'TEXTAREA') autosize(e.target);
    });
    el.tipBody.addEventListener('submit', (e) => {
      if (e.target.id === 'tipForm') onTipSubmit(e);
    });
  }

  function rerenderSpots() {
    const list = el.tipBody.querySelector('#spotList');
    if (!list) return;
    list.innerHTML = tipSpots.map(spotEditHtml).join('');
    const add = el.tipBody.querySelector('[data-action="spot-add"]');
    if (add) add.disabled = tipSpots.length >= MAX_PARKING_SPOTS;
  }

  /* =========================================================
     동작
     ========================================================= */
  function goToDay(day) {
    currentDay = Math.min(Math.max(day, 1), plan.totalDays);
    saveDay();
    resetForm();
    render();
  }

  function addDay() {
    plan.totalDays += 1;
    plan.endDate = toYmd(dateOfDay(plan.totalDays));
    save();
    goToDay(plan.totalDays);
    toast(`Day ${plan.totalDays} 를 추가했습니다.`);
  }

  function loadSample() {
    if (!confirm(`현재 일정을 모두 지우고 ${CFG.destination} 여행 샘플 일정으로 초기화할까요?\n(완료 체크·직접 쓴 TIP·추가한 일정이 사라집니다)`)) return;
    plan = window.createDemoPlan();
    save();
    goToDay(1);
    toast('샘플 일정을 불러왔습니다.');
  }

  function closeDialogOnBackdrop(dialog) {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
      if (e.target.closest('[data-close]')) dialog.close();
    });
  }

  /* =========================================================
     이벤트
     ========================================================= */
  function bindEvents() {
    el.tabs.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.action === 'add-day') addDay();
      else if (t.dataset.day) goToDay(Number(t.dataset.day));
    });
    el.tabs.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      let d = currentDay;
      if (e.key === 'ArrowLeft') d = currentDay - 1;
      if (e.key === 'ArrowRight') d = currentDay + 1;
      if (e.key === 'Home') d = 1;
      if (e.key === 'End') d = plan.totalDays;
      goToDay(d);
      const tab = document.getElementById(`tab-${currentDay}`);
      if (tab) tab.focus();
    });

    el.cards.addEventListener('click', (e) => {
      const tipBtn = e.target.closest('[data-tip]');
      if (tipBtn) { openTip(tipBtn.dataset.tip); return; }
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.dataset.action === 'toggle') return;
      const item = findItem(btn.dataset.id);
      if (!item) return;
      if (btn.dataset.action === 'edit') {
        fillForm(item);
        if (MOBILE_MQ.matches) openSheet();
        else { el.formPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); el.fTitle.focus({ preventScroll: true }); }
      } else if (btn.dataset.action === 'delete') {
        if (!confirm(`'${item.title}' 일정을 삭제할까요?`)) return;
        plan.schedules = plan.schedules.filter((s) => s.id !== item.id);
        if (editingId === item.id) resetForm();
        save();
        render();
        toast('일정을 삭제했습니다.');
      } else if (btn.dataset.action === 'locate') {
        locateOnMap(item.id);
      }
    });
    el.cards.addEventListener('change', (e) => {
      if (e.target.dataset.action !== 'toggle') return;
      const item = findItem(e.target.dataset.id);
      if (!item) return;
      item.isCompleted = e.target.checked;
      save();
      renderTimeline();
      renderMap();
    });

    el.form.addEventListener('submit', onSubmit);
    el.fTitle.addEventListener('input', () => {
      if (el.fTitle.value.trim()) { el.titleError.hidden = true; el.fTitle.classList.remove('is-invalid'); }
    });
    el.fGeo.addEventListener('input', () => { el.geoError.hidden = true; el.fGeo.classList.remove('is-invalid'); });
    el.fMemo.addEventListener('input', () => { el.memoCount.textContent = String(el.fMemo.value.length); });
    el.btnCancelEdit.addEventListener('click', () => { resetForm(); if (MOBILE_MQ.matches) closeSheet(); });

    el.catBadges.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (b) { setCategory(b.dataset.cat); el.catBadges.querySelector(`[data-cat="${selectedCat}"]`).focus(); }
    });
    el.catBadges.addEventListener('keydown', (e) => {
      const keys = Object.keys(CATEGORIES);
      const i = keys.indexOf(selectedCat);
      let n = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % keys.length;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + keys.length) % keys.length;
      if (n < 0) return;
      e.preventDefault();
      setCategory(keys[n]);
      el.catBadges.querySelector(`[data-cat="${selectedCat}"]`).focus();
    });

    el.fab.addEventListener('click', () => { resetForm(); openSheet(); });
    el.backdrop.addEventListener('click', closeSheet);
    el.btnSheetClose.addEventListener('click', closeSheet);
    const onMqChange = () => { closeSheet(); fitMap(); };
    if (MOBILE_MQ.addEventListener) MOBILE_MQ.addEventListener('change', onMqChange);
    else MOBILE_MQ.addListener(onMqChange);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.formPanel.classList.contains('is-open')) closeSheet();
    });

    el.btnSummary.addEventListener('click', () => { renderSummary(); el.summaryDialog.showModal(); });
    el.summaryBody.addEventListener('click', (e) => {
      const g = e.target.closest('[data-goto]');
      if (!g) return;
      el.summaryDialog.close();
      goToDay(Number(g.dataset.goto));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    el.btnSample.addEventListener('click', loadSample);

    closeDialogOnBackdrop(el.summaryDialog);
    closeDialogOnBackdrop(el.tipDialog);
    bindTipEvents();

    el.btnFitAll.addEventListener('click', () => fitMap(true));
    el.mapPanel.addEventListener('toggle', () => { if (el.mapPanel.open) setTimeout(fitMap, 30); });
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => fitMap(), 200);
    });
  }

  /* =========================================================
     시작
     ========================================================= */
  function init() {
    el.logo.innerHTML = window.LOGO_SVG;
    el.favicon.href = `data:image/svg+xml,${encodeURIComponent(window.LOGO_SVG)}`;
    el.costLabel.textContent = `비용 (선택, ${CFG.currency.symbol})`;
    el.fCost.step = String(CFG.currency.step);
    resetForm();
    bindEvents();
    render();
  }

  init();
})();
