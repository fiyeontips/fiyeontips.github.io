/* ==========================================================================
   필연 오늘득템 — app.js
   데이터(JSON) → 탭·카드·모달·검색·찜·마감 자동 숨김
   ========================================================================== */
(function () {
  'use strict';

  const LS_FAVS = 'fy_favs_v1';
  const state = {
    categories: [],
    items: [],
    site: null,
    activeCat: 'all',
    query: '',
    favOnly: false,
    sort: 'default',
    favs: new Set(),
    lastFocus: null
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
  }

  /* --------------------------- 계산/필터 --------------------------- */
  function isExpired(item) {
    const d = daysLeft(item.deadline);
    return d !== null && d < 0;
  }
  function activeItems() { return state.items.filter((it) => !isExpired(it)); }
  function catOf(id) { return state.categories.find((c) => c.id === id) || { id: id, name: id, emoji: '' }; }
  function catCount(id) {
    if (id === 'all') return activeItems().length;
    return activeItems().filter((it) => it.cat === id).length;
  }

  function filtered() {
    let list = activeItems();
    const q = state.query.trim().toLowerCase();
    if (!q && state.activeCat !== 'all') list = list.filter((it) => it.cat === state.activeCat);
    if (state.favOnly) list = list.filter((it) => state.favs.has(it.id));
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
    const soon = act.filter((it) => {
      const d = daysLeft(it.deadline);
      return d !== null && d >= 0 && d <= 3;
    }).length;
    $('#statOpen').innerHTML = act.length + '<small>건</small>';
    $('#statSoon').innerHTML = soon + '<small>건</small>';
    const v = (state.site && state.site.version) || today();
    $('#statUpdated').textContent = v.slice(5).replace('-', '.');
    $('#footerUpdated').textContent = v;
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
    $('#seasonList').innerHTML = s.items.map((it) => (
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
      else setTab(btn.dataset.actionId);
    });
  }

  function renderTabs() {
    const nav = $('#tabs');
    nav.setAttribute('role', 'tablist');
    const visible = state.categories.filter((c) => c.id === 'all' || catCount(c.id) > 0);
    nav.innerHTML = visible.map((c) => {
      const n = catCount(c.id);
      const label = (c.emoji ? c.emoji + ' ' : '') + c.name;
      return '<button class="tab" type="button" role="tab" data-cat="' + esc(c.id) + '"' +
        ' aria-selected="' + (state.activeCat === c.id ? 'true' : 'false') + '">' +
        esc(label) + '<span class="tab-n">' + n + '</span></button>';
    }).join('');
  }

  /* ------------------------------ 카드 ------------------------------ */
  function ddayBadge(it) {
    const d = daysLeft(it.deadline);
    if (d === null) {
      const label = it.cat === 'quiz' ? '종료일 미표기' : it.cat === 'deal' ? '가격 변동' : '상시';
      return '<span class="dday" data-tone="none">' + label + '</span>';
    }
    if (d === 0) return '<span class="dday" data-tone="today">오늘 마감</span>';
    const tone = d <= 2 ? 'urgent' : d <= 7 ? 'soon' : '';
    return '<span class="dday" data-tone="' + tone + '">D-' + d + '</span>';
  }

  function cardHTML(it) {
    const c = catOf(it.cat);
    const fav = state.favs.has(it.id);
    return '<article class="card" data-id="' + esc(it.id) + '" tabindex="0" aria-label="' + esc(it.title) + ' 상세 보기">' +
      '<div class="card-top">' +
        '<span class="card-cat" data-cat="' + esc(it.cat) + '">' + esc((c.emoji ? c.emoji + ' ' : '') + c.name) + '</span>' +
        '<div class="card-top-right">' + ddayBadge(it) + '</div>' +
      '</div>' +
      '<h3>' + esc(it.title) + '</h3>' +
      '<div class="card-value"><strong>' + esc(it.value || '') + '</strong>' +
        (it.valueNote ? '<span>' + esc(it.valueNote) + '</span>' : '') + '</div>' +
      '<p class="card-summary">' + esc(it.summary || '') + '</p>' +
      ((it.meta && it.meta.length) ? '<div class="card-tags">' + it.meta.map((m) => '<span>' + esc(m) + '</span>').join('') + '</div>' : '') +
      '<div class="card-foot">' +
        '<span class="card-src"><b>' + esc(it.source || '') + '</b>' + (it.checkedAt ? ' · ' + esc(it.checkedAt.slice(5).replace('-', '/')) + ' 확인' : '') + '</span>' +
        '<span class="card-actions">' +
          '<button class="heart" type="button" data-heart="' + esc(it.id) + '" aria-pressed="' + fav + '" aria-label="' + esc(it.title) + ' 찜하기">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.9 13.6a4.7 4.7 0 0 1 0-6.7 4.9 4.9 0 0 1 6.8 0l.3.3.3-.3a4.9 4.9 0 0 1 6.8 0 4.7 4.7 0 0 1 0 6.7Z"/></svg>' +
          '</button>' +
          '<button class="detail-btn" type="button" data-open="' + esc(it.id) + '">자세히</button>' +
        '</span>' +
      '</div>' +
    '</article>';
  }

  function renderList() {
    const list = filtered();
    const cards = $('#cards');
    const cat = state.activeCat === 'all' ? { name: '전체' } : catOf(state.activeCat);
    $('#listTitle').textContent = state.query.trim() ? '‘' + state.query.trim() + '’ 검색 결과' : (state.favOnly ? '찜한 항목' : cat.name);
    $('#listCount').textContent = list.length + '건';
    cards.setAttribute('aria-busy', 'false');

    if (!list.length) {
      cards.innerHTML = '<div class="empty"><strong>' +
        (state.favOnly ? '찜한 항목이 아직 없어요' : '조건에 맞는 항목이 없어요') + '</strong>' +
        '<p>' + (state.favOnly ? '카드의 하트를 누르면 여기에 모입니다.' : '검색어를 줄이거나 다른 카테고리를 눌러 보세요.') + '</p></div>';
    } else {
      cards.innerHTML = list.map(cardHTML).join('');
    }

    const total = state.items.length;
    const hidden = total - activeItems().length;
    const note = $('#hiddenNote');
    if (hidden > 0) {
      note.hidden = false;
      note.textContent = '마감이 지난 ' + hidden + '건은 목록에서 자동으로 숨겼습니다.';
    } else {
      note.hidden = true;
    }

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
  function bindListEvents() {
    const cards = $('#cards');
    cards.addEventListener('click', (e) => {
      const heart = e.target.closest('[data-heart]');
      if (heart) {
        e.stopPropagation();
        toggleFav(heart.dataset.heart);
        return;
      }
      const openBtn = e.target.closest('[data-open]');
      if (openBtn) { openItem(openBtn.dataset.open); return; }
      const card = e.target.closest('.card');
      if (card) openItem(card.dataset.id);
    });
    cards.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.card');
      if (card && e.target === card) { e.preventDefault(); openItem(card.dataset.id); }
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

  function setTab(id) {
    state.activeCat = id;
    state.favOnly = false;
    state.query = '';
    $('#q').value = '';
    $('#qClear').hidden = true;
    $('#activeFilter').hidden = true;
    renderTabs();
    renderList();
    const activeBtn = $('#tabs [data-cat="' + CSS.escape(id) + '"]');
    if (activeBtn) { try { activeBtn.focus({ preventScroll: true }); } catch (_) {} }
    scrollToList();
  }

  function scrollToList() {
    const head = $('.list-head');
    if (!head) return;
    const y = head.getBoundingClientRect().top + window.pageYOffset - 118;
    if (window.pageYOffset > y - 40) window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }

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
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function openItem(id) {
    const it = state.items.find((x) => x.id === id);
    if (!it) { toast('항목을 찾지 못했어요.'); return; }
    openModalShell((catOf(it.cat).emoji || '') + ' ' + catOf(it.cat).name, it.title);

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
        '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">↗ ' + esc(l.name) + '</a>').join('') + '</div>');
    }
    parts.push('<div class="m-meta"><span>출처 ' + esc(it.source || '-') + '</span><span>확인 ' + esc(it.checkedAt || '-') + '</span>' +
      (it.deadline ? '<span>마감 ' + esc(it.deadline) + '</span>' : '') + '</div>');

    b.innerHTML = parts.join('');

    const fav = state.favs.has(it.id);
    const primary = it.url
      ? '<a class="btn btn-primary" href="' + esc(it.url) + '" target="_blank" rel="noopener">바로가기 ↗</a>'
      : '<button class="btn btn-primary" type="button" data-share>이 페이지 공유하기</button>';
    modal.foot.innerHTML =
      '<button class="btn btn-heart" type="button" data-heart="' + esc(it.id) + '" aria-pressed="' + fav + '" aria-label="찜하기">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.9 13.6a4.7 4.7 0 0 1 0-6.7 4.9 4.9 0 0 1 6.8 0l.3.3.3-.3a4.9 4.9 0 0 1 6.8 0 4.7 4.7 0 0 1 0 6.7Z"/></svg>' +
      '</button>' +
      (it.url ? '<button class="btn btn-ghost" type="button" data-share aria-label="공유하기">공유</button>' : '') +
      primary;

    modal.currentItem = it;
    document.title = it.title + ' — 필연 오늘득템';
    history.replaceState(null, '', '#' + encodeURIComponent(it.id));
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

  function openTool(id) {
    const meta = (state.site && state.site.tools || []).find((t) => t.id === id);
    if (!meta) return;
    openModalShell('무료 도구 · ' + meta.badge, meta.title);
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
      today: today
    });
  }

  /* ------------------------------ 초기화 ------------------------------ */
  function initHeaderEvents() {
    const q = $('#q');
    let timer = null;
    q.addEventListener('input', () => {
      state.query = q.value;
      $('#qClear').hidden = !q.value;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (state.favOnly) {
          state.favOnly = false;
          $('#activeFilter').hidden = true;
        }
        renderList();
      }, 110);
    });
    $('#qClear').addEventListener('click', () => {
      q.value = ''; state.query = ''; $('#qClear').hidden = true; q.focus(); renderList();
    });
    $('#favBtn').addEventListener('click', () => {
      state.favOnly = !state.favOnly;
      if (state.favOnly && state.favs.size === 0) {
        state.favOnly = false;
        toast('아직 찜한 항목이 없어요. 카드의 하트를 눌러 보세요.');
        syncFavBtn();
        return;
      }
      $('#activeFilter').hidden = !state.favOnly;
      $('#activeFilterText').textContent = state.favOnly ? '찜한 항목만 보고 있어요' : '';
      renderList();
      if (state.favOnly) scrollToList();
    });
    $('#activeFilterClear').addEventListener('click', () => {
      state.favOnly = false;
      $('#activeFilter').hidden = true;
      renderList();
    });
    $('#sortBtn').addEventListener('click', (e) => {
      state.sort = state.sort === 'deadline' ? 'default' : 'deadline';
      const on = state.sort === 'deadline';
      e.currentTarget.setAttribute('aria-pressed', String(on));
      e.currentTarget.textContent = on ? '마감임박순 ✓' : '마감임박순';
      renderList();
    });

    const toTop = $('#toTop');
    window.addEventListener('scroll', () => {
      toTop.classList.toggle('show', window.pageYOffset > 600);
    }, { passive: true });
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  function renderChannels() {
    if (!state.site) return;
    $('#channels').innerHTML = (state.site.channels || []).map((c) =>
      '<a href="' + esc(c.url) + '" target="_blank" rel="noopener"><span aria-hidden="true">' + esc(c.emoji) + '</span>' + esc(c.name) + '</a>'
    ).join('');
  }

  function showLoadError(err) {
    const cards = $('#cards');
    cards.setAttribute('aria-busy', 'false');
    cards.innerHTML = '<div class="empty"><strong>목록을 불러오지 못했어요</strong>' +
      '<p>잠시 뒤 새로고침해 주세요. (데이터 파일을 읽지 못했습니다)</p>' +
      '<p style="margin-top:10px"><button class="detail-btn" type="button" onclick="location.reload()">새로고침</button></p></div>';
    console.error(err);
  }

  async function boot() {
    loadFavs();
    initModal();
    initHeaderEvents();
    bindListEvents();
    try {
      await loadAll();
    } catch (err) {
      showLoadError(err);
      return;
    }
    renderStats();
    renderNotice();
    renderTools();
    renderSeason();
    renderChannels();
    renderTabs();
    renderList();

    $('#tabs').addEventListener('click', (e) => {
      const t = e.target.closest('[data-cat]');
      if (t) setTab(t.dataset.cat);
    });

    // 공유 링크(#item-id)로 들어온 경우 바로 열기
    const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (hash && state.items.some((it) => it.id === hash)) {
      setTimeout(() => openItem(hash), 120);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.PickyeonApp = { openItem: openItem, openTool: openTool, toast: toast };
})();
