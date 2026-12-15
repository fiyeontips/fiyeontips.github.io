/* ==========================================================================
   필연 오늘득템 — app.js
   데이터(JSON) → 탭·카드·모달·검색·찜·마감 자동 숨김
   ========================================================================== */
(function () {
  'use strict';

  const LS_FAVS = 'fy_favs_v1';
  const LS_SOL = 'fy_sol_checks_v1';
  const state = {
    categories: [],
    items: [],
    solutions: [],
    solutionsLoaded: false,
    solChecks: {},
    solQuery: '',
    site: null,
    activeCat: 'all',
    scope: 'soon',           // soon(3일 내 마감) | all(전체) | cat(카테고리)
    prevView: null,          // 검색·찜을 열기 전 화면(지우면 되돌아갈 곳)
    query: '',
    favOnly: false,
    sort: 'deadline',
    panel: 'deals',
    dealsExpanded: false,
    listRendered: false,
    favs: new Set(),
    lastFocus: null,
    gaId: ''
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ------------------------------- 유틸 ------------------------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function today() { return ymd(new Date()); }
  function parseYmd(s) {
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function daysLeft(deadline) {
    const d = parseYmd(deadline);
    if (!d) return null;
    const t = parseYmd(today());
    return Math.round((d - t) / 86400000);
  }
  function comma(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function won(n) { return comma(n) + '원'; }

  // 날짜 표기: 오늘 실제로 열어 확인한 항목만 '확인', 예전에 등록해 둔 항목은 '등록'.
  // 확인하지 않은 날짜를 오늘로 올려 쓰지 않기 위한 규칙입니다.
  function dateStamp(iso) {
    if (!iso) return '';
    const d = String(iso).slice(0, 10);
    return d.slice(5).replace('-', '/') + ' ' + (d === today() ? '확인' : '등록');
  }
  // 특가의 checkedAt 은 '가격을 확인한 날짜'입니다. 오늘이 아니어도 '등록'이 아니라 '확인'으로 적습니다.
  function priceStamp(iso) {
    if (!iso) return '';
    return '가격 ' + String(iso).slice(5, 10).replace('-', '/') + ' 확인';
  }
  function daysSince(iso) {
    const d = parseYmd(String(iso || '').slice(0, 10));
    if (!d) return null;
    return Math.round((parseYmd(today()) - d) / 86400000);
  }
  // 확인일이 3일을 넘은 항목은 카드에서 바로 알아볼 수 있게 표시합니다.
  function staleMark(iso) {
    const n = daysSince(iso);
    return n !== null && n > 3 ? '재확인 전' : '';
  }

  function loadFavs() {
    try {
      const raw = localStorage.getItem(LS_FAVS);
      const arr = raw ? JSON.parse(raw) : [];
      state.favs = new Set(Array.isArray(arr) ? arr : []);
    } catch (_) { state.favs = new Set(); }
  }
  function saveFavs() {
    try { localStorage.setItem(LS_FAVS, JSON.stringify(Array.from(state.favs))); } catch (_) {}
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => { t.hidden = true; }, 220);
    }, 1900);
  }

  /* --------------------------- GA4 (경량) --------------------------- */
  // data/site.json 의 ga4_id 가 비어 있으면 스크립트도, 네트워크 요청도 만들지 않습니다.
  function initAnalytics() {
    const id = String((state.site && state.site.ga4_id) || '').trim();
    if (!/^G-[A-Z0-9]{4,20}$/i.test(id)) return;
    state.gaId = id;
    // index.html <head>의 표준 gtag 스니펫이 이미 로드됐다면 스크립트를 한 번 더 넣지 않고
    // 이벤트 전송만 켭니다(같은 측정 ID로 중복 로드·중복 page_view 방지).
    if (typeof window.gtag === 'function') return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  // gtag가 준비된 경우에만 보냅니다. 전송이 실패해도 화면 동작은 그대로입니다.
  function track(name, params) {
    if (typeof window.gtag !== 'function') return;
    try { window.gtag('event', name, params || {}); } catch (_) {}
  }

  /* ------------------- GA4 주요 전환 이벤트 (커스텀 5종) ------------------- */
  // GA4 '관리 → 데이터 표시 → 이벤트'에서 주요 이벤트로 켜서 보는 5개만 보냅니다.
  //   pdf_download      체크리스트 PDF 받기·미리보기         (file_name)
  //   affiliate_click   특가 보러가기·링크 복사·추천 특가 CTA (item_id, item_title, action)
  //   tool_use          무료 도구 열기·계산                  (tool_id, action)
  //   referral_click    피클·뮤즈 시작 링크·코드 복사         (partner, action)
  //   vote_click        선봄 AI 박람회 투표 배지              (placement: top|footer)
  //   solution_outbound 핵심 가이드 카드·숨은 돈 공식 사이트    (label, url)
  const PDF_FILE_NAME = 'fiyeon-checklist-2026.pdf';

  function clip(s, n) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 100);
  }

  function initConversionEvents() {
    // 카드 영역이 stopPropagation() 하는 클릭(링크 복사)도 놓치지 않도록 capture 단계에서 잡습니다.
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      const t = e.target;

      // 1) 체크리스트 PDF — 무료 받기 버튼과 미리보기 링크
      const pdf = t.closest('#pdfDownload, #pdfPreview');
      if (pdf) {
        track('pdf_download', {
          file_name: PDF_FILE_NAME,
          action: pdf.id === 'pdfPreview' ? 'preview' : 'download'
        });
        return;
      }

      // 2) 제휴 링크 밖으로 나가기 — 특가·생필품 카드, 계산기 결과의 추천 특가, 항목 모달
      const aff = t.closest('a[data-affiliate]');
      if (aff) {
        track('affiliate_click', {
          item_id: aff.dataset.affiliate || '',
          item_title: aff.dataset.affiliateName || clip(aff.textContent, 60),
          action: 'outbound',
          placement: aff.dataset.affiliatePlacement || ''
        });
        return;
      }

      // 3) 피클·뮤즈 시작 링크와 뮤즈 코드 복사
      const ref = t.closest('[data-referral]');
      if (ref) {
        track('referral_click', {
          partner: ref.dataset.referral || '',
          action: ref.dataset.referralAction || 'outbound'
        });
        return;
      }

      // 3-b) 선봄 AI 박람회 투표 배지 — 상단 1줄 배너 / 푸터 구분
      const vote = t.closest('[data-vote]');
      if (vote) {
        track('vote_click', { placement: vote.dataset.vote || '' });
        return;
      }

      // 4) 공식 사이트로 바로 나가기 — 핵심 가이드 카드, 숨은 돈 공식 조회 모음
      const solLink = t.closest('#solList a.sol-link');
      const moneyLink = solLink ? null : t.closest('#hiddenMoney a.mcard');
      const outLink = solLink || moneyLink;
      if (outLink) {
        // 숨은 돈 카드처럼 설명이 길면 제목(strong)만 라벨로 씁니다.
        const titleEl = outLink.querySelector('strong');
        track('solution_outbound', {
          label: clip(titleEl ? titleEl.textContent : outLink.textContent, 80),
          url: outLink.href || '',
          placement: solLink ? 'solutions' : 'hidden_money'
        });
        return;
      }

      // 5) 제휴 링크 복사 — 특가 카드의 [링크 복사]
      const copy = t.closest('[data-copy-aff]');
      if (copy) {
        track('affiliate_click', {
          item_id: copy.dataset.copyAff || '',
          item_title: copy.dataset.copyAffTitle || '',
          action: 'copy',
          placement: copy.dataset.copyAffPlacement || 'card'
        });
      }
    }, true);
  }

  /* --------------------------- 데이터 로드 --------------------------- */
  async function loadAll() {
    const bust = '?v=' + Date.now();
    const res = await Promise.all([
      fetch('data/categories.json' + bust, { cache: 'no-cache' }),
      fetch('data/items.json' + bust, { cache: 'no-cache' }),
      fetch('data/site.json' + bust, { cache: 'no-cache' })
    ]);
    if (res.some((r) => !r.ok)) throw new Error('fetch failed: ' + res.map((r) => r.status).join(','));
    const [cats, items, site] = await Promise.all(res.map((r) => r.json()));
    state.categories = (cats.categories || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    state.items = items.items || [];
    state.site = site;
    // 핵심 가이드 보드는 기다리지 않습니다 — 이 파일이 느리거나 없어도 목록·도구는 바로 뜨게.
    loadSolutions(bust).then(afterSolutionsLoad, afterSolutionsLoad);
  }

  function afterSolutionsLoad() {
    if (!document.getElementById('solList')) return;
    renderSolutions();
    initSolutions();
    renderPurposeTabs();
    if (state.pendingSolHash) {
      state.pendingSolHash = false;
      setTimeout(scrollToSolutionHash, 60);
    }
  }

  // 핵심 가이드 보드는 별도 파일입니다. 이 파일이 없거나 깨져도 목록·도구는 그대로 뜨게 합니다.
  async function loadSolutions(bust) {
    state.solChecks = loadSolChecks();
    try {
      const r = await fetch('data/solutions.json' + bust, { cache: 'no-cache' });
      if (!r.ok) throw new Error('solutions.json ' + r.status);
      const data = await r.json();
      state.solutions = Array.isArray(data.items) ? data.items : [];
      state.solutionsError = false;
    } catch (err) {
      state.solutions = [];
      state.solutionsError = true;
      console.warn('[solutions] load failed', err);
    }
    state.solutionsLoaded = true;
  }

  /* --------------------------- 계산/필터 --------------------------- */
  function isExpired(item) {
    const d = daysLeft(item.deadline);
    return d !== null && d < 0;
  }
  function activeItems() { return state.items.filter((it) => !isExpired(it)); }
  function catOf(id) { return state.categories.find((c) => c.id === id) || { id: id, name: id, emoji: '' }; }
  function catCount(id) {
    // 모든 숫자를 같은 데이터 기준으로 셀니다: 마감이 지난 항목만 빼고 전부.
    // (탭 배지·히어로 카운트가 서로 다른 수를 보여 주던 문제를 없애기 위해 '전체'도 특가를 포함합니다.)
    if (id === 'all') return activeItems().length;
    return activeItems().filter((it) => it.cat === id).length;
  }

  function soonItems() {
    return activeItems().filter((it) => {
      const d = daysLeft(it.deadline);
      return d !== null && d >= 0 && d <= 3;
    });
  }
  function soonCount() { return soonItems().length; }

  function itemQuickMeta(it) {
    const d = it.detail || {};
    const hasAnswer = Array.isArray(d.answer) && d.answer.length > 0;
    const url = String(it.url || '');
    const steps = Array.isArray(d.steps) ? d.steps : [];
    const stepsText = steps.join(' ');
    const noLogin = (url.indexOf('forms.gle') >= 0 || url.indexOf('docs.google.com/forms') >= 0) &&
      !/캡처|구독|팔로우|로그인/.test(stepsText);
    const fast = it.cat === 'quiz' && !/캡처/.test(stepsText) && (
      hasAnswer || d.type === 'quiz' || (steps.length > 0 && steps.length <= 3) ||
      /1분|초간단/.test((it.summary || '') + ' ' + ((d.highlights || []).join(' ')))
    );
    return { hasAnswer, answerText: hasAnswer ? d.answer.join(' · ') : '', noLogin, fast };
  }
  function isQuickItem(it) {
    const qm = itemQuickMeta(it);
    return qm.hasAnswer || (qm.noLogin && it.cat === 'quiz') || qm.fast;
  }
  function quickCount() { return activeItems().filter(isQuickItem).length; }

  function filtered() {
    let list = activeItems();
    const q = state.query.trim().toLowerCase();
    // 한 번에 한 조건만 씁니다: 검색 > 찜 > 3일 내 마감 > 1분 컷 > 카테고리.
    // (예전에는 찜과 카테고리가 겹쳐 '찜 4건'인데 화면엔 2건이 나오는 식으로 숫자가 어긋났습니다.)
    if (state.favOnly) {
      list = list.filter((it) => state.favs.has(it.id));
    } else if (!q) {
      if (state.scope === 'soon') {
        const ids = new Set(soonItems().map((it) => it.id));
        list = list.filter((it) => ids.has(it.id));
        if (state.activeCat !== 'all') list = list.filter((it) => it.cat === state.activeCat);
      } else if (state.scope === 'quick') {
        list = list.filter(isQuickItem);
      } else if (state.scope === 'cat' && state.activeCat !== 'all') {
        list = list.filter((it) => it.cat === state.activeCat);
      }
    }
    if (q) {
      const words = q.split(/\s+/).filter(Boolean);
      list = list.filter((it) => {
        const hay = [
          it.title, it.summary, it.source, it.value, it.valueNote,
          (it.tags || []).join(' '), (it.meta || []).join(' '),
          catOf(it.cat).name
        ].join(' ').toLowerCase();
        return words.every((w) => hay.includes(w));
      });
    }
    if (state.sort === 'deadline') {
      list = list.slice().sort((a, b) => {
        const da = daysLeft(a.deadline), db = daysLeft(b.deadline);
        if (da === null && db === null) return 0;
        if (da === null) return 1;
        if (db === null) return -1;
        return da - db;
      });
    }
    return list;
  }
  /* ----------------------------- 헤더/통계 ----------------------------- */
  function renderStats() {
    const act = activeItems();
    const soon = soonCount();
    const v = (state.site && state.site.version) || today();
    const isToday = v === today();
    $('#statUpdated').textContent = v.slice(5).replace('-', '/');
    $('#statOpen').textContent = act.length + '건';
    $('#statSoon').textContent = soon + '건';
    const counts = $('#statCounts');
    const badge = $('#statDateBadge');
    if (counts) counts.hidden = false;
    if (badge) {
      if (isToday) {
        badge.hidden = true;
      } else {
        badge.textContent = v.slice(5).replace('-', '/') + ' 기준';
        badge.hidden = false;
      }
    }
    $('#footerUpdated').textContent = v;
    const hm = $('.hero-meta');
    if (hm) hm.setAttribute('title', v + ' 기준 · 마감이 지난 항목은 자동으로 빠집니다');
  }

  function renderNotice() {
    if (!state.site) return;
    const p = $('#noticeText');
    p.textContent = state.site.notice;
    p.classList.add('clamped');
    $('#noticeMore').addEventListener('click', (e) => {
      const open = p.classList.toggle('clamped') === false;
      e.currentTarget.setAttribute('aria-expanded', String(open));
      e.currentTarget.textContent = open ? '접기' : '자세히';
    });
    $('#footerLegal').textContent = state.site.notice;
  }

  function renderTools() {
    if (!state.site) return;
    const grid = $('#toolGrid');
    const tc = $('#toolsCount');
    if (tc) tc.textContent = state.site.tools.length + '종';
    grid.innerHTML = state.site.tools.map((t) => (
      '<button class="tool-card" type="button" data-tool="' + esc(t.id) + '">' +
        '<span class="tool-emoji" aria-hidden="true">' + esc(t.emoji) + '</span>' +
        '<h3>' + esc(t.title) + '</h3>' +
        '<p>' + esc(t.desc) + '</p>' +
        '<span class="tool-badge">' + esc(t.badge) + '</span>' +
        '<span class="tool-cta">' + esc(t.cta) + ' →</span>' +
      '</button>'
    )).join('');
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tool]');
      if (btn) openTool(btn.dataset.tool);
    });
  }

  function renderSeason() {
    if (!state.site || !state.site.season) return;
    const s = state.site.season;
    $('#seasonTitleText').textContent = s.title;
    $('#seasonDesc').textContent = s.period ? s.period + ' · ' + s.desc : s.desc;
    const live = s.items.filter((it) => {
      if (!it.action) return false;
      if (it.action.type === 'tab') return catCount(it.action.id) > 0;
      if (it.action.type === 'item') {
        const target = state.items.find((x) => x.id === it.action.id);
        return !!target && !isExpired(target);
      }
      return true;
    });
    if (!live.length) { $('#season').hidden = true; return; }
    $('#seasonList').innerHTML = live.map((it) => (
      '<button class="season-item" type="button" data-action-type="' + esc(it.action.type) + '" data-action-id="' + esc(it.action.id) + '">' +
        '<span class="season-rank">' + esc(it.rank) + '</span>' +
        '<span class="season-emoji" aria-hidden="true">' + esc(it.emoji) + '</span>' +
        '<span class="season-text"><strong>' + esc(it.title) + '</strong><span>' + esc(it.desc) + '</span></span>' +
        '<span class="season-go" aria-hidden="true">›</span>' +
      '</button>'
    )).join('');
    $('#season').hidden = false;
    $('#seasonList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action-type]');
      if (!btn) return;
      if (btn.dataset.actionType === 'tool') openTool(btn.dataset.actionId);
      else if (btn.dataset.actionType === 'item') openItem(btn.dataset.actionId);
      else setTab(btn.dataset.actionId);
    });
  }

  function renderTabs() {
    const nav = $('#tabs');
    if (!nav) return;
    const visible = state.categories.filter((c) => c.id === 'all' || catCount(c.id) > 0);
    const filtering = !!state.query.trim() || state.favOnly;
    const qn = quickCount();
    const chips = [];
    visible.forEach((c) => {
      const n = catCount(c.id);
      const label = (c.emoji ? c.emoji + ' ' : '') + c.name;
      // 칩은 '카테고리'만 나타냅니다. 3일 내 마감·검색·찜처럼 칩이 아닌 상태는 위 필터 줄에 적습니다.
      const on = !filtering && (state.scope === 'cat' ? state.activeCat === c.id : (state.scope === 'all' && c.id === 'all'));
      chips.push('<button class="tab" type="button" data-cat="' + esc(c.id) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-selected="' + (on ? 'true' : 'false') + '">' +
        esc(label) + '<span class="tab-n">' + n + '</span></button>');
      if (c.id === 'all' && qn > 0) {
        const qOn = !filtering && state.scope === 'quick';
        chips.push('<button class="tab tab-quick" type="button" data-quick="1"' +
          ' aria-pressed="' + (qOn ? 'true' : 'false') + '" aria-selected="' + (qOn ? 'true' : 'false') + '">' +
          '⚡ 1분 컷<span class="tab-n">' + qn + '</span></button>');
      }
    });
    nav.innerHTML = chips.join('');
    const activeBtn = filtering ? null : (
      state.scope === 'quick'
        ? nav.querySelector('[data-quick="1"]')
        : nav.querySelector('[data-cat="' + CSS.escape(state.activeCat === 'all' && state.scope === 'soon' ? 'all' : state.activeCat) + '"]')
    );
    if (activeBtn) {
      const navRect = nav.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      if (btnRect.left < navRect.left || btnRect.right > navRect.right) {
        nav.scrollLeft += (btnRect.left - navRect.left) - (navRect.width - btnRect.width) / 2;
      }
    }
    renderTabsHint();
  }

  // 칩이 화면 폭을 넘을 때만 '옆으로 밀기' 힌트를 보여 줍니다.
  function renderTabsHint() {
    const nav = $('#tabs');
    const hint = $('#tabsHint');
    if (!nav || !hint) return;
    const over = nav.scrollWidth - nav.clientWidth > 8;
    hint.hidden = !over;
    nav.classList.toggle('is-scrollable', over);
  }

  /* ------------------------------ 카드 ------------------------------ */
  function ddayBadge(it) {
    const d = daysLeft(it.deadline);
    if (d === null) {
      const label = it.cat === 'quiz' ? '마감일 미확인' : it.cat === 'deal' ? '가격 변동' : '상시';
      return '<span class="dday" data-tone="none">' + label + '</span>';
    }
    if (d === 0) return '<span class="dday" data-tone="today">오늘 마감</span>';
    const tone = d <= 2 ? 'urgent' : d <= 7 ? 'soon' : '';
    return '<span class="dday" data-tone="' + tone + '">D-' + d + '</span>';
  }

  /* -------- 특가·생필품: 사진·할인 뱃지·가격 강조 + 보러가기/링크 복사 -------- */
  function priceParts(it) {
    const note = String(it.valueNote || '');
    const orig = /정가\s*([\d,]+)\s*원/.exec(note);
    const off = /(\d{1,2})%\s*할인/.exec(note);
    return { orig: orig ? orig[1] + '원' : '', off: off ? off[1] + '%' : '' };
  }

  function dealNote(it, rocket) {
    return String(it.valueNote || '')
      .split('·')
      .map((x) => x.trim())
      .filter((x) => x && !/^정가\s*[\d,]+\s*원$/.test(x) && !/^\d{1,2}%\s*할인$/.test(x) && !(rocket && x === '로켓배송'))
      .join(' · ');
  }

  function pcardHTML(it) {
    const c = catOf(it.cat);
    const p = priceParts(it);
    const fav = state.favs.has(it.id);
    const media = it.thumb
      ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">'
      : '<span class="pcard-ph" aria-hidden="true"><span aria-hidden="true">' + (it.cat === 'essentials' ? '🧺' : '🛍️') + '</span>' +
        ((it.tags && it.tags[0]) ? '<span class="ph-tag">' + esc(it.tags[0]) + '</span>' : '') + '</span>';
    const rocket = /로켓배송/.test(String(it.valueNote || '') + ' ' + (it.meta || []).join(' '));
    const note = dealNote(it, rocket);
    return '<article class="pcard" data-id="' + esc(it.id) + '" tabindex="0" aria-label="' + esc(it.title) + ' 상세 보기">' +
      '<div class="pcard-media">' + media +
        (p.off ? '<span class="pcard-off">' + esc(p.off) + '</span>' : '') +
        '<button class="pcard-heart" type="button" data-heart="' + esc(it.id) + '" aria-pressed="' + fav + '" aria-label="' + esc(it.title) + ' 찜하기">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.9 13.6a4.7 4.7 0 0 1 0-6.7 4.9 4.9 0 0 1 6.8 0l.3.3.3-.3a4.9 4.9 0 0 1 6.8 0 4.7 4.7 0 0 1 0 6.7Z"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="pcard-body">' +
        '<div class="pbadges">' +
          '<span class="pbadge" data-cat="' + esc(it.cat) + '">' + esc((c.emoji ? c.emoji + ' ' : '') + c.name) + '</span>' +
          (rocket ? '<span class="pbadge pbadge-soft">로켓배송</span>' : '') +
          (it.checkedAt ? '<span class="pbadge pbadge-date">' + esc(priceStamp(it.checkedAt)) + '</span>' : '') +
        '</div>' +
        '<h3>' + esc(it.title) + '</h3>' +
        '<div class="pprice"><strong>' + esc(it.value || '') + '</strong>' +
          (p.orig && p.orig !== it.value ? '<s>' + esc(p.orig) + '</s>' : '') + '</div>' +
        (note ? '<p class="pnote">' + esc(note) + '</p>' : '') +
        (it.url ? '<div class="pactions">' +
          '<a class="pbtn pbtn-primary" href="' + esc(it.url) + '" target="_blank" rel="sponsored noopener noreferrer"' +
            ' data-affiliate="' + esc(it.id) + '" data-affiliate-name="' + esc(it.title) + '" data-affiliate-placement="card">보러가기 ↗</a>' +
          '<button class="pbtn pbtn-ghost" type="button" data-copyurl="' + esc(it.url) + '"' +
            ' data-copy-aff="' + esc(it.id) + '" data-copy-aff-title="' + esc(it.title) + '" data-copy-aff-placement="card">링크 복사</button>' +
        '</div>' : '') +
        '<div class="pcard-foot">' +
          '<span class="pcard-src">' + esc(it.source || '') + '</span>' +
          '<button class="pcard-detail" type="button" data-open="' + esc(it.id) + '">자세히</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function cardHTML(it) {
    if (DEAL_CATS.indexOf(it.cat) >= 0) return pcardHTML(it);
    const c = catOf(it.cat);
    const fav = state.favs.has(it.id);
    const thumb = it.thumb
      ? '<img class="card-thumb" src="' + esc(it.thumb) + '" alt="" width="76" height="76" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">'
      : '';
    const qm = it.cat === 'quiz' ? itemQuickMeta(it) : null;
    const qpills = [];
    if (qm) {
      if (qm.hasAnswer) qpills.push('<span class="qpill qpill-ans">✅ 정답 ' + esc(qm.answerText) + '</span>');
      if (qm.noLogin) qpills.push('<span class="qpill qpill-nologin">🔓 로그인X</span>');
      if (qm.fast) qpills.push('<span class="qpill qpill-fast">⚡ 1분 컷</span>');
    }
    return '<article class="card" data-id="' + esc(it.id) + '" tabindex="0" aria-label="' + esc(it.title) + ' 상세 보기">' +
      '<div class="card-top">' +
        '<span class="card-cat" data-cat="' + esc(it.cat) + '">' + esc((c.emoji ? c.emoji + ' ' : '') + c.name) + '</span>' +
        '<div class="card-top-right">' + ddayBadge(it) + '</div>' +
      '</div>' +
      '<div class="card-main">' +
        '<div class="card-body">' +
          '<h3>' + esc(it.title) + '</h3>' +
          '<div class="card-value"><strong>' + esc(it.value || '') + '</strong>' +
            (it.valueNote ? '<span>' + esc(it.valueNote) + '</span>' : '') + '</div>' +
          (qpills.length ? '<div class="card-qpills">' + qpills.join('') + '</div>' : '') +
          '<p class="card-summary">' + esc(it.summary || '') + '</p>' +
          ((it.meta && it.meta.length) ? '<div class="card-tags">' + it.meta.map((m) => '<span>' + esc(m) + '</span>').join('') + '</div>' : '') +
        '</div>' +
        thumb +
      '</div>' +
      '<div class="card-foot">' +
        '<span class="card-src"><b>' + esc(it.source || '') + '</b>' + (it.checkedAt ? ' · ' + esc(dateStamp(it.checkedAt)) : '') +
          (staleMark(it.checkedAt) ? ' <em class="src-stale">' + esc(staleMark(it.checkedAt)) + '</em>' : '') + '</span>' +
        '<span class="card-actions">' +
          '<button class="heart" type="button" data-heart="' + esc(it.id) + '" aria-pressed="' + fav + '" aria-label="' + esc(it.title) + ' 찜하기">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.9 13.6a4.7 4.7 0 0 1 0-6.7 4.9 4.9 0 0 1 6.8 0l.3.3.3-.3a4.9 4.9 0 0 1 6.8 0 4.7 4.7 0 0 1 0 6.7Z"/></svg>' +
          '</button>' +
          '<button class="detail-btn" type="button" data-open="' + esc(it.id) + '">자세히</button>' +
        '</span>' +
      '</div>' +
    '</article>';
  }

  /* ---------------------- 오늘의 특가·생필품 (상단 섹션) ---------------------- */
  // '오늘의 특가' 상단 섹션은 할인율이 큰 것부터 보여 줍니다(첫 카드가 1초 후킹).
  // 할인율 표기가 없는 항목은 0으로 두고 원래 순서를 지킵니다(안정 정렬).
  function discountPct(it) {
    const m = /(\d+)\s*%/.exec((it && (it.valueNote || '')) + ' ');
    return m ? parseInt(m[1], 10) : 0;
  }

  function renderDeals() {
    const grid = $('#dealGrid');
    if (!grid) return;
    grid.setAttribute('aria-busy', 'false');
    const list = activeItems().filter((it) => DEAL_CATS.indexOf(it.cat) >= 0)
      .sort((a, b) => (discountPct(b) - discountPct(a)) || String(b.checkedAt || '').localeCompare(String(a.checkedAt || '')));
    const sec = $('#deals');
    if (!list.length) { grid.innerHTML = ''; if (sec) sec.hidden = true; return; }
    if (sec) sec.hidden = false;

    // 제목·부제·건수를 데이터의 가격 확인일에서 계산합니다. 오늘 확인 건이 아니면 '오늘'이라고 쓰지 않습니다.
    const allToday = list.every((it) => String(it.checkedAt || '').slice(0, 10) === today());
    const newest = list.map((it) => String(it.checkedAt || '').slice(0, 10)).sort().pop() || '';
    $('#dealsTitleText').textContent = allToday ? '오늘 확인한 특가·생필품' : '최근 확인한 특가·생필품';
    const cnt = $('#dealCount');
    if (cnt) cnt.textContent = list.length + '건';
    const desc = $('#dealDesc');
    if (desc) {
      desc.textContent = allToday
        ? '오늘(' + today().slice(5).replace('-', '/') + ') 확인한 가격 그대로 · 결제 전 한 번 더 확인'
        : '카드의 가격 확인일(' + (newest ? newest.slice(5).replace('-', '/') : '-') + ') 기준 · 결제 전 한 번 더 확인';
    }

    // 첫 화면을 1화면으로 유지하려고 기본은 3건만, 나머지는 [전체 보기]로 펼칩니다.
    const show = state.dealsExpanded ? list : list.slice(0, 3);
    // index.html에 넣어 둔 정적 카드(첫 3건)와 같은 목록이면 그대로 둡니다.
    // 같은 내용으로 innerHTML을 다시 넣으면 카드 등장 애니메이션이 한 번 더 돌아 화면이 깜빡이기 때문입니다.
    // 데이터·찜 상태·펼침 상태가 하나라도 달라지면 아래에서 새로 그립니다.
    const sig = show.map((it) => it.id + (state.favs.has(it.id) ? '+' : '')).join('|') +
      '|' + (state.dealsExpanded ? 'x' : 's');
    if (!(grid.dataset.staticSig && grid.dataset.staticSig === sig && grid.childElementCount)) {
      grid.innerHTML = show.map(pcardHTML).join('');
      delete grid.dataset.staticSig;
    }
    const more = $('#dealMore');
    if (more) {
      more.hidden = list.length <= 3;
      more.textContent = state.dealsExpanded ? '특가 접기 ↑' : '특가·생필품 ' + list.length + '건 전체 보기 →';
      more.setAttribute('aria-expanded', String(state.dealsExpanded));
    }
    // 상단 [특가 전체 →]는 펼친 뒤 숨기고, 목록 아래 [특가 접기 ↑]는 접을 수 있게 남겨 둡니다.
    $$('[data-expand-deals]').forEach((b) => {
      if (b.id === 'dealMore') return;
      b.hidden = list.length <= 3 && !state.dealsExpanded;
    });
  }

  /* ==================== 상단 4칸 목적 탭 · 해시 라우팅 ==================== */
  // 순수 A안: 헤더 1줄 + 목적 탭 4칸(특가·3일마감·계산기·핵심 가이드) + 선택한 탭 내용만 표시.
  // 핵심 가이드(#solutions)는 맨 뒤 칸입니다 — 첫 화면의 '오늘 마감·0원 혜택·생활 특가' 동선을 가리지 않게.
  // 탭을 벗어나 보이지 않는 패널도 DOM에는 그대로 남겨 SEO·딥링크를 지킵니다.
  const PANELS = {
    deals: '#panel-deals',
    list: '#panel-list',
    tools: '#panel-tools',
    solutions: '#panel-solutions'
  };
  // 주소 해시 — 새로고침·공유·뒤로가기에서 같은 화면이 열리게 합니다.
  const PANEL_HASH = { deals: '#deals', list: '#ending', tools: '#tools', solutions: '#solutions' };

  function panelHash() {
    if (state.panel === 'list') {
      if (state.query.trim() || state.favOnly) return '#ending';
      if (state.scope === 'soon') return '#ending';
      if (state.scope === 'cat' && state.activeCat !== 'all') return '#' + state.activeCat;
      return '#all';
    }
    return PANEL_HASH[state.panel] || '#deals';
  }

  function setUrlHash(hash, push) {
    if (!hash) return;
    const url = location.pathname + location.search + hash;
    try {
      if (push && location.hash !== hash) history.pushState(null, '', url);
      else if (location.hash !== hash) history.replaceState(null, '', url);
    } catch (_) {}
  }

  function headerHeight() {
    const h = $('.site-header');
    return h ? h.offsetHeight : 54;
  }
  function syncHeaderVar() {
    document.documentElement.style.setProperty('--header-h', headerHeight() + 'px');
  }

  function renderPurposeTabs() {
    const deals = activeItems().filter((it) => DEAL_CATS.indexOf(it.cat) >= 0).length;
    const soon = soonCount();
    const tools = ((state.site && state.site.tools) || []).length;
    const set = (sel, v) => {
      const el = $(sel);
      if (el) { el.hidden = false; el.textContent = String(v); }
    };
    set('#ptDeals', deals);
    set('#ptSoon', soon);
    set('#ptTools', tools);
    // 핵심 가이드 칸은 4개 탭 폭(390px에서 83px)에 '핵심 가이드'를 온전히 넣으려고 숫자 배지를 뻐습니다.
    // 건수는 #panel-solutions 머리글(#solsCount)과 검색 결과에서 그대로 보입니다.
  }

  // 4칸 탭을 바꿀 때는 탭 바가 헤더 바로 아래에 붙은 위치까지 스크롤합니다.
  // 탭 바는 sticky라서 getBoundingClientRect().top이 항상 헤더 높이입니다. 그래서 탭 바가 아니라
  // '지금 열린 패널'의 문서상 위치를 기준으로 올립니다(깊이 내려간 상태에서 탭을 바꾸면 속이 빈 화면이 되던 문제).
  function scrollToPanel() {
    const bar = $('#ptabs');
    const panel = document.querySelector('.panel:not([hidden])');
    if (!bar || !panel) return;
    const y = panel.getBoundingClientRect().top + window.pageYOffset - headerHeight() - bar.offsetHeight - 2;
    if (Math.abs(window.pageYOffset - y) < 3) return;
    window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  }

  function scrollToHashEl(sel, extra) {
    const el = $(sel);
    if (!el) return;
    const tabsH = ($('#ptabs') || {}).offsetHeight || 0;
    const y = el.getBoundingClientRect().top + window.pageYOffset - headerHeight() - tabsH - (extra || 6);
    window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  }

  // 패널 위쪽이 탭 바에 살짝 가려졌을 때만 바로잡습니다.
  // (웹폰트가 늦게 적용되면 히어로 한 줄 높이가 바뀌어 패널이 15~20px 밀립니다.
  //  사용자가 이미 목록을 읽으며 내려간 상태는 건드리지 않습니다.)
  function alignPanel() {
    const bar = $('#ptabs');
    const panel = document.querySelector('.panel:not([hidden])');
    if (!bar || !panel) return;
    const target = headerHeight() + bar.offsetHeight;
    const docTop = panel.getBoundingClientRect().top + window.pageYOffset;
    const y = Math.max(0, docTop - target);
    if (window.pageYOffset > y + 140) return;
    if (Math.abs(window.pageYOffset - y) < 3) return;
    window.scrollTo({ top: y, behavior: 'instant' });
  }

  function setPanel(name, opts) {
    const o = opts || {};
    const key = PANELS[name] ? name : 'deals';
    state.panel = key;
    $$('.ptab').forEach((b) => {
      const on = b.dataset.panel === key;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $$('.panel').forEach((p) => { p.hidden = !p.matches(PANELS[key]); });
    if (key === 'list' && !state.listRendered) { renderList(); state.listRendered = true; }
    // 패널을 열기 전에 그린 탭은 폭이 0이라 활성 칩을 가운데로 못 옴깁니다. 패널을 연 뒤 다시 그립니다.
    if (key === 'list' && $('#tabs')) requestAnimationFrame(renderTabs);
    syncHeaderVar();
    // 주소에도 지금 보고 있는 탭을 남깁니다(탭 클릭은 push, 자동 복원은 replace).
    if (o.hash !== false) setUrlHash(o.hash || panelHash(), o.push === true);
    if (o.scroll === false) return;
    requestAnimationFrame(() => {
      if (o.scroll) scrollToHashEl(o.scroll);
      else scrollToPanel();
    });
    // 패널 안의 목록·칩이 한 프레임 뒤에 다시 그려지고 웹폰트도 늦게 적용되므로 두 번 더 맞춥니다.
    if (!o.scroll) {
      setTimeout(alignPanel, 90);
      setTimeout(alignPanel, 450);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignPanel);
    }
  }

  // 목록 패널 안에서 카테고리만 바꿀 때(탭 전환 없이)
  function clearSearchInput() {
    state.query = '';
    const q = $('#q');
    if (q) q.value = '';
    const qc = $('#qClear');
    if (qc) qc.hidden = true;
  }

  function selectCat(id) {
    const hadQuery = !!state.query.trim();
    const catName = id === 'all' ? '전체' : catOf(id).name;
    state.scope = id === 'all' ? 'all' : 'cat';
    state.activeCat = id;
    state.favOnly = false;
    state.prevView = null;
    // 검색 중에 칩을 누르면 검색어를 말없이 지우지 않고, 무엇이 바뀌었는지 알려 줍니다.
    if (hadQuery) { clearSearchInput(); toast('검색어를 지우고 ‘' + catName + '’ 목록을 열었어요.'); }
    renderList();
    state.listRendered = true;
    if (state.panel !== 'list') setPanel('list', { push: true });
    else setUrlHash(panelHash(), true);
  }

  function selectQuick() {
    const hadQuery = !!state.query.trim();
    state.scope = 'quick';
    state.activeCat = 'all';
    state.favOnly = false;
    state.prevView = null;
    if (hadQuery) { clearSearchInput(); toast('검색어를 지우고 ‘1분 컷’ 목록을 열었어요.'); }
    renderList();
    state.listRendered = true;
    if (state.panel !== 'list') setPanel('list', { push: true });
    else setUrlHash(panelHash(), true);
  }

  // 목록으로 이동해 카테고리를 고릅니다(시즌 카드·모달 CTA·목록 안내에서).
  function setTab(id) {
    if (DEAL_CATS.indexOf(id) >= 0) {
      setPanel('deals', { scroll: '#deals', push: true });
      return;
    }
    if (!id || id === 'list' || id === 'ending') {
      state.scope = 'soon';
      state.activeCat = 'all';
    } else if (id === 'all') {
      state.scope = 'all';
      state.activeCat = 'all';
    } else {
      state.scope = 'cat';
      state.activeCat = id;
    }
    state.favOnly = false;
    state.prevView = null;
    clearSearchInput();
    renderList();
    state.listRendered = true;
    setPanel('list', { scroll: '#listHead', push: true });
  }

  // 검색 결과로 이동(입력할 때마다 결과가 보이는 자리로)
  function goSearchResults() {
    state.favOnly = false;
    renderList();
    state.listRendered = true;
    setPanel('list', { scroll: false, push: false });
    const head = $('#listHead');
    if (!head) return;
    const top = head.getBoundingClientRect().top;
    const inView = top >= headerHeight() && top <= window.innerHeight * 0.6;
    if (!inView) scrollToHashEl('#listHead', -2);
  }

  // ---- 해시 딥링크 라우팅 ----
  // #calculators(예전 발행 글 템플릿이 거는 죽은 링크)·#tools·#deals·#solutions·#solutions-<id>·#quiz 등 전부 살립니다.
  function applyHash(initial) {
    let raw = String(location.hash || '').replace(/^#/, '');
    try { raw = decodeURIComponent(raw); } catch (_) {}
    if (!raw || raw === 'top') {
      setPanel('deals', { scroll: false, hash: false });
      return true;
    }
    // 개별 계산기 딥링크 — #tool-yearend 처럼 공유하면 그 계산기가 바로 열립니다.
    if (raw.indexOf('tool-') === 0) {
      const toolId = raw.slice(5);
      setPanel('tools', { scroll: false, hash: false });
      if (toolId) setTimeout(function () { openTool(toolId, { hash: false }); }, 30);
      return true;
    }
    if (raw === 'solutions' || raw.indexOf('solutions-') === 0) {
      setPanel('solutions', { scroll: false, hash: false });
      if (state.solutionsLoaded) setTimeout(scrollToSolutionHash, initial ? 80 : 0);
      else state.pendingSolHash = true;
      return true;
    }
    if (raw === 'calculators' || raw === 'tools') {
      setPanel('tools', { scroll: false, hash: false });
      scrollToHashEl(raw === 'calculators' ? '#calculators' : '#tools');
      return true;
    }
    if (raw === 'deals' || raw === 'essentials') {
      setPanel('deals', { scroll: false, hash: false });
      scrollToHashEl('#deals');
      return true;
    }
    if (raw === 'ending' || raw === 'soon') {
      state.scope = 'soon';
      state.activeCat = 'all';
      state.favOnly = false;
      renderList();
      state.listRendered = true;
      setPanel('list', { scroll: false, hash: false });
      requestAnimationFrame(() => scrollToHashEl('#listHead', -2));
      return true;
    }
    if (raw === 'all' || raw === 'cards' || raw === 'list' || raw === 'quiz' || raw === 'trial' || raw === 'guide' || raw === 'deal') {
      const cat = (raw === 'cards' || raw === 'list') ? 'all' : raw;
      state.activeCat = cat;
      state.scope = cat === 'all' ? 'all' : 'cat';
      state.favOnly = false;
      renderList();
      state.listRendered = true;
      setPanel('list', { scroll: false, hash: false });
      requestAnimationFrame(() => scrollToHashEl('#listHead', -2));
      return true;
    }
    const item = state.items.find((it) => it.id === raw);
    if (item) {
      if (DEAL_CATS.indexOf(item.cat) >= 0) setPanel('deals', { scroll: false, hash: false });
      else { state.activeCat = item.cat; state.scope = 'cat'; renderList(); state.listRendered = true; setPanel('list', { scroll: false, hash: false }); }
      openItem(item.id, { hash: false });
      return true;
    }
    setPanel('deals', { scroll: false, hash: false });
    return false;
  }

  function initPurposeTabs() {
    const bar = $('#ptabs');
    if (!bar || bar.dataset.bound) return;
    bar.dataset.bound = '1';
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-panel]');
      if (!b) return;
      if (state.panel === b.dataset.panel) { scrollToPanel(); return; }
      const key = b.dataset.panel;
      // 탭을 옮기면 검색은 끝난 것으로 보고 검색어를 지웁니다(남은 검색어가 화면과 어긋나지 않게).
      if (state.query.trim() || state.prevView) { clearSearchInput(); state.prevView = null; }
      if (key === 'list') {
        // '3일마감' 탭은 3일 내 마감 건만, 전체 목록은 목록 안 [전체 보기]로 엽니다.
        state.scope = 'soon';
        state.activeCat = 'all';
        state.favOnly = false;
        state.prevView = null;
        clearSearchInput();
        renderList();
        state.listRendered = true;
      }
      setPanel(key, { push: true });
    });
    bar.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = $$('.ptab');
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
    });
    // 상단 [특가 전체 →]·[특가 N건 전체 보기]
    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-expand-deals]')) return;
      state.dealsExpanded = !state.dealsExpanded;
      renderDeals();
      if (state.dealsExpanded) $$('[data-expand-deals]').forEach((b) => { if (b.id !== 'dealMore') b.hidden = true; });
    });
  }

  function matchWords(hay, words) { return words.every((w) => hay.indexOf(w) >= 0); }

  // 검색은 특가·경품·가이드(항목)와 계산기·핵심 가이드를 함께 봅니다.
  // (그래서 안내 문구에도 범위를 그대로 적습니다.)
  function searchExtras(q) {
    const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
    const tools = ((state.site && state.site.tools) || []).filter((t) => matchWords(
      [t.title, t.desc, t.badge, (t.dealTags || []).join(' ')].join(' ').toLowerCase(), words));
    const sols = state.solutions.filter((s) => !solStatus(s).hidden && solMatches(s, String(q).toLowerCase()));
    if (!tools.length && !sols.length) return { html: '', tools: 0, sols: 0 };
    let html = '<section class="search-extra" aria-label="계산기·핵심 가이드 검색 결과">';
    if (tools.length) {
      html += '<h3 class="se-h"><span aria-hidden="true">🧮</span> 계산기 ' + tools.length + '개</h3><div class="se-list">' +
        tools.map((t) => '<button class="se-item" type="button" data-open-tool="' + esc(t.id) + '">' +
          '<span class="se-em" aria-hidden="true">' + esc(t.emoji) + '</span>' +
          '<span class="se-tx"><b>' + esc(t.title) + '</b><span>' + esc(t.desc) + '</span></span>' +
          '<span class="se-go" aria-hidden="true">→</span></button>').join('') + '</div>';
    }
    if (sols.length) {
      html += '<h3 class="se-h"><span aria-hidden="true">💡</span> 핵심 가이드 ' + sols.length + '건</h3><div class="se-list">' +
        sols.slice(0, 4).map((s) => '<button class="se-item" type="button" data-sol-jump="' + esc(s.id) + '">' +
          '<span class="se-em" aria-hidden="true">' + esc(s.emoji || '💡') + '</span>' +
          '<span class="se-tx"><b>' + esc(s.topic || s.title || '') + '</b><span>' + esc(s.summary || '') + '</span></span>' +
          '<span class="se-go" aria-hidden="true">→</span></button>').join('') + '</div>';
    }
    html += '</section>';
    return { html: html, tools: tools.length, sols: sols.length };
  }

  // 0건 화면 — 다음에 누를 것을 반드시 둘니다(초기화·추천 검색어·다른 탭).
  function emptyHTML(q) {
    const total = activeItems().length;
    if (state.favOnly) {
      return '<div class="empty"><strong>찜한 항목이 아직 없어요</strong>' +
        '<p>카드의 하트를 누르면 여기에 모입니다.</p>' +
        '<div class="empty-acts"><button class="detail-btn" type="button" data-empty="deals">오늘 특가 보기</button>' +
          '<button class="detail-btn ghost" type="button" data-empty="all">전체 ' + total + '건 보기</button></div></div>';
    }
    if (q) {
      const sugs = ['가습기', '연말정산', '전기요금', '실업급여', '고향사랑'];
      return '<div class="empty"><strong>‘' + esc(q) + '’ 검색 결과가 없어요</strong>' +
        '<p>검색은 특가·생필품·경품·가이드와 계산기·핵심 가이드까지 함께 봅니다. 검색어를 줄이거나 아래에서 다시 찾아보세요.</p>' +
        '<div class="empty-sugs"><span>추천 검색어</span>' +
          sugs.map((s) => '<button type="button" data-sug="' + esc(s) + '">' + esc(s) + '</button>').join('') + '</div>' +
        '<div class="empty-acts">' +
          '<button class="detail-btn" type="button" data-empty="clear">검색어 지우기</button>' +
          '<button class="detail-btn ghost" type="button" data-empty="tools">계산기에서 찾기</button>' +
          '<button class="detail-btn ghost" type="button" data-empty="solutions">핵심 가이드에서 찾기</button>' +
          '<button class="detail-btn ghost" type="button" data-empty="deals">특가 보기</button>' +
        '</div></div>';
    }
    return '<div class="empty"><strong>' + (state.scope === 'soon' ? '3일 안에 마감하는 항목이 없어요' : '이 목록에 항목이 없어요') + '</strong>' +
      '<p>' + (state.scope === 'soon'
        ? '전체 ' + total + '건에는 마감일이 더 남은 항목이 있습니다.'
        : '다른 카테고리를 눌러 보세요.') + '</p>' +
      '<div class="empty-acts"><button class="detail-btn" type="button" data-empty="all">전체 ' + total + '건 보기</button></div></div>';
  }

  // 지금 화면이 '무엇으로 걸러져 있는지'를 목록 위에 한 줄로 보여 줍니다.
  function updateFilterBar() {
    const bar = $('#activeFilter');
    if (!bar) return;
    const txt = $('#activeFilterText');
    const btn = $('#activeFilterClear');
    let text = '';
    let label = '';
    if (state.favOnly) { text = '찜한 항목만 보고 있어요'; label = '해제'; }
    else if (state.query.trim()) { text = '검색 중 — ‘' + state.query.trim() + '’'; label = '검색 지우기'; }
    else if (state.scope === 'soon') { text = '3일 내 마감만 보고 있어요 · ' + soonCount() + '건'; label = '전체 ' + activeItems().length + '건 보기'; }
    else if (state.scope === 'quick') { text = '⚡ 1분 컷만 보고 있어요 · ' + quickCount() + '건'; label = '전체 ' + activeItems().length + '건 보기'; }
    bar.hidden = !text;
    if (txt) txt.textContent = text;
    if (btn) {
      btn.textContent = label || '해제';
      btn.dataset.action = state.favOnly ? 'unfav' : (state.query.trim() ? 'clear' : 'all');
    }
  }

  function renderList() {
    const list = filtered();
    const cards = $('#cards');
    const q = state.query.trim();
    const cat = state.activeCat === 'all' ? { name: '전체' } : catOf(state.activeCat);

    let title;
    if (q) title = '‘' + q + '’ 검색 결과';
    else if (state.favOnly) title = '찜한 항목';
    else if (state.scope === 'soon') title = '3일 내 마감';
    else if (state.scope === 'quick') title = '⚡ 1분 컷';
    else if (state.scope === 'cat') title = cat.name;
    else title = '전체';
    $('#listTitle').textContent = title;
    $('#listCount').textContent = list.length + '건';
    cards.setAttribute('aria-busy', 'false');

    const extras = q ? searchExtras(q) : { html: '', tools: 0, sols: 0 };

    if (!list.length && !extras.tools && !extras.sols) {
      cards.innerHTML = emptyHTML(q);
    } else {
      let body = '';
      if (list.length) {
        // 마감일이 확인된 항목을 먼저 보여 주고, 날짜가 없는 항목은 구분선 아래로 모읍니다.
        const dated = [];
        const undated = [];
        list.forEach((it) => {
          if (DEAL_CATS.indexOf(it.cat) >= 0 || parseYmd(it.deadline)) dated.push(it);
          else undated.push(it);
        });
        if (!undated.length || !dated.length) {
          body = list.map(cardHTML).join('');
        } else {
          body = dated.map(cardHTML).join('') +
            '<div class="list-divider" role="separator"><span>마감일 미확인 ' + undated.length + '건</span>' +
              '<small>마감일이 확인된 항목 다음에 모았습니다 · 신청 전 원문에서 마감일 확인</small></div>' +
            undated.map(cardHTML).join('');
        }
      }
      cards.innerHTML = extras.html + body;
    }

    // 제목 아래 한 줄: 이 숫자를 어떻게 셌는지 화면에서 바로 보이게 합니다.
    const sub = $('#listSub');
    if (sub) {
      const total = activeItems().length;
      const toolsN = ((state.site && state.site.tools) || []).length;
      const solsN = state.solutions.filter((s) => !solStatus(s).hidden).length;
      if (q) {
        const bits = [];
        if (list.length) bits.push('특가·경품·가이드 ' + list.length + '건');
        if (extras.tools) bits.push('계산기 ' + extras.tools + '개');
        if (extras.sols) bits.push('핵심 가이드 ' + extras.sols + '건');
        sub.innerHTML = '항목 ' + total + ' · 계산기 ' + toolsN + ' · 핵심 가이드 ' + solsN + '에서 찾음 — ' + (bits.join(', ') || '결과 없음');
      } else if (state.favOnly) {
        sub.innerHTML = '이 기기에 저장된 찜 목록입니다 · 상단 하트를 다시 누르면 원래 화면으로 돌아갑니다.';
      } else if (state.scope === 'soon') {
        sub.innerHTML = '<b>' + today().slice(5).replace('-', '/') + ' 기준 3일 내 마감 ' + list.length + '건</b> · 전체 ' + total + '건 중 · 마감일 미확인 건은 [전체 ' + total + '건 보기]에서';
      } else if (state.scope === 'quick') {
        sub.innerHTML = '정답 공개 · 로그인 없이 1분 안에 끝나는 항목 <b>' + list.length + '건</b>만 모았습니다.';
      } else if (state.scope === 'cat') {
        sub.innerHTML = '‘' + esc(cat.name) + '’ ' + list.length + '건 · 확인일이 3일 넘은 카드는 확인일을 함께 표시합니다.';
      } else {
        sub.innerHTML = '특가·생필품 ' + (catCount('deal') + catCount('essentials')) + ' · 경품 ' + catCount('quiz') +
          ' · 가이드 ' + catCount('guide') + ' = 전체 ' + total + '건 (마감 지난 건 제외)';
      }
    }

    const total = state.items.length;
    const hidden = total - activeItems().length;
    const note = $('#hiddenNote');
    if (note) {
      if (hidden > 0) {
        note.hidden = false;
        note.textContent = '마감이 지난 ' + hidden + '건은 목록에서 자동으로 숨겼습니다.';
      } else {
        note.hidden = true;
      }
    }

    // 쿠팡 파트너스 링크가 보이는 목록에서만 공식 고지 문구를 목록 바로 위에 띄웁니다.
    const affLine = $('#listAff');
    if (affLine) affLine.hidden = !list.some((it) => DEAL_CATS.indexOf(it.cat) >= 0 && it.url);

    updateFilterBar();
    renderTabs();
    syncFavBtn();
  }

  function syncFavBtn() {
    const btn = $('#favBtn');
    const n = state.favs.size;
    const c = $('#favCount');
    c.textContent = n;
    c.dataset.zero = n === 0 ? 'true' : 'false';
    btn.setAttribute('aria-pressed', String(state.favOnly));
  }

  /* --------------------------- 카드 이벤트 --------------------------- */
  function bindCardEvents(root) {
    if (!root || root.dataset.cardBound) return;
    root.dataset.cardBound = '1';
    root.addEventListener('click', (e) => {
      const heart = e.target.closest('[data-heart]');
      if (heart) {
        e.stopPropagation();
        toggleFav(heart.dataset.heart);
        return;
      }
      const copy = e.target.closest('[data-copyurl]');
      if (copy) {
        e.preventDefault(); e.stopPropagation();
        copyAffiliateLink(copy.dataset.copyurl, copy);
        return;
      }
      const openBtn = e.target.closest('[data-open]');
      if (openBtn) { e.stopPropagation(); openItem(openBtn.dataset.open); return; }
      if (e.target.closest('a[href]')) return; // 링크는 그대로 열립니다.
      const card = e.target.closest('.card, .pcard');
      if (card) openItem(card.dataset.id);
    });
    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.card, .pcard');
      if (card && e.target === card) { e.preventDefault(); openItem(card.dataset.id); }
    });
  }

  function bindListEvents() {
    bindCardEvents($('#cards'));
    bindCardEvents($('#dealGrid'));
    const cards = $('#cards');
    if (cards && !cards.dataset.extraBound) {
      cards.dataset.extraBound = '1';
      cards.addEventListener('click', (e) => {
        const tool = e.target.closest('[data-open-tool]');
        if (tool) { openTool(tool.dataset.openTool); return; }
        const sol = e.target.closest('[data-sol-jump]');
        if (sol) { goSolution(sol.dataset.solJump); return; }
        const sug = e.target.closest('[data-sug]');
        if (sug) {
          const q = $('#q');
          if (q) { q.value = sug.dataset.sug; state.query = sug.dataset.sug; }
          const qc = $('#qClear'); if (qc) qc.hidden = false;
          renderList();
          return;
        }
        const act = e.target.closest('[data-empty]');
        if (!act) return;
        const kind = act.dataset.empty;
        if (kind === 'clear') { restoreSearchView(); }
        else if (kind === 'all') { state.scope = 'all'; state.activeCat = 'all'; renderList(); setUrlHash(panelHash(), true); }
        else if (kind === 'deals') { setPanel('deals', { scroll: '#deals', push: true }); }
        else if (kind === 'tools') { setPanel('tools', { push: true }); }
        else if (kind === 'solutions') { setPanel('solutions', { push: true }); }
      });
    }
  }

  // 찜 보기를 닫으면 찜을 열기 전 화면(탭·카테고리)으로 돌아갑니다.
  function exitFav() {
    state.favOnly = false;
    const pv = state.prevView;
    state.prevView = null;
    if (pv) { state.scope = pv.scope; state.activeCat = pv.activeCat; }
    else { state.scope = 'all'; state.activeCat = 'all'; }
    renderList();
    if (pv && pv.panel && pv.panel !== state.panel) setPanel(pv.panel, { push: true });
    else setUrlHash(panelHash(), true);
    syncFavBtn();
  }

  // 검색을 지우면 검색 전 화면으로 돌아갑니다(원래 탭 유지).
  function restoreSearchView() {
    const pv = state.prevView;
    state.prevView = null;
    clearSearchInput();
    if (pv) { state.scope = pv.scope; state.activeCat = pv.activeCat; }
    renderList();
    if (pv && pv.panel && pv.panel !== state.panel) setPanel(pv.panel, { push: true });
    else setUrlHash(panelHash(), true);
  }

  // 제휴 링크 복사 — 값은 이 기기 클립보드로만 들어갑니다.
  function copyAffiliateLink(url, btn) {
    if (!url) return;
    const done = () => {
      const label = btn.textContent;
      btn.textContent = '복사됨 ✓';
      setTimeout(() => { btn.textContent = label; }, 1600);
      toast('링크를 복사했어요. 붙여넣기만 하면 됩니다.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, () => fallbackCopy(url, done));
    } else {
      fallbackCopy(url, done);
    }
  }

  function fallbackCopy(text, done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    } catch (_) {
      toast('복사하지 못했어요. [보러가기]로 열어 주세요.');
    }
  }

  // 상단 AI 비서 카드 — 뮤즈 코드 원클릭 복사 (코드는 이 기기 클립보드로만 들어갑니다).
  function initAssistCard() {
    const btn = $('#assistCopy');
    if (!btn) return;
    const code = (btn.dataset.code || 'JYLW79').trim();
    const label = btn.textContent;
    let timer = null;
    const done = () => {
      btn.textContent = '복사됨!';
      btn.classList.add('is-done');
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.textContent = label;
        btn.classList.remove('is-done');
      }, 1800);
      toast('뮤즈 코드 ' + code + '를 복사했어요. 가입 후 48시간 안에 설정에서 붙여넣으세요.');
    };
    btn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done, () => fallbackCopy(code, done));
      } else {
        fallbackCopy(code, done);
      }
    });
  }

  function toggleFav(id) {
    if (state.favs.has(id)) state.favs.delete(id); else state.favs.add(id);
    saveFavs();
    $$('[data-heart="' + CSS.escape(id) + '"]').forEach((b) => {
      b.setAttribute('aria-pressed', String(state.favs.has(id)));
    });
    const footHeart = $('.btn-heart[data-heart="' + CSS.escape(id) + '"]');
    if (footHeart) footHeart.setAttribute('aria-pressed', String(state.favs.has(id)));
    toast(state.favs.has(id) ? '찜했어요. 상단 하트에서 모아 볼 수 있어요.' : '찜을 해제했어요.');
    syncFavBtn();
    if (state.favOnly) renderList();
  }

  // 탭을 바꾸면 결과가 바로 보이도록 목록 머리로 이동합니다.
  // (예전에는 '이미 목록 아래에 있을 때만' 스크롤해서, 페이지 맨 위의 혜택 카드에서
  //  탭을 바꾸면 탭만 조용히 바뀌고 화면은 그대로였습니다 → '눌러도 반응 없음')
  function scrollToList() { scrollToHashEl('#listHead', -2); }

  /* --------------------------- 관련 특가·제휴 CTA --------------------------- */
  // 구조: 항목(가이드·도구)에 related_deal_ids 가 있으면 그 순서대로,
  // 없으면 tags·dealTags 와 items.json 의 cat:"deal" 항목(tags·제목·요약)을 맞춰 띄웁니다.
  // 새 특가를 items.json 에 추가하면 코드 수정 없이 자동으로 후보가 됩니다.
  const DEAL_CATS = ['deal', 'essentials'];

  function findDeals(q, limit) {
    const deals = activeItems().filter((x) => DEAL_CATS.indexOf(x.cat) >= 0 && x.url && x.id !== q.id);
    const ids = q.related_deal_ids || [];
    const tags = (q.tags || []).map((t) => String(t).toLowerCase()).filter(Boolean);
    const scored = deals.map((d) => {
      let score = 0;
      const idx = ids.indexOf(d.id);
      if (idx >= 0) score += 100 - idx;
      const hay = [d.title, d.summary, (d.tags || []).join(' '), (d.meta || []).join(' ')].join(' ').toLowerCase();
      tags.forEach((t) => { if (t.length >= 2 && hay.includes(t)) score += 10; });
      return { d: d, score: score };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
    return scored.slice(0, limit || 2).map((x) => x.d);
  }

  const AFF_NOTICE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

  function dealCardHTML(d, placement) {
    const metaBits = [d.value, d.source, dateStamp(d.checkedAt)].filter(Boolean);
    return '<a class="deal-card" href="' + esc(d.url) + '" target="_blank" rel="sponsored noopener noreferrer"' +
      ' data-affiliate="' + esc(d.id) + '" data-affiliate-name="' + esc(d.title) + '" data-affiliate-placement="' + esc(placement || 'deal') + '">' +
      (d.thumb ? '<img class="dc-thumb" src="' + esc(d.thumb) + '" alt="" width="44" height="44" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
      '<span class="dc-body">' +
        '<span class="dc-tag">🔥 특가</span>' +
        '<b>' + esc(d.title) + '</b>' +
        '<span class="dc-meta">' + esc(metaBits.join(' · ')) + '</span>' +
      '</span>' +
      '<span class="dc-go" aria-hidden="true">보기 ↗</span>' +
    '</a>';
  }

  function relatedDealsHTML(q, opt) {
    const o = opt || {};
    // related_deal_ids 를 3개 이상 지정한 항목은 그만큼 띄웁니다(최대 3). 그 외에는 2개.
    const want = (q.related_deal_ids || []).length >= 3 ? 3 : 2;
    let deals = findDeals(q, want);
    let usedFallback = false;
    // 도구에는 관련 특가가 아직 없을 때 오늘 확인한 특가 1건만 대신 보여 줍니다(가이드에는 쓰지 않음).
    if (!deals.length && o.fallback) {
      deals = activeItems().filter((x) => DEAL_CATS.indexOf(x.cat) >= 0 && x.url).slice(0, 1);
      usedFallback = deals.length > 0;
    }
    if (!deals.length) return '';
    return '<section class="deal-section" aria-label="관련 특가">' +
      '<div class="deal-head"><span class="ds-kicker">제휴</span><h3>' +
        (usedFallback ? '오늘 확인한 특가' : '관련 특가') + '</h3></div>' +
      '<p class="ds-note">' + esc(AFF_NOTICE) + ' 구매 가격은 같고, 가격·재고는 확인 날짜 이후 바뀔 수 있습니다.</p>' +
      deals.map((d) => dealCardHTML(d, o.placement || (o.fallback ? 'tool' : 'guide'))).join('') +
      '<button class="ds-more" type="button" data-tab="deal">특가 전체 보기 →</button>' +
    '</section>';
  }

  /* --------------------- 글 주제별 핵심 가이드 (#solutions) --------------------- */
  // data/solutions.json 만 고치면 카드가 자동으로 늘어납니다. 아래 코드는 수정하지 않아도 됩니다.
  // 카드를 목록에서 빼려면 항목에 "hidden": true 를 넣습니다("deadline"이 지난 경우도 자동으로 숨김).
  // hidden 카드도 #solutions-<id> 링크로 들어오면 그 카드 하나만 펼쳐 보여 줍니다 — 발행한 글의 딥링크는 그대로 살아 있습니다.
  const WD = ['일', '월', '화', '수', '목', '금', '토'];

  function isoParts(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    return { y: y, mo: mo, d: d, wd: new Date(Date.UTC(y, mo - 1, d)).getUTCDay() };
  }
  function fmtMDW(s) {
    const p = isoParts(s);
    return p ? p.mo + '/' + p.d + '(' + WD[p.wd] + ')' : '';
  }
  function fmtDateTime(iso) {
    const p = isoParts(iso);
    if (!p) return '';
    const t = /T(\d{2}):(\d{2})/.exec(String(iso));
    return fmtMDW(iso) + (t ? ' ' + Number(t[1]) + ':' + t[2] : '');
  }

  function solStatus(s) {
    // "hidden": true 는 손으로 정리한 카드 — 목록·개수에서 빠지고 딥링크로만 열립니다.
    if (s.hidden === true) return { hidden: true, tone: 'none', label: '지난 안내' };
    const dl = daysLeft(s.deadline);
    if (dl !== null && dl < 0) return { hidden: true, tone: 'none', label: '' };
    if (s.opensAt) {
      const o = new Date(s.opensAt);
      if (!isNaN(o.getTime()) && Date.now() < o.getTime()) {
        return { tone: 'soon', label: fmtDateTime(s.opensAt) + ' 오픈' };
      }
    }
    if (s.startDate) {
      const sd = parseYmd(s.startDate);
      const t0 = parseYmd(today());
      if (sd && t0 && sd > t0) return { tone: 'soon', label: fmtMDW(s.startDate) + '부터' };
    }
    if (dl === null) return { tone: 'none', label: '상시' };
    if (dl === 0) return { tone: 'urgent', label: '오늘 마감' };
    if (dl <= 3) return { tone: 'urgent', label: 'D-' + dl + ' 마감' };
    return { tone: 'open', label: fmtMDW(s.deadline) + '까지' };
  }

  function loadSolChecks() {
    try {
      const o = JSON.parse(localStorage.getItem(LS_SOL) || '{}');
      return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    } catch (_) { return {}; }
  }
  function saveSolChecks() {
    try { localStorage.setItem(LS_SOL, JSON.stringify(state.solChecks)); } catch (_) {}
  }
  function solDoneSet(id) {
    const a = state.solChecks[id];
    return new Set(Array.isArray(a) ? a.map(Number) : []);
  }

  function solSorted() {
    return state.solutions.slice().sort(function (a, b) {
      return (Number(a.sort) || 100) - (Number(b.sort) || 100);
    });
  }
  function solMatches(s, q) {
    if (!q) return true;
    const hay = [
      s.topic, s.title, s.summary, s.kicker, s.tip, (s.tags || []).join(' '),
      (s.checks || []).map(function (c) { return (c.t || '') + ' ' + (c.d || ''); }).join(' ')
    ].join(' ').toLowerCase();
    return q.split(/\s+/).filter(Boolean).every(function (w) { return hay.indexOf(w) >= 0; });
  }

  function solDealsHTML(s) {
    const deals = (s.deals || []).map(function (id) {
      return state.items.find(function (x) { return x.id === id; });
    }).filter(function (d) { return d && d.url; });
    if (!deals.length) return '';
    return '<div class="sol-deal">' +
      '<div class="sol-deal-head"><span class="ds-kicker">제휴</span><span>관련 특가</span></div>' +
      '<p class="sol-aff">' + esc(AFF_NOTICE) + '</p>' +
      deals.map(function (d) {
        return '<a class="deal-card" href="' + esc(d.url) + '" target="_blank" rel="sponsored noopener noreferrer"' +
          ' data-affiliate="' + esc(d.id) + '" data-affiliate-name="' + esc(d.title) + '" data-affiliate-placement="solutions">' +
          (d.thumb ? '<img class="dc-thumb" src="' + esc(d.thumb) + '" alt="" width="44" height="44" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
          '<span class="dc-body"><span class="dc-tag">🔥 특가</span><b>' + esc(d.title) + '</b>' +
            '<span class="dc-meta">' + esc([d.value, d.valueNote, dateStamp(d.checkedAt)].filter(Boolean).join(' · ')) + '</span></span>' +
          '<span class="dc-go" aria-hidden="true">보기 ↗</span>' +
        '</a>';
      }).join('') +
    '</div>';
  }

  function solCardHTML(s, pinned) {
    const st = solStatus(s);
    if (st.hidden && !pinned) return '';
    const total = (s.checks || []).length;
    const raw = solDoneSet(s.id);
    const done = new Set(Array.from(raw).filter(function (i) { return i >= 0 && i < total; }));
    const pct = total ? Math.round(done.size / total * 100) : 0;
    const checks = (s.checks || []).map(function (c, i) {
      return '<label class="sol-check">' +
        '<input type="checkbox" data-sol-check="' + esc(s.id) + '" data-sol-idx="' + i + '"' + (done.has(i) ? ' checked' : '') + '>' +
        '<span class="sc-text"><strong>' + esc(c.t) + '</strong>' +
          (c.d ? '<small>' + esc(c.d) + '</small>' : '') + '</span>' +
      '</label>';
    }).join('');
    const links = (s.links || []).filter(function (l) { return l && l.url; }).map(function (l) {
      return '<a class="sol-link' + (l.primary ? ' is-primary' : '') + '" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(l.name) + ' <span aria-hidden="true">↗</span></a>';
    }).join('');
    const checked = s.checkedAt ? s.checkedAt.slice(5).replace('-', '/') + ' 기준' : '';

    return '<article class="sol-card' + (pinned ? ' is-archived' : '') + '" id="solutions-' + esc(s.id) + '" data-sol="' + esc(s.id) + '">' +
      '<div class="sol-head">' +
        '<span class="sol-kicker">' + esc(s.kicker || '핵심 가이드') + '</span>' +
        '<span class="sol-status" data-tone="' + st.tone + '">' + esc(st.label) + '</span>' +
      '</div>' +
      '<h3>' + esc(s.title || s.topic || '') + '</h3>' +
      (s.summary ? '<p class="sol-summary">' + esc(s.summary) + '</p>' : '') +
      (pinned ? '<p class="sol-arch">목록에서는 뺐지만 이 링크로는 그대로 열립니다. 확인 날짜 기준 내용이고, 새 글의 핵심 가이드로는 더 쌓지 않습니다.</p>' : '') +
      (s.callout ? '<div class="sol-callout"><strong>' + esc(s.callout.title || '') + '</strong><p>' + esc(s.callout.text || '') + '</p></div>' : '') +
      (total ? '<details class="sol-details" data-sol-details="' + esc(s.id) + '"' + (done.size ? ' open' : '') + '>' +
        '<summary><span class="sd-title">1분 체크리스트</span>' +
          '<span class="sol-count" data-sol-count="' + esc(s.id) + '">' + done.size + '/' + total + '</span>' +
          '<span class="sd-chev" aria-hidden="true">⌄</span></summary>' +
        '<div class="sol-bar"><i data-sol-bar="' + esc(s.id) + '" style="width: ' + pct + '%"></i></div>' +
        '<div class="sol-checks">' + checks + '</div>' +
      '</details>' : '') +
      (links ? '<div class="sol-links">' + links + '</div>' : '') +
      (s.tool ? '<button class="m-guide-cta sol-tool" type="button" data-tool="' + esc(s.tool) + '">' + esc(s.toolLabel || '바로 계산하기') + ' →</button>' : '') +
      solDealsHTML(s) +
      (s.tip ? '<p class="sol-tip"><b>알아두세요</b> ' + esc(s.tip) + '</p>' : '') +
      '<div class="sol-foot">' +
        (s.postUrl ? '<a class="sol-post" href="' + esc(s.postUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(s.postLabel || '글 다시 보기') + ' →</a>' : '<span></span>') +
        (checked ? '<span class="sol-checked">' + esc(checked) + '</span>' : '') +
      '</div>' +
    '</article>';
  }

  function renderSolTopics(list) {
    const nav = $('#solTopics');
    if (!nav) return;
    nav.innerHTML = list.map(function (s) {
      return '<a class="sol-chip" href="#solutions-' + esc(s.id) + '">' +
        '<span aria-hidden="true">' + esc(s.emoji || '•') + '</span>' + esc(s.topic || s.title || '') + '</a>';
    }).join('');
    nav.hidden = !list.length;
  }

  // 발행한 글·SNS에 걸린 #solutions-<id> 링크는 그대로 살립니다.
  // 손으로 정리한 카드("hidden": true)는 목록에서는 빠지지만, 그 카드로 들어오면 카드 하나만 다시 펼칩니다.
  function solHashId() {
    const m = /^#solutions-(.+)$/.exec(location.hash || '');
    if (!m) return '';
    let id = m[1];
    try { id = decodeURIComponent(id); } catch (_) {}
    return id;
  }
  function solPinnedArchived() {
    const id = solHashId();
    if (!id) return null;
    const s = state.solutions.find(function (x) { return x.id === id; });
    return s && s.hidden === true ? s : null;
  }

  function renderSolutions() {
    const listEl = $('#solList');
    if (!listEl) return;
    if (!state.solutionsLoaded) {
      listEl.innerHTML = '<p class="sol-loading">핵심 가이드를 불러오는 중…</p>';
      renderSolTopics([]);
      const n0 = $('#solHidden');
      if (n0) n0.hidden = true;
      return;
    }
    const all = solSorted().filter(function (s) { return !solStatus(s).hidden; });
    const sc = $('#solsCount');
    if (sc) sc.textContent = all.length + '개';
    const q = state.solQuery.trim().toLowerCase();
    const list = all.filter(function (s) { return solMatches(s, q); });
    renderSolTopics(all);

    // 검색 중이 아닐 때만, 정리한 카드의 딥링크를 맨 위에 하나 띄웁니다.
    const pinned = (!q && !state.solutionsError) ? solPinnedArchived() : null;
    const shown = pinned ? [pinned].concat(list) : list;

    if (!shown.length) {
      if (state.solutionsError) {
        listEl.innerHTML = '<div class="empty"><strong>핵심 가이드를 불러오지 못했어요</strong>' +
          '<p>잠시 뒤 새로고칠 주세요. 아래 목록과 도구는 그대로 쓸 수 있습니다.</p></div>';
      } else if (!all.length) {
        listEl.innerHTML = '<div class="empty"><strong>핵심 가이드 보드를 준비 중입니다</strong>' +
          '<p>새 글의 공식 바로가기·체크리스트가 여기에 쌓입니다.</p></div>';
      } else {
        listEl.innerHTML = '<div class="empty"><strong>‘' + esc(state.solQuery.trim()) + '’ 주제가 아직 없어요</strong>' +
          '<p>다른 말로 찾아보거나, 아래 목록에서 오늘 확인한 특가·가이드를 보세요.</p></div>';
      }
    } else {
      listEl.innerHTML = shown.map(function (s) { return solCardHTML(s, s === pinned); }).join('');
    }

    const hiddenN = solSorted().length - all.length;
    const note = $('#solHidden');
    if (note) {
      note.hidden = hiddenN <= 0;
      note.textContent = '기한이 지났거나 정리한 핵심 가이드 ' + hiddenN + '건은 목록에서 뺐습니다.';
    }
  }

  function updateSolProgress(id) {
    const s = state.solutions.find(function (x) { return x.id === id; });
    if (!s) return;
    const total = (s.checks || []).length;
    const done = solDoneSet(id);
    let n = 0;
    done.forEach(function (i) { if (i >= 0 && i < total) n++; });
    const c = document.querySelector('[data-sol-count="' + CSS.escape(id) + '"]');
    if (c) c.textContent = n + '/' + total;
    const bar = document.querySelector('[data-sol-bar="' + CSS.escape(id) + '"]');
    if (bar) bar.style.width = (total ? Math.round(n / total * 100) : 0) + '%';
    const card = document.querySelector('.sol-card[data-sol="' + CSS.escape(id) + '"]');
    if (card) card.classList.toggle('is-done', total > 0 && n === total);
  }

  function initSolutions() {
    const list = $('#solList');
    if (list && !list.dataset.bound) {
      list.dataset.bound = '1';
      list.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-tool]');
        if (btn) openTool(btn.dataset.tool);
      });
      list.addEventListener('change', function (e) {
        const cb = e.target.closest('[data-sol-check]');
        if (!cb) return;
        const id = cb.dataset.solCheck;
        const idx = Number(cb.dataset.solIdx);
        const s = state.solutions.find(function (x) { return x.id === id; });
        if (!s) return;
        const done = solDoneSet(id);
        if (cb.checked) done.add(idx); else done.delete(idx);
        state.solChecks[id] = Array.from(done).sort(function (a, b) { return a - b; });
        saveSolChecks();
        updateSolProgress(id);
        if ((s.checks || []).length && done.size === s.checks.length) {
          toast('다 챙겼어요. 체크 상태는 이 기기에 저장됩니다.');
        }
      });
    }

    const q = $('#solQ');
    if (q && !q.dataset.bound) {
      q.dataset.bound = '1';
      let timer = null;
      q.addEventListener('input', function () {
        state.solQuery = q.value;
        clearTimeout(timer);
        timer = setTimeout(renderSolutions, 110);
      });
    }

    if (!initSolutions.hashBound) {
      initSolutions.hashBound = true;
      // 해시 이동은 applyHash(전역 라우터)가 탭 전환까지 책임집니다.
    }
  }

  let solHighlightTimer = null;
  // 도구·가이드 모달에서 핵심 가이드 카드로 바로 건너뛸 때 (예: 계산기 결과 하단의 #solutions 딥링크)
  function goSolution(id) {
    if (!id) return;
    closeModal();
    state.solQuery = '';
    const q = $('#solQ');
    if (q) q.value = '';
    renderSolutions();
    const hash = '#solutions-' + id;
    if (location.hash === hash) scrollToSolutionHash();
    else location.hash = hash;
  }

  function scrollToSolutionHash() {
    const hash = location.hash || '';
    if (hash === '#solutions') {
      const sec = $('#solutions');
      if (sec) scrollToHashEl('#solutions');
      return;
    }
    const m = /^#solutions-(.+)$/.exec(hash);
    if (!m) return;
    let id = m[1];
    try { id = decodeURIComponent(id); } catch (_) {}
    let el = document.querySelector('.sol-card[data-sol="' + CSS.escape(id) + '"]');
    // 정리한 카드의 딥링크로 들어온 경우 — 아직 안 그렸으면 한 번 더 그리고 다시 찾습니다.
    if (!el && solPinnedArchived()) {
      renderSolutions();
      el = document.querySelector('.sol-card[data-sol="' + CSS.escape(id) + '"]');
    }
    if (!el) return;
    el.classList.add('is-target');
    const det = el.querySelector('details');
    if (det) det.open = true;
    clearTimeout(solHighlightTimer);
    solHighlightTimer = setTimeout(function () { el.classList.remove('is-target'); }, 4200);
    const tabsH = ($('#ptabs') || {}).offsetHeight || 0;
    const y = el.getBoundingClientRect().top + window.pageYOffset - headerHeight() - tabsH - 8;
    window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  }

  /* --------------------------- 도표 (HTML+SVG) --------------------------- */
  // 가이드 본문에서 { "t": "diagram", "id": "..." } 로 불러 씁니다. 그림자·그라데이션 없이 얇은 선만.
  const D_FONT = 'font-family="Pretendard, -apple-system, Apple SD Gothic Neo, sans-serif"';

  const DIAGRAMS = {
    'yearend-rates': {
      title: '공제율 비교 — 같은 100만원, 어디에 쓰느냐',
      cap: '카드 3종은 과세표준에서 빼는 소득공제, 연금·월세는 세금에서 직접 빼는 세액공제입니다. 방식이 달라 두 숫자를 그대로 더할 수는 없어요.',
      svg: function () {
        const BAR_X = 100, BAR_MAX = 200, MAXP = 40;
        const rows = [
          { y: 22, label: '신용카드', pct: 15, value: '15%', fill: '#0b1a3a' },
          { y: 48, label: '체크·현금영수증', pct: 30, value: '30%', fill: '#0b1a3a' },
          { y: 74, label: '전통시장·대중교통', pct: 40, value: '40%', fill: '#0b1a3a' },
          { y: 122, label: '연금저축·IRP', pct: 16.5, value: '16.5%', fill: '#c99a12' },
          { y: 148, label: '월세', pct: 17, value: '17%', fill: '#c99a12' }
        ];
        const g0 = '<text x="0" y="12" font-size="9.5" font-weight="700" fill="#5d677d" ' + D_FONT + '>소득공제 · 과세표준에서 빼는 비율</text>';
        const g1 = '<text x="0" y="110" font-size="9.5" font-weight="700" fill="#5d677d" ' + D_FONT + '>세액공제 · 세금에서 직접 빼는 비율</text>';
        const bar = function (r) {
          const w = Math.max(2, r.pct / MAXP * BAR_MAX);
          return '<text x="0" y="' + (r.y + 10) + '" font-size="10.5" fill="#2a3247" ' + D_FONT + '>' + r.label + '</text>' +
            '<rect x="' + BAR_X + '" y="' + r.y + '" width="' + BAR_MAX + '" height="13" rx="3" fill="#f0ece2"/>' +
            '<rect x="' + BAR_X + '" y="' + r.y + '" width="' + w.toFixed(1) + '" height="13" rx="3" fill="' + r.fill + '"/>' +
            '<text x="' + (BAR_X + BAR_MAX + 7) + '" y="' + (r.y + 10) + '" font-size="9.5" font-weight="700" fill="#12182a" ' + D_FONT + '>' + r.value + '</text>';
        };
        return '<svg viewBox="0 0 340 200" role="img" aria-label="소득공제·세액공제 항목별 공제율 막대 도표">' +
          g0 + rows.slice(0, 3).map(bar).join('') + g1 + rows.slice(3).map(bar).join('') +
          '<line x1="0" y1="176" x2="340" y2="176" stroke="#e8e2d5" stroke-width="1"/>' +
          '<text x="0" y="190" font-size="9" fill="#7d8698" ' + D_FONT + '>공제 한도: 카드 총급여 7천만 이하 300만 / 초과 250만원 · 연금 900만원 · 월세 1,000만원</text>' +
        '</svg>';
      }
    },

    'ele-tiers': {
      title: '한전 주택용 저압 3단계 — 400kWh 경계',
      cap: '2026년 4분기 기준(기후환경 9.0원·연료비 +5.0원 포함 전 단가). 부가세 10%와 전력산업기반기금 2.7%는 별도로 붙습니다.',
      svg: function () {
        const y = 52, h = 40;
        const seg = [
          { x1: 16, x2: 136, rate: '120.0원', base: '기본 910원', fill: '#8fd0a8' },
          { x1: 136, x2: 256, rate: '214.6원', base: '기본 1,600원', fill: '#f2c14e' },
          { x1: 256, x2: 316, rate: '307.3원', base: '기본 7,300원', fill: '#e8897c' }
        ];
        return '<svg viewBox="0 0 340 212" role="img" aria-label="주택용 전력 누진 3단계 막대 도표">' +
          '<text x="0" y="14" font-size="9" fill="#7d8698" ' + D_FONT + '>1kWh당 전력량요금(기후·연료비 포함)</text>' +
          seg.map(function (s) {
            const cx = (s.x1 + s.x2) / 2;
            return '<text x="' + cx + '" y="' + (y - 9) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#12182a" ' + D_FONT + '>' + s.rate + '</text>' +
              '<rect x="' + s.x1 + '" y="' + y + '" width="' + (s.x2 - s.x1) + '" height="' + h + '" fill="' + s.fill + '"/>' +
              '<text x="' + cx + '" y="' + (y + h + 14) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#2a3247" ' + D_FONT + '>' + s.base + '</text>';
          }).join('') +
          '<line x1="16" y1="' + (y + h + 22) + '" x2="316" y2="' + (y + h + 22) + '" stroke="#d9d3c6" stroke-width="1"/>' +
          '<text x="16" y="' + (y + h + 36) + '" text-anchor="middle" font-size="9" fill="#7d8698" ' + D_FONT + '>0</text>' +
          '<text x="136" y="' + (y + h + 36) + '" text-anchor="middle" font-size="9" fill="#7d8698" ' + D_FONT + '>200</text>' +
          '<text x="256" y="' + (y + h + 36) + '" text-anchor="middle" font-size="9" fill="#7d8698" ' + D_FONT + '>400</text>' +
          '<text x="316" y="' + (y + h + 36) + '" text-anchor="end" font-size="9" fill="#7d8698" ' + D_FONT + '>500kWh</text>' +
          '<line x1="256" y1="' + (y - 22) + '" x2="256" y2="' + (y + h + 22) + '" stroke="#d9483b" stroke-width="1" stroke-dasharray="3 3"/>' +
          '<circle cx="256" cy="' + (y + h) + '" r="3" fill="#d9483b"/>' +
          '<rect x="16" y="160" width="324" height="40" rx="8" fill="#fdf3d8" stroke="#f0dfae"/>' +
          '<text x="28" y="176" font-size="9.5" font-weight="800" fill="#7a5a0c" ' + D_FONT + '>400kWh → 401kWh: 기본요금 1,600원 → 7,300원</text>' +
          '<text x="28" y="190" font-size="9" fill="#7a5a0c" ' + D_FONT + '>1kWh 때문에 청구서가 약 6,780원 더 붙습니다.</text>' +
        '</svg>';
      }
    },

    'trial-flow': {
      title: '0원 체험단 선별 순서',
      cap: '세 관문을 모두 통과한 건만 신청합니다. 하나라도 걸리면 그 자리에서 접습니다 — 당첨돼도 돈이 나가면 체험단이 아니에요.',
      svg: function () {
        const W = 218, R = 8;
        const rows = [
          { y: 0, h: 34, t: '캠페인 상세 열기', kind: 'start' },
          { y: 50, h: 38, t: '자부담 0원인가?', kind: 'q' },
          { y: 104, h: 38, t: '배송비·반품비 0원인가?', kind: 'q' },
          { y: 158, h: 38, t: '미션 비용이 없나?', kind: 'q' },
          { y: 212, h: 38, t: '경쟁률 낮은 순으로 보기', kind: 'step' },
          { y: 266, h: 38, t: '신청 → 발표일 캘린더 등록', kind: 'end' }
        ];
        const dec = rows.filter(function (r) { return r.kind === 'q'; });
        const boxes = rows.map(function (r) {
          const fill = r.kind === 'q' ? '#fdf3d8' : r.kind === 'end' ? '#0b1a3a' : '#ffffff';
          const stroke = r.kind === 'q' ? '#eeda9f' : r.kind === 'end' ? '#0b1a3a' : '#e8e2d5';
          const tx = r.kind === 'end' ? '#ffffff' : '#12182a';
          return '<rect x="0" y="' + r.y + '" width="' + W + '" height="' + r.h + '" rx="' + R + '" fill="' + fill + '" stroke="' + stroke + '"/>' +
            '<text x="' + (W / 2) + '" y="' + (r.y + r.h / 2 + 3.5) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + tx + '" ' + D_FONT + '>' + r.t + '</text>';
        }).join('');
        const arrows = rows.slice(0, -1).map(function (r, i) {
          const y1 = r.y + r.h, y2 = rows[i + 1].y;
          return '<line x1="' + (W / 2) + '" y1="' + y1 + '" x2="' + (W / 2) + '" y2="' + (y2 - 2) + '" stroke="#b9b1a0" stroke-width="1"/>' +
            '<path d="M' + (W / 2 - 3) + ' ' + (y2 - 3) + ' L' + (W / 2 + 3) + ' ' + (y2 - 3) + ' L' + (W / 2) + ' ' + (y2 + 2) + ' Z" fill="#b9b1a0"/>';
        }).join('');
        const yes = rows.slice(1, 4).map(function (r) {
          const next = rows[rows.indexOf(r) + 1];
          return '<text x="' + (W / 2 + 5) + '" y="' + ((r.y + r.h + next.y) / 2 + 3) + '" font-size="8.5" fill="#7d8698" ' + D_FONT + '>예</text>';
        }).join('');
        const branches = dec.map(function (r) {
          const cy = r.y + r.h / 2;
          return '<line x1="' + W + '" y1="' + cy + '" x2="248" y2="' + cy + '" stroke="#c9c1b0" stroke-width="1" stroke-dasharray="3 3"/>' +
            '<text x="222" y="' + (cy - 4) + '" font-size="8.5" fill="#7d8698" ' + D_FONT + '>아니오</text>' +
            '<rect x="252" y="' + (cy - 12) + '" width="88" height="24" rx="6" fill="#ffffff" stroke="#e8e2d5"/>' +
            '<text x="296" y="' + (cy + 3.5) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5d677d" ' + D_FONT + '>건너뛰기</text>';
        }).join('');
        return '<svg viewBox="0 0 340 304" role="img" aria-label="0원 체험단 선별 체크 흐름 도표">' +
          boxes + arrows + yes + branches + '</svg>';
      }
    }
  };

  /* ------------------------------ 모달 ------------------------------ */
  const modal = {
    root: null, body: null, foot: null, titleEl: null, kickerEl: null, panel: null, closeBtn: null
  };

  function initModal() {
    modal.root = $('#modal');
    modal.body = $('#modalBody');
    modal.foot = $('#modalFoot');
    modal.titleEl = $('#modalTitle');
    modal.kickerEl = $('#modalKicker');
    modal.panel = $('.modal-panel');
    modal.closeBtn = $('#modalClose');
    modal.closeBtn.addEventListener('click', closeModal);
    modal.root.querySelector('.modal-backdrop').addEventListener('click', closeModal);
    bindModalEvents();
    document.addEventListener('keydown', (e) => {
      if (modal.root.hidden) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') trapFocus(e);
    });
  }

  function trapFocus(e) {
    const f = $$('a[href], button:not([disabled]), input, select, textarea', modal.panel)
      .filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // 숨은 내 돈 섹션·체크리스트 모달 사이 연결 (모달을 닫고 해당 섹션으로 이동)
  function jumpToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    if (!modal.root.hidden) closeModal();
    // 대상이 다른 목적 탭 안에 있으면 그 탭을 먼저 열고 이동합니다(숨은 탭 안으로 스크롤하면 화면이 그대로).
    const panel = target.closest('.panel');
    if (panel && panel.hidden) {
      const key = Object.keys(PANELS).find((k) => PANELS[k] === '#' + panel.id);
      if (key) setPanel(key, { scroll: false });
    }
    requestAnimationFrame(() => scrollToHashEl('#' + id));
    const first = target.querySelector('a, button');
    if (first) { try { first.focus({ preventScroll: true }); } catch (_) {} }
  }

  function bindHubLinks() {
    document.addEventListener('click', (e) => {
      const toolBtn = e.target.closest('[data-hub-tool]');
      if (toolBtn) { e.preventDefault(); openTool(toolBtn.dataset.hubTool); return; }
      const jump = e.target.closest('[data-hub-jump]');
      if (jump) { e.preventDefault(); jumpToSection(jump.dataset.hubJump); }
    });
  }

  function openModalShell(kicker, title) {
    state.lastFocus = document.activeElement;
    modal.currentItem = null;
    if (!modal.baseTitle) modal.baseTitle = document.title;
    modal.kickerEl.textContent = kicker || '';
    modal.titleEl.textContent = title || ''; // h2 only
    modal.body.innerHTML = '';
    modal.foot.innerHTML = '';
    modal.root.hidden = false;
    document.body.classList.add('modal-open');
    modal.body.scrollTop = 0;
    setTimeout(() => modal.closeBtn.focus({ preventScroll: true }), 30);
  }

  function closeModal() {
    modal.root.hidden = true;
    document.body.classList.remove('modal-open');
    modal.body.innerHTML = '';
    modal.foot.innerHTML = '';
    if (modal.baseTitle) document.title = modal.baseTitle;
    if (state.lastFocus && state.lastFocus.focus) {
      try { state.lastFocus.focus({ preventScroll: true }); } catch (_) {}
    }
    // 상세를 닫으면 지금 보고 있는 탭의 주소로 돌립니다(탭·새로고침·공유 유지).
    if (location.hash) setUrlHash(panelHash(), false);
  }

  function openItem(id, opts) {
    const o = opts || {};
    const it = state.items.find((x) => x.id === id);
    if (!it) { toast('항목을 찾지 못했어요.'); return; }
    openModalShell((catOf(it.cat).emoji || '') + ' ' + catOf(it.cat).name, it.title);
    if (it.guide) track('guide_open', { item_id: it.id, cat: it.cat, read_min: it.guide.readMin || null });

    const b = modal.body;
    const parts = [];

    parts.push('<div class="m-badges">' + ddayBadge(it) +
      (it.meta || []).map((m) => '<span class="dday" data-tone="none">' + esc(m) + '</span>').join('') + '</div>');
    parts.push('<div class="m-value"><strong>' + esc(it.value || '') + '</strong>' +
      (it.valueNote ? '<span>' + esc(it.valueNote) + '</span>' : '') + '</div>');
    if (it.summary) parts.push('<p class="m-summary">' + esc(it.summary) + '</p>');

    const d = it.detail || {};
    if (d.highlights && d.highlights.length) {
      parts.push('<h3 class="m-h">한눈에</h3><ul class="m-list">' +
        d.highlights.map((h) => '<li>' + esc(h) + '</li>').join('') + '</ul>');
    }
    if (d.answer && d.answer.length) {
      parts.push('<h3 class="m-h">정답</h3>' +
        d.answer.map((a) => '<span class="m-answer">' + esc(a) + '</span>').join(''));
    } else if (d.type === 'quiz') {
      parts.push('<p class="m-note">정답을 아직 확인하지 못한 건입니다. 공식 이벤트 페이지에서 문제와 보기를 직접 확인한 뒤 응모해 주세요. 정답이 확인되면 이 카드에 보완합니다.</p>');
    }
    if (d.type === 'survey') {
      parts.push('<p class="m-note">정답이 없는 설문 참여형입니다. 응답 내용은 추첨과 무관하니 솔직하게 적어 주세요.</p>');
    }
    if (d.steps && d.steps.length) {
      parts.push('<h3 class="m-h">참여 순서</h3><ol class="m-steps">' +
        d.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>');
    }
    if (it.guide && it.guide.body) {
      parts.push(renderGuide(it.guide.body));
    }
    if (d.notes && d.notes.length) {
      parts.push('<h3 class="m-h">알아두세요</h3><ul class="m-list">' +
        d.notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul>');
    }
    if (it.links && it.links.length) {
      parts.push('<div class="m-links">' + it.links.map((l) =>
        '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">↗ ' + esc(l.name) + '</a>').join('') + '</div>');
    }
    parts.push('<div class="m-meta"><span>출처 ' + esc(it.source || '-') + '</span><span>' +
      (DEAL_CATS.indexOf(it.cat) >= 0 && it.checkedAt ? esc(priceStamp(it.checkedAt)) :
        (it.checkedAt === today() ? '확인 ' : '등록 ') + esc(it.checkedAt || '-')) + '</span>' +
      (it.deadline ? '<span>마감 ' + esc(it.deadline) + '</span>' : '') + '</div>');

    b.innerHTML = parts.join('');
    const dealsHTML = relatedDealsHTML(it, { fallback: false });
    if (dealsHTML) {
      b.insertAdjacentHTML('beforeend', dealsHTML);
    } else if (DEAL_CATS.indexOf(it.cat) >= 0 && it.url) {
      b.insertAdjacentHTML('beforeend', '<p class="affiliate-note">' + esc(AFF_NOTICE) + '</p>');
    }

    const fav = state.favs.has(it.id);
    const isAffiliate = DEAL_CATS.indexOf(it.cat) >= 0 && !!it.url;
    // 외부 링크가 없는 항목(가이드 등)은 '갈 곳 없는 버튼'을 만들지 않습니다.
    // 원문 링크가 있으면 그것을, 없으면 같은 화면에서 이어 볼 곳을 안내합니다.
    let primary;
    if (it.url) {
      primary = '<a class="btn btn-primary" href="' + esc(it.url) + '" target="_blank" rel="' + (isAffiliate ? 'sponsored ' : '') + 'noopener noreferrer"' +
        (isAffiliate ? ' data-affiliate="' + esc(it.id) + '" data-affiliate-name="' + esc(it.title) + '" data-affiliate-placement="item_modal"' : '') +
        '>바로가기 ↗</a>';
    } else if ((it.links || []).length) {
      primary = '<a class="btn btn-primary" href="' + esc(it.links[0].url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(it.links[0].name || '원문') + ' ↗</a>';
    } else {
      primary = '<button class="btn btn-primary" type="button" data-tab="' + (it.cat === 'guide' ? 'quiz' : 'tools') + '">' +
        (it.cat === 'guide' ? '오늘 경품 퀴즈 보기 →' : '계산기 보기 →') + '</button>';
    }
    modal.foot.innerHTML =
      '<button class="btn btn-heart" type="button" data-heart="' + esc(it.id) + '" aria-pressed="' + fav + '" aria-label="찜하기">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.9 13.6a4.7 4.7 0 0 1 0-6.7 4.9 4.9 0 0 1 6.8 0l.3.3.3-.3a4.9 4.9 0 0 1 6.8 0 4.7 4.7 0 0 1 0 6.7Z"/></svg>' +
      '</button>' +
      (it.url ? '<button class="btn btn-ghost" type="button" data-share aria-label="공유하기">공유</button>' : '') +
      primary;

    modal.currentItem = it;
    document.title = it.title + ' — 필연 오늘득템';
    if (o.hash !== false) history.replaceState(null, '', '#' + encodeURIComponent(it.id));
  }

  function bindModalEvents() {
    modal.foot.addEventListener('click', (e) => {
      const h = e.target.closest('[data-heart]');
      if (h) { toggleFav(h.dataset.heart); return; }
      if (e.target.closest('[data-share]') && modal.currentItem) shareItem(modal.currentItem);
    });
    modal.body.addEventListener('click', (e) => {
      const cta = e.target.closest('[data-tool]');
      if (cta) { openTool(cta.dataset.tool); return; }
      const sol = e.target.closest('[data-solution]');
      if (sol) { goSolution(sol.dataset.solution); return; }
      const tab = e.target.closest('[data-tab]');
      if (tab) { closeModal(); setTab(tab.dataset.tab); return; }
      const item = e.target.closest('[data-item]');
      if (item) { openItem(item.dataset.item); }
    });
  }

  function renderGuide(body) {
    const out = ['<div class="m-guide">'];
    body.forEach((blk) => {
      if (blk.t === 'p') out.push('<p>' + esc(blk.text) + '</p>');
      else if (blk.t === 'h') out.push('<h3>' + esc(blk.text) + '</h3>');
      else if (blk.t === 'ul') out.push('<ul>' + blk.items.map((i) => '<li>' + esc(i) + '</li>').join('') + '</ul>');
      else if (blk.t === 'ol') out.push('<ol>' + blk.items.map((i) => '<li>' + esc(i) + '</li>').join('') + '</ol>');
      else if (blk.t === 'callout') out.push('<div class="m-callout"><strong>' + esc(blk.title) + '</strong><p>' + esc(blk.text) + '</p></div>');
      else if (blk.t === 'table') {
        out.push('<div class="m-table-wrap"><table class="m-table"><thead><tr>' +
          blk.head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
          blk.rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') +
          '</tbody></table></div>');
      } else if (blk.t === 'diagram') {
        const dg = DIAGRAMS[blk.id];
        if (dg) out.push('<figure class="diagram">' +
          (blk.title || dg.title ? '<figcaption class="diagram-title">' + esc(blk.title || dg.title) + '</figcaption>' : '') +
          dg.svg() +
          (dg.cap ? '<p class="diagram-cap">' + esc(dg.cap) + '</p>' : '') +
          '</figure>');
      } else if (blk.t === 'cta') {
        if (blk.tool) out.push('<button class="m-guide-cta" type="button" data-tool="' + esc(blk.tool) + '">' + esc(blk.text) + ' →</button>');
        else if (blk.tab) out.push('<button class="m-guide-cta" type="button" data-tab="' + esc(blk.tab) + '">' + esc(blk.text) + ' →</button>');
      }
    });
    out.push('</div>');
    return out.join('');
  }

  async function shareItem(it) {
    const url = location.origin + location.pathname + '#' + encodeURIComponent(it.id);
    const data = { title: '필연 오늘득템 — ' + it.title, text: it.summary || '', url: url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(url);
      toast('링크를 복사했어요.');
    } catch (_) {
      toast('공유를 취소했어요.');
    }
  }

  function openTool(id, opts) {
    const o = opts || {};
    const meta = (state.site && state.site.tools || []).find((t) => t.id === id);
    if (!meta) return;
    openModalShell('무료 도구 · ' + meta.badge, meta.title);
    track('tool_use', { tool_id: id, action: 'open' });
    // 개별 계산기 딥링크 — 이 주소(#tool-yearend)만 공유하면 같은 계산기가 열립니다.
    if (o.hash !== false) { try { history.replaceState(null, '', '#tool-' + encodeURIComponent(id)); } catch (_) {} }
    if (!window.PickyeonTools) { modal.body.textContent = '도구를 불러오지 못했어요.'; return; }
    window.PickyeonTools.render(id, {
      body: modal.body,
      foot: modal.foot,
      toast: toast,
      openItem: openItem,
      openTool: openTool,
      close: closeModal,
      comma: comma,
      won: won,
      today: today,
      track: function (name, params) {
        // 도구 안에서 실제로 계산·실행된 순간은 tool_use(calculate) 로 모아 보냅니다.
        if (name === 'tool_calculate') {
          track('tool_use', { tool_id: id, action: 'calculate' });
          return;
        }
        track(name, Object.assign({ tool_id: id }, params || {}));
      }
    });
    const dealsHTML = relatedDealsHTML({
      id: 'tool-' + id,
      tags: meta.dealTags || [],
      related_deal_ids: meta.dealIds || []
    }, { fallback: true, placement: 'tool' });
    if (dealsHTML) modal.body.insertAdjacentHTML('beforeend', dealsHTML);
  }

  /* ------------------------------ 초기화 ------------------------------ */
  function initHeaderEvents() {
    const q = $('#q');
    const qClear = $('#qClear');
    const row = $('#searchRow');
    const toggle = $('#searchToggle');
    let timer = null;

    // 검색은 헤더 아이콘으로 열고 닫습니다(첫 화면 높이를 아끼기 위해 기본은 접힘).
    function openSearch(open) {
      if (!row || !toggle) return;
      row.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '검색 닫기' : '검색 열기');
      syncHeaderVar();
      if (open) setTimeout(() => q.focus({ preventScroll: true }), 30);
    }
    if (toggle) toggle.addEventListener('click', () => openSearch(row.hidden));

    // 검색 결과는 목록 패널에 그려지므로, 결과가 보이는 자리까지 같이 데려갑니다.
    function rememberView() {
      if (!state.prevView) state.prevView = { panel: state.panel, scope: state.scope, activeCat: state.activeCat };
    }
    function runSearch() {
      if (!state.query.trim()) {
        if (state.prevView) { restoreSearchView(); return; }
        if (state.panel === 'list') renderList();
        return;
      }
      rememberView();
      goSearchResults();
    }

    q.addEventListener('input', () => {
      state.query = q.value;
      qClear.hidden = !q.value;
      if (q.value.trim()) rememberView();
      clearTimeout(timer);
      timer = setTimeout(runSearch, 140);
    });
    q.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); runSearch(); }
      if (e.key === 'Escape') openSearch(false);
    });
    qClear.addEventListener('click', () => {
      q.focus();
      restoreSearchView();
    });
    $('#favBtn').addEventListener('click', () => {
      if (state.favOnly) { exitFav(); return; }
      if (state.favs.size === 0) {
        toast('아직 찜한 항목이 없어요. 카드의 하트를 눌러 보세요.');
        return;
      }
      rememberView();
      state.favOnly = true;
      clearSearchInput();
      renderList();
      state.listRendered = true;
      setPanel('list', { scroll: '#listHead', push: true });
      syncFavBtn();
    });
    $('#activeFilterClear').addEventListener('click', () => {
      const a = $('#activeFilterClear').dataset.action;
      if (a === 'unfav') exitFav();
      else if (a === 'clear') restoreSearchView();
      else { state.scope = 'all'; state.activeCat = 'all'; renderList(); setUrlHash(panelHash(), true); }
    });
    $('#sortBtn').addEventListener('click', (e) => {
      state.sort = state.sort === 'deadline' ? 'default' : 'deadline';
      const on = state.sort === 'deadline';
      e.currentTarget.setAttribute('aria-pressed', String(on));
      e.currentTarget.textContent = on ? '마감임박순 ✓' : '기본순';
      renderList();
    });

    const toTop = $('#toTop');
    let toTopRaf = 0;
    // 버튼이 카드의 '자세히'·'보러가기' 같은 누를 것을 덮으면 잠시 숨깁니다.
    function checkToTopCover() {
      toTopRaf = 0;
      if (!toTop.classList.contains('show')) { toTop.classList.remove('is-cover'); return; }
      const r = toTop.getBoundingClientRect();
      // 버튼 영역의 왼쪽·가운데·오른쪽을 잠시 찍어, 아래에 누를 것이 있는지 봅니다.
      const pts = [[r.left + 3, r.top + r.height / 2], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 3, r.top + r.height / 2]];
      let cover = false;
      for (let i = 0; i < pts.length && !cover; i++) {
        const stack = document.elementsFromPoint ? document.elementsFromPoint(pts[i][0], pts[i][1]) : [];
        const under = stack.filter((el) => el !== toTop && !toTop.contains(el) && el.nodeType === 1)[0];
        if (under && under.closest && under.closest('.pactions, .pcard-foot, .card-foot, .card-actions, .season-item')) cover = true;
      }
      toTop.classList.toggle('is-cover', cover);
    }
    window.addEventListener('scroll', () => {
      toTop.classList.toggle('show', window.pageYOffset > 600);
      if (!toTopRaf) toTopRaf = requestAnimationFrame(checkToTopCover);
    }, { passive: true });
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    // 마지막 카드·푸터 위에 버튼이 겹치면(누를 것을 가리면) 버튼을 숨깁니다.
    const foot = document.querySelector('.site-footer');
    if (foot && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => toTop.classList.toggle('is-hidden', en.isIntersecting));
      }, { rootMargin: '0px 0px -20px 0px', threshold: 0.01 }).observe(foot);
    }

    window.addEventListener('resize', syncHeaderVar);
    window.addEventListener('resize', renderTabsHint);
    window.addEventListener('orientationchange', () => setTimeout(syncHeaderVar, 120));
    syncHeaderVar();
  }

  function renderChannels() {
    if (!state.site) return;
    $('#channels').innerHTML = (state.site.channels || []).map((c) =>
      '<a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">' + esc(c.emoji) + '</span>' + esc(c.name) + ' <span class="ext" aria-hidden="true">↗</span></a>'
    ).join('');
  }

  function showLoadError(err) {
    const errHtml = '<div class="empty"><strong>목록을 불러오지 못했어요</strong>' +
      '<p>잠시 뒤 다시 시도해 주세요. (데이터 파일을 읽지 못했습니다)</p>' +
      '<p style="margin-top:10px"><button class="detail-btn" type="button" onclick="location.reload()">다시 시도</button></p></div>';
    const dealGrid = $('#dealGrid');
    if (dealGrid) {
      dealGrid.setAttribute('aria-busy', 'false');
      delete dealGrid.dataset.staticSig;   // 정적 카드와 다른 내용이므로 다음 렌더에서 새로 그립니다.
      dealGrid.innerHTML = errHtml;
    }
    const cards = $('#cards');
    if (cards) {
      cards.setAttribute('aria-busy', 'false');
      cards.innerHTML = errHtml;
    }
    const badge = $('#statDateBadge');
    const meta = $('#heroMeta');
    const snap = meta ? (meta.getAttribute('data-snapshot-date') || '') : '';
    if (badge) {
      badge.textContent = (snap ? snap.slice(5).replace('-', '/') + ' 기준 · ' : '') + '연결 안 됨';
      badge.hidden = false;
    }
    console.error(err);
  }

  async function boot() {
    loadFavs();
    initModal();
    initHeaderEvents();
    initAssistCard();
    initConversionEvents();
    bindHubLinks();
    bindListEvents();
    initPurposeTabs();
    try {
      await loadAll();
    } catch (err) {
      showLoadError(err);
      return;
    }
    initAnalytics();
    renderStats();
    renderNotice();
    renderDeals();
    renderTools();
    renderSeason();
    renderSolutions();
    initSolutions();
    renderChannels();
    renderPurposeTabs();
    renderTabs();
    renderList();
    state.listRendered = true;

    // 카테고리 칩은 목록 패널 안에서만 전환합니다(패널을 벗어나지 않음).
    $('#tabs').addEventListener('click', (e) => {
      const q = e.target.closest('[data-quick]');
      if (q) { selectQuick(); return; }
      const t = e.target.closest('[data-cat]');
      if (t) selectCat(t.dataset.cat);
    });

    // 모달 밖에서 쓰는 [data-tab] CTA(시즌·핵심 가이드 하단 등)도 목록으로 데려갑니다.
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-tab]');
      if (!link || link.closest('#modal')) return;
      e.preventDefault();
      setTab(link.dataset.tab);
    });

    // 글 공유 링크·발행 글의 딥링크(#calculators·#solutions-… 등)를 탭과 함께 복원합니다.
    applyHash(true);
    window.addEventListener('hashchange', function () { applyHash(false); });
    window.addEventListener('popstate', function () { applyHash(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.PickyeonApp = { openItem: openItem, openTool: openTool, toast: toast, track: track };
})();
