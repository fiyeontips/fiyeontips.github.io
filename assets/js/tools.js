/* ==========================================================================
   필연 오늘득템 — tools.js
   무료 도구 6종: 금전운 타로 / 연말정산 / 전기·난방비 / 정기결제 누수 / 숨은 돈 체크리스트 / 자유의 개월 수
   ========================================================================== */
(function () {
  'use strict';

  const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
  const manwon = (n) => Math.round(n).toLocaleString('ko-KR') + '만원';

  function h(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  /* ============================ 1. 금전운 타로 ============================ */
  const TAROT = [
    {
      id: 1, emoji: '🌱', name: '금빛 씨앗', key: '복리의 시작',
      money: '오늘 아낀 작은 돈은 3개월 뒤에 체감으로 돌아옵니다. 큰 결정보다 매일의 1,000원이 먼저예요.',
      tip: '오늘 마신 커피 한 잔 값(약 4,500원)을 저축계좌로 옮겨 보세요.',
      item: '텀블러', number: 7, color: '황금색',
      action: { type: 'tool', id: 'yearend', label: '연금저축 얼마나 넣을지 계산해 보기' }
    },
    {
      id: 2, emoji: '🍀', name: '네잎클로버', key: '뜻밖의 이득',
      money: '예상하지 못한 환급·포인트가 들어올 수 있는 날입니다. 찾아보지 않으면 그대로 사라져요.',
      tip: '카드 포인트 통합조회를 1회 돌려 보세요. 3분이면 끝납니다.',
      item: '동전', number: 3, color: '초록색',
      action: { type: 'tool', id: 'checklist', label: '숨은 돈 체크리스트 열기' }
    },
    {
      id: 3, emoji: '🧾', name: '영수증의 수호자', key: '증빙의 힘',
      money: '오늘 남긴 증빙 하나가 연말정산에서 돈이 됩니다. 버리기 전에 사진 한 장.',
      tip: '이번 달 영수증 3장만 사진으로 남겨 두세요.',
      item: '메모지', number: 4, color: '아이보리',
      action: { type: 'tool', id: 'yearend', label: '내 공제 항목 계산하기' }
    },
    {
      id: 4, emoji: '🏺', name: '저금 항아리', key: '먼저 떼어놓기',
      money: '남은 돈을 모으는 게 아니라, 먼저 떼어놓는 쪽이 오래 갑니다.',
      tip: '월급날 자동이체를 1만원이라도 걸어 두세요.',
      item: '유리병', number: 9, color: '남색',
      action: { type: 'tab', id: 'guide', label: '연말정산 공제 5가지 읽기' }
    },
    {
      id: 5, emoji: '🌊', name: '잔물결', key: '새는 돈',
      money: '큰 지출보다 매달 새는 작은 결제가 발목을 잡는 날입니다. 정기결제를 한 번 훑어보세요.',
      tip: '지난달 정기결제 목록에서 안 쓴 것 1개를 해지하세요.',
      item: '손수건', number: 2, color: '하늘색',
      action: { type: 'tool', id: 'subs', label: '안 쓰는 구독 누수 계산하기' }
    },
    {
      id: 6, emoji: '🔥', name: '불꽃 예산', key: '충동 경계',
      money: '오늘은 장바구니가 위험합니다. 결제 버튼보다 24시간이 먼저예요.',
      tip: '사고 싶은 것을 장바구니에 넣고 내일 다시 보세요.',
      item: '초콜릿', number: 1, color: '빨간색',
      action: { type: 'tab', id: 'deal', label: '오늘 특가 비교해서 보기' }
    },
    {
      id: 7, emoji: '🪙', name: '쌍둥이 동전', key: '두 배 적립',
      money: '같은 돈을 써도 결제 수단에 따라 공제율이 두 배 차이 납니다.',
      tip: '오늘 결제 한 번은 체크카드로 해 보세요. 공제율 30%.',
      item: '동전 지갑', number: 8, color: '은색',
      action: { type: 'tool', id: 'yearend', label: '카드 공제 한도 계산하기' }
    },
    {
      id: 8, emoji: '🧭', name: '나침반', key: '지출 점검',
      money: '방향을 잃었을 때는 지도보다 고정비를 먼저 봅니다.',
      tip: '이번 주 고정비 3개(통신·구독·보험)를 확인하세요.',
      item: '볼펜', number: 6, color: '청록색',
      action: { type: 'tab', id: 'guide', label: '겨울 전기요금 구조 읽기' }
    },
    {
      id: 9, emoji: '🌳', name: '참나무', key: '천천히 오래',
      money: '오늘의 선택은 10년 뒤에 보입니다. 연금계좌는 하루라도 빨리 시작하는 쪽이 유리해요.',
      tip: '연금저축에 1만원이라도 넣어 한도를 채워 보세요.',
      item: '보온병', number: 5, color: '초록색',
      action: { type: 'tool', id: 'yearend', label: '연금계좌 절세액 계산하기' }
    },
    {
      id: 10, emoji: '🪞', name: '거울', key: '구독 점검',
      money: '쓰지 않는 구독은 매달 조용히 빠져나갑니다. 오늘 거울처럼 한 번 비춰 보세요.',
      tip: '휴대폰 결제 내역에서 정기결제만 모아 보세요.',
      item: '무선이어폰', number: 11, color: '회색',
      action: { type: 'tool', id: 'subs', label: '정기결제 연 누적 계산하기' }
    },
    {
      id: 11, emoji: '🧺', name: '빈 바구니', key: '비우기',
      money: '안 쓰는 물건을 팔면 지출을 줄이는 것보다 빠릅니다.',
      tip: '안 쓰는 물건 1개를 중고로 올려 보세요.',
      item: '에코백', number: 12, color: '베이지',
      action: { type: 'tool', id: 'checklist', label: '안 쓰는 물건·숨은 돈 10개 점검하기' }
    },
    {
      id: 12, emoji: '☂️', name: '우산', key: '비상금',
      money: '비상금은 금액보다 ‘손대지 않는 통장’이 핵심입니다.',
      tip: '비상금 통장에 1만원만 옮겨 보세요.',
      item: '우산', number: 10, color: '감청색',
      action: { type: 'tool', id: 'checklist', label: '환급 항목 점검하기' }
    },
    {
      id: 13, emoji: '🐢', name: '거북이', key: '꾸준함',
      money: '하루 3분이 한 달 90분이 됩니다. 앱테크도 루틴이 이깁니다.',
      tip: '만보기 포인트를 오늘 안에 받아 두세요.',
      item: '양말', number: 14, color: '카키',
      action: { type: 'tab', id: 'quiz', label: '경품 퀴즈 보기' }
    },
    {
      id: 14, emoji: '🎯', name: '과녁', key: '목표 저축',
      money: '목표가 하나면 지출 결정이 빨라집니다.',
      tip: '올해 안에 모을 금액 1개만 정해 메모해 두세요.',
      item: '스티커', number: 13, color: '주황색',
      action: { type: 'tool', id: 'yearend', label: '환급액 계산하기' }
    },
    {
      id: 15, emoji: '🧊', name: '얼음 결정', key: '냉정한 비교',
      money: '할인율보다 결제 금액을 봐야 하는 날입니다.',
      tip: '사려는 물건을 3곳에서 가격 비교해 보세요.',
      item: '손난로', number: 15, color: '흰색',
      action: { type: 'tab', id: 'deal', label: '오늘 특가 보기' }
    },
    {
      id: 16, emoji: '🌙', name: '달', key: '지름신 주의',
      money: '밤에 결정한 지출은 다음 날 후회하는 경우가 많습니다.',
      tip: '오늘 큰 지출은 내일 아침으로 미뤄 보세요.',
      item: '립밤', number: 16, color: '보라색',
      action: { type: 'tab', id: 'guide', label: '가이드에서 기준 세우기' }
    }
  ];

  const tarotKey = () => 'fy_tarot_' + new Date().toISOString().slice(0, 10);

  function renderTarot(ctx) {
    const saved = (() => { try { return Number(localStorage.getItem(tarotKey())) || 0; } catch (_) { return 0; } })();
    const savedCard = saved ? TAROT.find((c) => c.id === saved) : null;

    if (savedCard) {
      const intro = h('<p class="tarot-intro">오늘은 이미 카드를 뽑았어요. 결과는 자정이 지나면 새로 뽑을 수 있습니다.</p>');
      ctx.body.appendChild(intro);
      showResult(savedCard, true, ctx);
      return;
    }

    const intro = h('<p class="tarot-intro">오늘 하루 소비운을 카드 한 장으로 봅니다. 카드를 누르면 바로 뒤집혀요. 결과는 오늘 하루 이 기기에 저장됩니다.</p>');
    ctx.body.appendChild(intro);

    const grid = h('<div class="tarot-grid" role="group" aria-label="타로 카드 16장"></div>');
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tarot-card';
      b.textContent = '✦';
      b.setAttribute('aria-label', (i + 1) + '번 카드 뽑기');
      b.addEventListener('click', () => {
        const card = TAROT[Math.floor(Math.random() * TAROT.length)];
        try { localStorage.setItem(tarotKey(), String(card.id)); } catch (_) {}
        Array.from(grid.children).forEach((c) => { c.disabled = true; });
        if (ctx.track) ctx.track('tool_calculate', { action: 'tarot_draw' });
        showResult(card, false, ctx);
      });
      grid.appendChild(b);
    }
    ctx.body.appendChild(grid);

    function showResult(card, isSaved, ctx2) {
      const gr = ctx2.body.querySelector('.tarot-grid');
      if (gr) gr.style.display = 'none';
      const it = ctx2.body.querySelector('.tarot-intro');
      if (it) it.style.display = 'none';
      const wrap = h(
        '<div class="tarot-result">' +
          '<div class="tarot-big">' +
            '<div class="t-emoji" aria-hidden="true">' + card.emoji + '</div>' +
            '<div class="t-name">' + card.name + '</div>' +
            '<div class="t-key">' + card.key + '</div>' +
          '</div>' +
          '<div class="tarot-lines">' +
            '<div class="tarot-line"><span>오늘의 소비운</span><p>' + card.money + '</p></div>' +
            '<div class="tarot-line"><span>오늘의 절약 팁</span><p>' + card.tip + '</p></div>' +
            '<div class="tarot-line"><span>행운 아이템 · 숫자 · 색</span><p>' + card.item + ' · ' + card.number + ' · ' + card.color + '</p></div>' +
          '</div>' +
          '<button class="m-guide-cta" type="button" data-tarot-action>『' + card.key + '』 ' + card.action.label + ' →</button>' +
          (isSaved ? '<p class="calc-foot">오늘 뽑은 카드로 고정되어 있어요. 내일 다시 뽑을 수 있습니다.</p>' : '') +
          '<button class="tarot-again" type="button">다시 뽑기</button>' +
        '</div>'
      );
      wrap.querySelector('[data-tarot-action]').addEventListener('click', () => {
        ctx2.close();
        if (card.action.type === 'tool') ctx2.openTool(card.action.id);
        else {
          const tabBtn = document.querySelector('[data-cat="' + card.action.id + '"]');
          if (tabBtn) tabBtn.click();
        }
      });
      wrap.querySelector('.tarot-again').addEventListener('click', () => {
        try { localStorage.removeItem(tarotKey()); } catch (_) {}
        clear(ctx2.body);
        clear(ctx2.foot);
        renderTarot(ctx2);
      });
      ctx2.body.appendChild(wrap);
    }
  }

  /* ========================== 2. 연말정산 계산기 ========================== */
  const TAX_BRACKETS = [
    { cap: 14000000, rate: 0.06, sub: 0 },
    { cap: 50000000, rate: 0.15, sub: 1260000 },
    { cap: 88000000, rate: 0.24, sub: 5760000 },
    { cap: 150000000, rate: 0.35, sub: 15440000 },
    { cap: 300000000, rate: 0.38, sub: 19940000 },
    { cap: 500000000, rate: 0.40, sub: 25940000 },
    { cap: 1000000000, rate: 0.42, sub: 35940000 },
    { cap: Infinity, rate: 0.45, sub: 65940000 }
  ];

  function laborDeduction(gross) {
    let d;
    if (gross <= 5000000) d = gross * 0.7;
    else if (gross <= 15000000) d = 3500000 + (gross - 5000000) * 0.4;
    else if (gross <= 45000000) d = 7500000 + (gross - 15000000) * 0.15;
    else if (gross <= 100000000) d = 12000000 + (gross - 45000000) * 0.05;
    else d = 14750000 + (gross - 100000000) * 0.02;
    return Math.min(d, 20000000);
  }
  function taxOf(base) {
    if (base <= 0) return 0;
    const b = TAX_BRACKETS.find((x) => base <= x.cap);
    return Math.max(0, base * b.rate - b.sub);
  }
  function laborTaxCredit(tax, gross) {
    const raw = tax <= 1300000 ? tax * 0.55 : 1300000 * 0.55 + (tax - 1300000) * 0.3;
    let cap;
    if (gross <= 33000000) cap = 740000;
    else if (gross <= 70000000) cap = 660000;
    else if (gross <= 120000000) cap = 500000;
    else cap = 200000;
    return Math.min(raw, cap);
  }
  function cardDeduction(gross, credit, debit, transit, children) {
    const threshold = gross * 0.25;
    const total = credit + debit + transit;
    if (total <= threshold) return { ded: 0, threshold, total, left: threshold - total };
    let remain = threshold;
    const cUse = Math.min(credit, remain); remain -= cUse;
    const dUse = Math.min(debit, remain); remain -= dUse;
    const tUse = Math.min(transit, remain); remain -= tUse;
    const cEx = credit - cUse, dEx = debit - dUse, tEx = transit - tUse;
    const raw = cEx * 0.15 + dEx * 0.30 + tEx * 0.40;
    const baseLimit = gross <= 70000000 ? 3000000 : 2500000;
    const perChild = gross <= 70000000 ? 500000 : 250000;
    const limit = baseLimit + Math.min(children, 2) * perChild;
    const extraLimit = gross <= 70000000 ? 3000000 : 2000000;
    const extraDed = tEx * 0.40;
    const extra = Math.min(Math.max(0, raw - limit), extraLimit, extraDed);
    return { ded: Math.min(raw, limit) + extra, threshold, total, left: 0, limit, raw };
  }
  function hometownCredit(x) {
    const a = Math.min(x, 100000);
    const b = Math.min(Math.max(x - 100000, 0), 100000) * 0.40;
    const c = Math.max(x - 200000, 0) * 0.15;
    return (a * 100 / 110) + b + c;
  }
  function childCredit(n) {
    if (n <= 0) return 0;
    if (n === 1) return 250000;
    if (n === 2) return 550000;
    return 550000 + (n - 2) * 400000;
  }

  function calcYearend(v) {
    const gross = v.gross;
    const labor = gross - laborDeduction(gross);
    const pensionIns = gross * 0.045;
    const health = gross * 0.03545;
    const ltc = health * 0.1295;
    const emp = gross * 0.009;
    const social = pensionIns + health + ltc + emp;
    const personal = (1 + v.dependents) * 1500000;
    const card = cardDeduction(gross, v.credit, v.debit, v.transit, v.children);
    const deduction = personal + social + card.ded;
    const base = Math.max(0, Math.floor((labor - deduction) / 1000) * 1000);
    const tax = taxOf(base);

    const cCredit = laborTaxCredit(tax, gross);
    const pensionRate = gross <= 55000000 ? 0.15 : 0.12;
    const pension = Math.min(v.pension, 9000000) * pensionRate;
    const rentBase = gross <= 80000000 ? Math.min(v.rent * 12, 10000000) : 0;
    const rent = rentBase * (gross <= 55000000 ? 0.17 : 0.15);
    const home = hometownCredit(v.hometown);
    const child = childCredit(v.children);

    const creditSum = cCredit + pension + rent + home + child;
    const decision = Math.max(0, tax - creditSum);

    // 공제를 하나도 챙기지 않았을 때(인적공제·사회보험만)
    const baseNo = Math.max(0, Math.floor((labor - (personal + social)) / 1000) * 1000);
    const taxNo = taxOf(baseNo);
    const decisionNo = Math.max(0, taxNo - laborTaxCredit(taxNo, gross));
    const saving = Math.max(0, decisionNo - decision);

    return {
      gross, labor, personal, social, card, deduction, base, tax,
      cCredit, pension, pensionRate, rent, rentBase, home, child, creditSum, decision,
      decisionNo, saving, savingWithLocal: saving * 1.1,
      effRate: gross > 0 ? decision / gross : 0
    };
  }

  function moneyField(label, id, ph, hint) {
    return '<div class="field"><label for="' + id + '">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '</label>' +
      '<div class="input-wrap"><input id="' + id + '" type="text" inputmode="numeric" autocomplete="off" placeholder="' + (ph ? '예: ' + ph : '예: 0') + '"><span class="input-unit">만원</span></div></div>';
  }

  function renderYearend(ctx) {
    const form = h(
      '<div class="calc-form">' +
        '<div class="field-row">' +
          moneyField('총급여 (연봉)', 'fy-gross', '5,500') +
          '<div class="field"><label for="fy-dep">부양가족 <span class="hint">본인 제외</span></label>' +
            '<select id="fy-dep"><option value="0">없음</option><option value="1">1명</option><option value="2">2명</option><option value="3">3명</option><option value="4">4명 이상</option></select></div>' +
        '</div>' +
        '<div class="field-row">' +
          moneyField('신용카드 사용액', 'fy-credit', '1,500', '연간') +
          moneyField('체크·현금영수증', 'fy-debit', '1,200', '연간') +
        '</div>' +
        '<div class="field-row">' +
          moneyField('대중교통·전통시장', 'fy-transit', '300', '연간') +
          '<div class="field"><label for="fy-child">자녀 수 <span class="hint">9세 이상</span></label>' +
            '<select id="fy-child"><option value="0">없음</option><option value="1">1명</option><option value="2">2명</option><option value="3">3명 이상</option></select></div>' +
        '</div>' +
        '<div class="field-row">' +
          moneyField('월세', 'fy-rent', '60', '월 · 무주택 세대주') +
          moneyField('연금저축·IRP', 'fy-pension', '300', '연 납입') +
        '</div>' +
        moneyField('고향사랑기부금', 'fy-home', '10', '연간') +
        '<div class="calc-actions"><button class="btn btn-gold" type="button" id="fy-go">바로 계산하기</button></div>' +
        '<p class="calc-foot">2026년 귀속(2027년 1~2월 정산) 기준 간이 추정입니다. 국민연금·건강보험료는 총급여 기준으로 추정하며, 부양가족·의료비·교육비·보험료·주택자금 등 다른 공제는 반영하지 않습니다. 월세 세액공제는 12월 31일 기준 무주택 세대의 세대주·총급여 8,000만원 이하인 경우에만 적용됩니다(세대주가 주택 관련 공제를 받지 않으면 세대원도 가능). 실제 환급액은 회사·소득·지출에 따라 달라집니다.</p>' +
      '</div>'
    );
    ctx.body.appendChild(form);

    const resultHost = h('<div id="fy-result"></div>');
    ctx.body.appendChild(resultHost);

    const ids = ['fy-gross', 'fy-credit', 'fy-debit', 'fy-transit', 'fy-rent', 'fy-pension', 'fy-home'];
    const getNum = (id) => {
      const el = document.getElementById(id);
      const raw = (el.value || '').replace(/[^\d]/g, '');
      return raw ? Number(raw) * 10000 : 0;
    };
    ids.forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => {
        const raw = el.value.replace(/[^\d]/g, '');
        el.value = raw ? Number(raw).toLocaleString('ko-KR') : '';
        debounceCalc();
      });
    });
    document.getElementById('fy-dep').addEventListener('change', debounceCalc);
    document.getElementById('fy-child').addEventListener('change', debounceCalc);
    document.getElementById('fy-go').addEventListener('click', function () {
      run();
      const grossEl = document.getElementById('fy-gross');
      if (!grossEl.value.trim()) {
        grossEl.focus();
        return;
      }
      // 결과는 입력 폼 아래(면책 문구 다음)에 그려집니다. 버튼을 누른 사람이 바로 보이도록 이동합니다.
      setTimeout(function () {
        resultHost.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    });

    let t = null;
    let sent = false;
    function debounceCalc() { clearTimeout(t); t = setTimeout(run, 220); }

    function run() {
      const gross = getNum('fy-gross');
      if (!gross) {
        // 빈 상태 안내는 한 번만, 같은 말로 보여 줍니다.
        resultHost.innerHTML = '<div class="calc-empty"><strong>총급여를 넣으면 바로 계산됩니다</strong>' +
          '<p>맨 위 ‘총급여’ 칸에 연봉을 만원 단위로 넣어 주세요. (예: 연봉 5,500만원 → 5,500)</p>' +
          '<button class="btn btn-ghost" type="button" id="fy-sample">예시 숫자로 채우기</button></div>';
        const sb = document.getElementById('fy-sample');
        if (sb) sb.addEventListener('click', function () {
          const demo = { 'fy-gross': '5,500', 'fy-credit': '1,500', 'fy-debit': '1,200', 'fy-transit': '300', 'fy-rent': '60', 'fy-pension': '300', 'fy-home': '10' };
          Object.keys(demo).forEach(function (k) { const el = document.getElementById(k); if (el) el.value = demo[k]; });
          const dep = document.getElementById('fy-dep'); if (dep) dep.value = '1';
          const ch = document.getElementById('fy-child'); if (ch) ch.value = '1';
          run();
        });
        return;
      }
      if (!sent && ctx.track) { sent = true; ctx.track('tool_calculate', { action: 'yearend' }); }
      const v = {
        gross,
        dependents: Number(document.getElementById('fy-dep').value),
        children: Number(document.getElementById('fy-child').value),
        credit: getNum('fy-credit'),
        debit: getNum('fy-debit'),
        transit: getNum('fy-transit'),
        rent: getNum('fy-rent'),
        pension: getNum('fy-pension'),
        hometown: getNum('fy-home')
      };
      const r = calcYearend(v);
      resultHost.innerHTML = yearendHTML(v, r);
    }
    run();
  }

  function yearendHTML(v, r) {
    const tips = [];
    const pensionLeft = Math.max(0, 9000000 - Math.min(v.pension, 9000000));
    if (pensionLeft > 0 && r.decision > 0) {
      tips.push('<div class="tip"><span class="tip-ico">💸</span><div><b>연금계좌 ' + manwon(pensionLeft / 10000) + ' 여유</b> — 채우면 최대 ' +
        won(pensionLeft * r.pensionRate * 1.1) + '을 더 돌려받을 수 있어요.</div></div>');
    }
    if (r.card.total < r.card.threshold) {
      tips.push('<div class="tip"><span class="tip-ico">💳</span><div><b>카드 25% 문턱까지 ' + manwon((r.card.threshold - r.card.total) / 10000) + '</b> — 문턱을 넘기 전까지는 공제가 0원입니다. 남은 12월 결제를 체크카드로 모아 보세요.</div></div>');
    } else if (r.card.raw > (r.card.limit || 0)) {
      tips.push('<div class="tip"><span class="tip-ico">💳</span><div><b>카드 공제 한도 소진</b> — 기본 한도 ' + manwon((r.card.limit || 0) / 10000) + '을 넘었어요. 추가 한도는 전통시장·대중교통(40%) 몫만 인정됩니다.</div></div>');
    }
    if (v.hometown < 100000) {
      const gain = hometownCredit(v.hometown + 100000) - hometownCredit(v.hometown);
      const addPhrase = v.hometown > 0
        ? '지금 ' + manwon((100000 - v.hometown) / 10000) + ' 더 넣으면'
        : '10만원을 넣으면';
      tips.push('<div class="tip"><span class="tip-ico">🎁</span><div><b>고향사랑 10만원 채우기</b> — ' + addPhrase + ' 세금 ' + won(gain * 1.1) + '이 줄고 답례품 3만원이 붙습니다. 30만원부터는 손해예요.</div></div>');
    }
    if (v.rent > 0 && r.rent > 0) {
      tips.push('<div class="tip"><span class="tip-ico">🏠</span><div><b>월세 공제는 무주택 세대주만</b> — 12월 31일 기준 무주택 세대의 세대주여야 하고(세대주가 주택 관련 공제를 받지 않으면 세대원도 가능), 총급여 8,000만원 이하·임대차계약서 주소와 전입신고 주소 일치가 필요합니다. 해당되지 않으면 위 월세 공제 ' + won(r.rent) + '을 빼고 보세요.</div></div>');
    }
    if (r.decision === 0) {
      tips.unshift('<div class="tip"><span class="tip-ico">⚠️</span><div><b>예상 결정세액이 0원</b> — 세액공제를 더 넣어도 돌려받을 세금이 늘지 않습니다. 연금·기부는 다른 이유가 있을 때만 넣으세요.</div></div>');
    }
    if (v.dependents > 0) {
      tips.push('<div class="tip"><span class="tip-ico">👪</span><div><b>부양가족 ' + v.dependents + '명 반영</b> — 실제로는 의료비·교육비·보험료 공제가 더 붙어 환급이 커지는 경우가 많습니다.</div></div>');
    }

    return '' +
      '<div class="calc-result">' +
        '<span class="r-label">이번 연말정산 예상 절세·환급액</span>' +
        '<span class="r-main">' + won(r.savingWithLocal) + '</span>' +
        '<span class="r-sub">공제를 하나도 챙기지 않았을 때보다 <b>지방소득세 포함</b> 이만큼 줄어듭니다. 예상 결정세액은 ' + won(r.decision) + '.</span>' +
        '<div class="r-chips"><span>실효세율 ' + (r.effRate * 100).toFixed(1) + '%</span><span>과세표준 ' + manwon(r.base / 10000) + '</span></div>' +
      '</div>' +
      '<div class="m-h" style="margin-top:4px">계산 내역</div>' +
      '<dl class="breakdown">' +
        '<div><dt>총급여</dt><dd>' + won(r.gross) + '</dd></div>' +
        '<div><dt>근로소득금액 (근로소득공제 차감)</dt><dd>' + won(r.labor) + '</dd></div>' +
        '<div><dt>인적공제 (본인+부양가족)</dt><dd>−' + won(r.personal) + '</dd></div>' +
        '<div><dt>국민연금·건강·고용보험 (추정)</dt><dd>−' + won(r.social) + '</dd></div>' +
        '<div><dt>신용카드 등 소득공제</dt><dd>−' + won(r.card.ded) + '</dd></div>' +
        '<div class="total"><dt>과세표준</dt><dd>' + won(r.base) + '</dd></div>' +
        '<div><dt>산출세액</dt><dd>' + won(r.tax) + '</dd></div>' +
        '<div><dt>근로소득세액공제</dt><dd>−' + won(r.cCredit) + '</dd></div>' +
        '<div><dt>연금계좌 세액공제 (' + (r.pensionRate * 100).toFixed(0) + '%)</dt><dd>−' + won(r.pension) + '</dd></div>' +
        '<div><dt>월세 세액공제 (무주택 세대주 전제)</dt><dd>−' + won(r.rent) + '</dd></div>' +
        '<div><dt>고향사랑기부 세액공제</dt><dd>−' + won(r.home) + '</dd></div>' +
        '<div><dt>자녀 세액공제</dt><dd>−' + won(r.child) + '</dd></div>' +
        '<div class="total"><dt>예상 결정세액</dt><dd>' + won(r.decision) + '</dd></div>' +
      '</dl>' +
      '<div class="m-h" style="margin-top:2px">더 챙길 수 있는 것</div>' +
      '<div class="tips">' + tips.join('') + '</div>' +
      '<button class="m-guide-cta" type="button" data-tool="checklist">숨은 돈 체크리스트로 10개 점검하기 →</button>' +
      '<button class="m-guide-cta" type="button" data-item="guide-hometown-donation-100k" style="background:#fdf4de;border-color:#eeda9f;color:#7a5a0c">고향사랑 10만원이 왜 가장 이득인지 보기 →</button>';
  }

  /* ========================= 3. 전기·난방비 계산기 ========================= */
  const ELE = {
    tiers: [200, 400],
    tiersSummer: [300, 450],
    rates: [120.0, 214.6, 307.3],
    base: [910, 1600, 7300],
    climate: 9.0,
    fuel: 5.0,
    vat: 0.10,
    fund: 0.027,
    super: 736.2
  };

  function eleBill(usage, season) {
    const bounds = season === 'summer' ? ELE.tiersSummer : ELE.tiers;
    const isSuper = (season === 'summer' || season === 'winter') && usage > 1000;
    let remain = Math.min(usage, 1000);
    let energy = 0;
    const parts = [];
    for (let i = 0; i < 3; i++) {
      const lo = i === 0 ? 0 : bounds[i - 1];
      const hi = i === 2 ? Infinity : bounds[i];
      const band = Math.min(remain, hi - lo);
      if (band > 0) {
        energy += band * ELE.rates[i];
        parts.push({ tier: i + 1, kwh: band, rate: ELE.rates[i], amount: band * ELE.rates[i] });
        remain -= band;
      }
      if (remain <= 0) break;
    }
    let superAmt = 0;
    if (isSuper) { superAmt = (usage - 1000) * ELE.super; energy += superAmt; }
    const tierIdx = usage <= bounds[0] ? 0 : usage <= bounds[1] ? 1 : 2;
    const baseFee = ELE.base[tierIdx];
    const climate = usage * ELE.climate;
    const fuel = usage * ELE.fuel;
    const energyTotal = Math.floor(baseFee + energy + climate + fuel);
    const vat = Math.round(energyTotal * ELE.vat);
    const fund = Math.floor(energyTotal * ELE.fund / 10) * 10;
    const total = Math.floor((energyTotal + vat + fund) / 10) * 10;
    return { usage, season, tierIdx, baseFee, parts, energy, superAmt, climate, fuel, energyTotal, vat, fund, total, isSuper };
  }

  function seasonNow() {
    const m = new Date().getMonth() + 1;
    if (m === 7 || m === 8) return 'summer';
    if (m === 12 || m === 1 || m === 2) return 'winter';
    return 'other';
  }

  function renderElectric(ctx) {
    const auto = seasonNow();
    const form = h(
      '<div class="calc-form">' +
        '<div class="field"><label for="fy-kwh">이번 달 전기 사용량 <span class="hint">고지서의 사용량</span></label>' +
          '<div class="input-wrap"><input id="fy-kwh" type="number" inputmode="numeric" min="0" max="3000" step="1" placeholder="예: 350"><span class="input-unit">kWh</span></div></div>' +
        '<div class="field"><label>계절 구간</label><div class="switch-row">' +
          '<label><input type="radio" name="fy-season" value="auto" checked><span>자동</span></label>' +
          '<label><input type="radio" name="fy-season" value="other"><span>기타(200·400)</span></label>' +
          '<label><input type="radio" name="fy-season" value="summer"><span>하계(300·450)</span></label>' +
        '</div></div>' +
        '<div class="field"><label for="fy-prev">지난달 사용량 <span class="hint">비교용, 선택</span></label>' +
          '<div class="input-wrap"><input id="fy-prev" type="number" inputmode="numeric" min="0" max="3000" step="1" placeholder="예: 320"><span class="input-unit">kWh</span></div></div>' +
        '<p class="calc-foot">한국전력 주택용 전력(저압) 요금표, 기후환경요금 9.0원/kWh, 2026년 4분기 연료비조정요금 +5.0원/kWh, 부가가치세 10%, 전력산업기반기금 2.7% 기준입니다. 복지·대가족 할인, TV수신료, 아파트 단일계약(고압)은 반영하지 않았습니다.</p>' +
      '</div>'
    );
    ctx.body.appendChild(form);
    const host = h('<div id="fy-ele-result"></div>');
    ctx.body.appendChild(host);

    const kwhEl = document.getElementById('fy-kwh');
    const prevEl = document.getElementById('fy-prev');
    let sent = false;
    function season() {
      const v = document.querySelector('input[name="fy-season"]:checked').value;
      return v === 'auto' ? (auto === 'summer' ? 'summer' : auto === 'winter' ? 'winter' : 'other') : v;
    }
    function run() {
      const usage = Math.max(0, Math.min(3000, Number(kwhEl.value) || 0));
      const prev = Number(prevEl.value) || 0;
      const s = season();
      if (!usage) {
        host.innerHTML = '<div class="calc-empty"><strong>이번 달 사용량을 넣으면 바로 계산됩니다</strong>' +
          '<p>고지서의 사용량(kWh)을 넣어 주세요. 예시로 먼저 보려면 아래 버튼을 누르면 됩니다.</p>' +
          '<button class="btn btn-ghost" type="button" id="fy-ele-sample">예시 350kWh로 보기</button></div>';
        const sb = document.getElementById('fy-ele-sample');
        if (sb) sb.addEventListener('click', function () { kwhEl.value = '350'; run(); });
        return;
      }
      if (!sent && ctx.track) { sent = true; ctx.track('tool_calculate', { action: 'electric' }); }
      const r = eleBill(usage, s);
      host.innerHTML = eleHTML(r, prev, s);
    }
    kwhEl.addEventListener('input', run);
    prevEl.addEventListener('input', run);
    Array.from(document.querySelectorAll('input[name="fy-season"]')).forEach((el) => el.addEventListener('change', run));
    run();
  }

  function eleHTML(r, prevUsage, season) {
    const bounds = season === 'summer' ? ELE.tiersSummer : ELE.tiers;
    const tierNames = ['1단계', '2단계', '3단계'];
    const totalKwh = Math.max(1, r.usage);
    const bar = '<div class="tier-bar" aria-hidden="true">' +
      r.parts.map((p) => '<i style="width:' + (p.kwh / totalKwh * 100).toFixed(2) + '%;background:' +
        (['#8fd0a8', '#f2c14e', '#e8897c'][p.tier - 1]) + '"></i>').join('') + '</div>';

    let nextTip = '';
    if (r.usage <= bounds[0]) {
      const gap = bounds[0] - r.usage;
      nextTip = '<div class="tip"><span class="tip-ico">📉</span><div><b>' + tierNames[1] + '까지 ' + gap + 'kWh 남았어요.</b> 지금은 1kWh당 약 ' +
        Math.round((ELE.rates[0] + ELE.climate + ELE.fuel) * 1.137) + '원. 1kWh를 줄이면 그만큼 아낍니다.</div></div>';
      if (gap <= 20) {
        nextTip += '<div class="tip"><span class="tip-ico">⚠️</span><div><b>' + (bounds[0] + 1) + 'kWh를 넘으면 기본요금이 910원→1,600원</b>으로 바뀝니다. 남은 며칠은 대기전력을 꺼 두세요.</div></div>';
      }
    } else if (r.usage <= bounds[1]) {
      const gap = bounds[1] - r.usage;
      nextTip = '<div class="tip"><span class="tip-ico">📉</span><div><b>' + tierNames[2] + '까지 ' + gap + 'kWh.</b> 지금은 1kWh당 약 ' +
        Math.round((ELE.rates[1] + ELE.climate + ELE.fuel) * 1.137) + '원.</div></div>';
      if (gap <= 30) {
        nextTip += '<div class="tip"><span class="tip-ico">⚠️</span><div><b>' + (bounds[1] + 1) + 'kWh를 넘으면 기본요금이 1,600원→7,300원</b>으로 바뀝니다. 1kWh 때문에 약 6,780원이 더 붙어요. 이번 달은 ' + bounds[1] + 'kWh에서 멈추는 게 이득입니다.</div></div>';
      }
    } else {
      nextTip = '<div class="tip"><span class="tip-ico">🔥</span><div><b>이미 ' + tierNames[2] + '입니다.</b> 1kWh당 약 ' +
        Math.round((ELE.rates[2] + ELE.climate + ELE.fuel) * 1.137) + '원이라, 지금 10kWh를 줄이면 약 ' + won(10 * (ELE.rates[2] + ELE.climate + ELE.fuel) * 1.137) + '이 아껴져요.</div></div>';
      if (r.usage <= bounds[1] + 20) {
        nextTip += '<div class="tip"><span class="tip-ico">⚠️</span><div><b>' + bounds[1] + 'kWh로 1kWh만 줄여도 기본요금이 7,300원→1,600원</b>으로 바뀌어 약 6,780원이 줄어요. 이번 달은 ' + bounds[1] + 'kWh 아래로 내리는 게 가장 큰 절약입니다.</div></div>';
      }
    }
    if (r.isSuper) {
      nextTip += '<div class="tip"><span class="tip-ico">🚨</span><div><b>1,000kWh 초과분은 736.2원/kWh</b> — 이번 달 초과분 ' + Math.round(r.usage - 1000) + 'kWh에 약 ' + won(r.superAmt) + '이 붙었습니다.</div></div>';
    }

    let compare = '';
    if (prevUsage > 0) {
      const diff = r.usage - prevUsage;
      const prevBill = eleBill(prevUsage, season).total;
      const money = r.total - prevBill;
      compare = '<div class="tip"><span class="tip-ico">' + (money >= 0 ? '↗' : '↘') + '</span><div><b>지난달 대비 ' + (money >= 0 ? '+' : '−') + won(Math.abs(money)) +
        '</b> — 사용량 ' + (diff >= 0 ? '+' : '−') + Math.abs(diff) + 'kWh (' + prevUsage + ' → ' + r.usage + 'kWh), 지난달 예상 ' + won(prevBill) + '</div></div>';
    }

    return '' +
      '<div class="calc-result">' +
        '<span class="r-label">이번 달 예상 전기요금 (주택용 저압)</span>' +
        '<span class="r-main">' + won(r.total) + '</span>' +
        '<span class="r-sub">' + tierNames[r.tierIdx] + ' · 기본요금 ' + won(r.baseFee) + ' 포함 · 부가세·기금 포함 금액</span>' +
        '<div class="r-chips"><span>사용량 ' + r.usage + 'kWh</span><span>' + (r.isSuper ? '슈퍼유저 구간 포함' : '슈퍼유저 아님') + '</span></div>' +
      '</div>' +
      '<div class="m-h" style="margin-top:4px">구간별 사용</div>' +
      bar +
      '<div class="tier-legend">' +
        '<span><i style="background:#8fd0a8"></i>1단계 ' + (r.parts[0] ? r.parts[0].kwh : 0) + 'kWh</span>' +
        '<span><i style="background:#f2c14e"></i>2단계 ' + (r.parts[1] ? r.parts[1].kwh : 0) + 'kWh</span>' +
        '<span><i style="background:#e8897c"></i>3단계 ' + (r.parts[2] ? r.parts[2].kwh : 0) + 'kWh</span>' +
      '</div>' +
      '<dl class="breakdown">' +
        '<div><dt>기본요금</dt><dd>' + won(r.baseFee) + '</dd></div>' +
        '<div><dt>전력량요금 (구간 합산)</dt><dd>' + won(r.energy) + '</dd></div>' +
        '<div><dt>기후환경요금 (9.0원/kWh)</dt><dd>' + won(r.climate) + '</dd></div>' +
        '<div><dt>연료비조정요금 (+5.0원/kWh)</dt><dd>' + won(r.fuel) + '</dd></div>' +
        '<div class="total"><dt>전기요금계</dt><dd>' + won(r.energyTotal) + '</dd></div>' +
        '<div><dt>부가가치세 10%</dt><dd>+' + won(r.vat) + '</dd></div>' +
        '<div><dt>전력산업기반기금 2.7%</dt><dd>+' + won(r.fund) + '</dd></div>' +
        '<div class="total"><dt>청구 예상액</dt><dd>' + won(r.total) + '</dd></div>' +
      '</dl>' +
      '<div class="tips">' + nextTip + compare +
        '<div class="tip"><span class="tip-ico">🧥</span><div><b>난방비 팁</b> — 실내 1℃ 낮추면 난방 에너지가 약 7% 줄고, 보일러는 껐다 켜기보다 외출 모드로 유지하는 편이 유리합니다. 창문 문풍지·뽁뽁이는 가장 싼 단열재예요.</div></div>' +
      '</div>' +
      '<button class="m-guide-cta" type="button" data-item="guide-winter-electricity-heating">전기요금 구조와 절약 7가지 읽기 →</button>';
  }

  /* ======================= 4. 숨은 돈 체크리스트 ======================= */
  const CHECK = [
    {
      id: 'hometax', title: '홈택스 연말정산 미리보기 확인',
      desc: '올해 카드 사용액과 예상 세액을 먼저 봅니다. 12-18까지 운영.',
      amount: '환급액 확인', link: 'https://www.hometax.go.kr'
    },
    {
      id: 'pension', title: '연금저축·IRP 900만원 한도 채우기',
      desc: '12-31까지 넣은 금액만 인정. 총급여 5,500만 이하 16.5%(지방세 포함).',
      amount: '최대 148만 5,000원', tool: 'yearend'
    },
    {
      id: 'gohyang', title: '고향사랑기부 10만원',
      desc: '10만원까지 100% 공제 + 답례품 3만원. 12-31 밤 11:30 결제 마감.',
      amount: '+3만원', link: 'https://www.ilovegohyang.go.kr'
    },
    {
      id: 'rent', title: '월세 세액공제 — 주소 두 개 맞추기',
      desc: '임대차계약서 주소와 전입신고 주소가 같아야 합니다. 총급여 8천만 이하.',
      amount: '최대 170만원', link: 'https://www.gov.kr'
    },
    {
      id: 'housing', title: '주택청약저축 300만원 납입',
      desc: '무주택 세대주, 연 300만원의 40% 소득공제(최대 120만원).',
      amount: '최대 120만원'
    },
    {
      id: 'nhis', title: '건강보험 본인부담상한액 환급금',
      desc: '병원비를 많이 낸 해에는 초과분을 돌려받을 수 있습니다.',
      amount: '초과분 전액', link: 'https://www.nhis.or.kr'
    },
    {
      id: 'insurance', title: '숨은 보험금 찾기',
      desc: '만기·사고 보험금을 청구하지 않아 잠든 돈을 조회합니다.',
      amount: '건당 수십만원', link: 'https://cont.insure.or.kr'
    },
    {
      id: 'finance', title: '숨은 금융자산(휴면예금) 조회',
      desc: '잊고 있던 예금·펀드 잔액을 한 번에 확인합니다.',
      amount: '잔액 전액', link: 'https://www.fine.fss.or.kr'
    },
    {
      id: 'cardpoint', title: '카드 포인트 현금화',
      desc: '여러 카드의 포인트를 한 번에 계좌로 받을 수 있습니다.',
      amount: '보유 포인트', link: 'https://www.cardpoint.or.kr'
    },
    {
      id: 'telecom', title: '통신비 미환급금·소액결제 확인',
      desc: '해지한 회선의 잔액, 모르는 소액결제가 있는지 확인합니다.',
      amount: '잔액·오결제', link: ''
    }
  ];

  function checkKey() { return 'fy_check_' + new Date().getFullYear(); }

  function renderChecklist(ctx) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(checkKey()) || '{}') || {}; } catch (_) { saved = {}; }

    const wrap = h('<div class="calc-form"></div>');
    const prog = h(
      '<div class="check-progress">' +
        '<div class="cp-top"><span>오늘 챙긴 항목</span><em><span id="fy-cp-n">0</span> / ' + CHECK.length + '</em></div>' +
        '<div class="cp-bar"><i id="fy-cp-bar"></i></div>' +
      '</div>'
    );
    wrap.appendChild(prog);

    const list = h('<div class="check-list"></div>');
    CHECK.forEach((c) => {
      const item = document.createElement('label');
      item.className = 'check-item';
      item.innerHTML =
        '<input type="checkbox" data-check="' + c.id + '"' + (saved[c.id] ? ' checked' : '') + '>' +
        '<span class="ci-text"><strong>' + c.title + ' <span style="color:#8a6410;font-size:10.5px">' + c.amount + '</span></strong>' +
        '<p>' + c.desc + '</p>' +
        (c.link ? '<a href="' + c.link + '" target="_blank" rel="noopener">바로가기 ↗</a>' : '') + '</span>';
      list.appendChild(item);
    });
    wrap.appendChild(list);

    const summary = h('<div class="check-summary" id="fy-check-summary"></div>');
    wrap.appendChild(summary);
    wrap.appendChild(h('<button class="m-guide-cta" type="button" data-tool="subs">안 쓰는 구독, 1년에 얼마 새는지 계산하기 →</button>'));
    wrap.appendChild(h('<button class="m-guide-cta" type="button" data-hub-jump="hiddenMoney">공식 조회 사이트 5곳 모아 보기 →</button>'));
    wrap.appendChild(h('<p class="calc-foot">진행률은 이 기기에만 저장됩니다. 체크한 항목은 다음에 열어도 유지됩니다.</p>'));

    ctx.body.appendChild(wrap);

    function update() {
      const boxes = Array.from(wrap.querySelectorAll('[data-check]'));
      const done = boxes.filter((b) => b.checked).length;
      const state = {};
      boxes.forEach((b) => { state[b.dataset.check] = b.checked; });
      try { localStorage.setItem(checkKey(), JSON.stringify(state)); } catch (_) {}
      document.getElementById('fy-cp-n').textContent = done;
      document.getElementById('fy-cp-bar').style.width = (done / CHECK.length * 100) + '%';
      const left = CHECK.filter((c) => !state[c.id]);
      summary.innerHTML = done === CHECK.length
        ? '<strong>10개 전부 확인했어요 🎉</strong><p>12월 31일 전에 결제가 필요한 항목(연금저축·고향사랑)만 마지막에 한 번 더 확인하세요.</p>'
        : '<strong>아직 ' + left.length + '개 남았어요</strong><p>바로 할 수 있는 것부터: ' +
          left.slice(0, 3).map((c) => c.title).join(' · ') + '</p>';
    }
    wrap.addEventListener('change', function () {
      if (ctx.track && !update.sent) { update.sent = true; ctx.track('tool_calculate', { action: 'checklist' }); }
      update();
    });
    update();
  }

  /* ====================== 5. 정기결제 연간 누적 계산기 ====================== */
  const SUBS_PRESETS = [
    { id: 'subs-ott', name: 'OTT (넷플릭스·티빙·웨이브)', sample: 17000 },
    { id: 'subs-music', name: '음악 (멜론·스포티파이)', sample: 10900 },
    { id: 'subs-member', name: '멤버십 (쿠팡 와우·네이버플러스)', sample: 7890 },
    { id: 'subs-cloud', name: '클라우드 (iCloud·구글 원)', sample: 3300 },
    { id: 'subs-app', name: '앱 구독 (유튜브 프리미엄 등)', sample: 14900 }
  ];
  const SUBS_KEY = 'fy_subs_v1';
  const SUBS_MAX = 8;
  const COFFEE = 4500;

  function subsLoad() {
    try {
      const v = JSON.parse(localStorage.getItem(SUBS_KEY) || '{}');
      return (v && typeof v === 'object') ? v : {};
    } catch (_) { return {}; }
  }
  function subsSave(rows) {
    try {
      const out = {};
      rows.forEach((r) => {
        if (r.custom && !r.name && !r.amount) return;
        out[r.id] = { name: r.name, amount: r.amount, unused: !!r.unused, custom: !!r.custom };
      });
      localStorage.setItem(SUBS_KEY, JSON.stringify(out));
    } catch (_) {}
  }
  function subAmt(n) { return Math.round(n).toLocaleString('ko-KR'); }

  function renderSubs(ctx) {
    const saved = subsLoad();
    const rows = SUBS_PRESETS.map((p) => {
      const s = saved[p.id] || {};
      return { id: p.id, name: p.name, sample: p.sample, amount: Math.max(0, Number(s.amount) || 0), unused: !!s.unused, custom: false };
    });
    Object.keys(saved).forEach((k) => {
      const s = saved[k];
      if (s && s.custom && rows.length < SUBS_MAX) {
        rows.push({ id: k, name: String(s.name || ''), sample: 0, amount: Math.max(0, Number(s.amount) || 0), unused: !!s.unused, custom: true });
      }
    });
    let seq = 0;
    let sent = false;

    ctx.body.appendChild(h(
      '<p class="tarot-intro subs-intro">매달 자동결제되는 구독을 한 줄에 하나씩 적고, 지난 한 달 동안 <b>한 번도 안 쓴 것</b>에 ‘안 씀’을 체크하세요. 월 합계·1년 누적·해지하면 남는 돈이 바로 나옵니다.</p>'
    ));

    const list = h('<div class="sub-list" role="group" aria-label="정기결제 목록"></div>');
    ctx.body.appendChild(list);

    const actions = h(
      '<div class="calc-actions sub-actions">' +
        '<button class="btn btn-ghost" type="button" id="fy-sub-add">＋ 구독 추가</button>' +
        '<button class="btn btn-gold" type="button" id="fy-sub-sample">예시 금액 채우기</button>' +
      '</div>'
    );
    ctx.body.appendChild(actions);
    const host = h('<div id="fy-sub-result"></div>');
    ctx.body.appendChild(host);
    ctx.body.appendChild(h('<p class="calc-foot">카드·휴대폰 명세서의 실제 결제액(부가세 포함)을 넣으면 가장 정확합니다. 입력값과 체크는 이 기기에만 저장되고, 다음에 열면 그대로 남아 있습니다.</p>'));

    const addBtn = actions.querySelector('#fy-sub-add');
    const sampleBtn = actions.querySelector('#fy-sub-sample');

    function rowEl(r) {
      const row = document.createElement('div');
      row.className = 'sub-row' + (r.custom ? ' is-custom' : '');
      row.dataset.row = r.id;
      row.innerHTML =
        '<div class="sub-info">' +
          (r.custom
            ? '<input class="sub-name-input" type="text" maxlength="24" autocomplete="off" placeholder="구독 이름 (예: 웹툰)" aria-label="구독 이름">'
            : '<strong class="sub-name">' + r.name + '</strong><span class="sub-sample">예: ' + subAmt(r.sample) + '원</span>') +
        '</div>' +
        '<div class="input-wrap sub-amount"><input type="text" inputmode="numeric" autocomplete="off" placeholder="예: ' + (r.custom ? '9,900' : subAmt(r.sample)) + '" aria-label="월 구독료"><span class="input-unit">원</span></div>' +
        '<label class="sub-off"><input type="checkbox"' + (r.unused ? ' checked' : '') + '><span>안 씀</span></label>' +
        (r.custom ? '<button class="sub-del" type="button" aria-label="이 줄 삭제">✕</button>' : '');

      const amountEl = row.querySelector('.sub-amount input');
      if (r.amount) amountEl.value = subAmt(r.amount);
      amountEl.addEventListener('input', () => {
        const digits = amountEl.value.replace(/[^\d]/g, '').slice(0, 9);
        r.amount = digits ? Number(digits) : 0;
        amountEl.value = digits ? subAmt(r.amount) : '';
        update();
      });
      const offEl = row.querySelector('.sub-off input');
      offEl.addEventListener('change', () => { r.unused = offEl.checked; update(); });

      if (r.custom) {
        const nameEl = row.querySelector('.sub-name-input');
        nameEl.value = r.name;
        nameEl.addEventListener('input', () => { r.name = nameEl.value.slice(0, 24); update(); });
        row.querySelector('.sub-del').addEventListener('click', () => {
          const i = rows.indexOf(r);
          if (i >= 0) rows.splice(i, 1);
          row.remove();
          update();
        });
      }
      return row;
    }

    function renderRows() {
      clear(list);
      rows.forEach((r) => list.appendChild(rowEl(r)));
    }

    function compute() {
      const filled = rows.filter((r) => r.amount > 0);
      const monthly = filled.reduce((s, r) => s + r.amount, 0);
      const unusedRows = filled.filter((r) => r.unused);
      const unusedMonthly = unusedRows.reduce((s, r) => s + r.amount, 0);
      const biggest = unusedRows.slice().sort((a, b) => b.amount - a.amount)[0] || null;
      return {
        count: filled.length, monthly, year: monthly * 12,
        unusedRows, unusedMonthly, leakYear: unusedMonthly * 12, biggest
      };
    }

    function subsHTML(c) {
      if (!c.count) {
        return '<div class="calc-empty">' +
          '<strong>아직 구독료를 넣지 않았어요.</strong>' +
          '<p>한 줄만 적어도 1년 누적액이 나옵니다. ‘예시 금액 채우기’를 누르면 5개 구독 기준으로 바로 볼 수 있어요.</p>' +
        '</div>';
      }
      const leak = c.leakYear;
      const hasLeak = leak > 0;
      const headLabel = hasLeak ? '안 쓰는 구독을 오늘 해지하면 1년에 남는 돈' : '1년 구독료 합계';
      const headMain = won(hasLeak ? leak : c.year);
      const headSub = hasLeak
        ? '안 쓰는 구독 ' + c.unusedRows.length + '개에 매달 ' + won(c.unusedMonthly) + '이 자동결제로 빠지고 있습니다. 그대로 두면 3년에 ' + won(leak * 3) + '입니다.'
        : '안 쓰는 구독에 ‘안 씀’을 체크하면 그만큼이 새는 돈으로 바뀝니다. 지난 한 달 동안 한 번도 안 연 구독이 있나요?';

      const usedMonthly = c.monthly - c.unusedMonthly;
      const barW = (n) => (c.monthly > 0 ? (n / c.monthly * 100).toFixed(2) : 0);
      const bar =
        '<div class="tier-bar" aria-hidden="true">' +
          '<i style="width:' + barW(usedMonthly) + '%;background:#8fd0a8"></i>' +
          '<i style="width:' + barW(c.unusedMonthly) + '%;background:#e8897c"></i>' +
        '</div>' +
        '<div class="tier-legend">' +
          '<span><i style="background:#8fd0a8"></i>쓰는 구독 ' + won(usedMonthly) + '</span>' +
          '<span><i style="background:#e8897c"></i>안 쓰는 구독 ' + won(c.unusedMonthly) + '</span>' +
        '</div>';

      const tips = [];
      if (c.biggest) {
        tips.push('<div class="tip"><span class="tip-ico">🚰</span><div><b>가장 큰 누수는 『' + (c.biggest.name || '이름 없는 구독') + '』 월 ' + won(c.biggest.amount) + '</b> — 1년 ' + won(c.biggest.amount * 12) + ', 3년 ' + won(c.biggest.amount * 36) + '입니다. 하나만 정리해도 바로 체감됩니다.</div></div>');
        tips.push('<div class="tip"><span class="tip-ico">☕</span><div><b>1년 누수액은 커피 ' + Math.max(1, Math.round(leak / COFFEE)) + '잔 값</b>입니다(' + won(COFFEE) + ' 기준). 안 쓰는 구독을 그대로 두는 게 가장 비싼 소비예요.</div></div>');
      } else {
        tips.push('<div class="tip"><span class="tip-ico">🔎</span><div><b>아직 ‘안 씀’에 체크한 구독이 없습니다.</b> 지난 한 달 결제 내역과 앱 목록을 보며 ‘열지도 않은 것’부터 체크해 보세요.</div></div>');
      }
      tips.push('<div class="tip"><span class="tip-ico">📱</span><div><b>등록된 구독은 휴대폰에서 한 번에 보입니다.</b> 안드로이드는 Play 스토어 → 프로필 → 결제 및 정기 결제, 아이폰은 설정 → Apple 계정 → 구독에서 확인하세요. 여기 안 뜨는 건 카드로 직접 결제되는 구독이라 명세서를 같이 봐야 합니다.</div></div>');
      tips.push('<div class="tip"><span class="tip-ico">⏳</span><div><b>무료 체험은 끝나는 날 자동으로 유료 전환됩니다.</b> 체험을 시작한 날 캘린더에 ‘해지 예정일’을 넣어 두면 새는 돈을 미리 막을 수 있어요. 연간 결제 상품이 있는 서비스는 월 결제와 총액을 한 번 비교해 보세요.</div></div>');

      return '' +
        '<div class="calc-result">' +
          '<span class="r-label">' + headLabel + '</span>' +
          '<span class="r-main">' + headMain + '</span>' +
          '<span class="r-sub">' + headSub + '</span>' +
          '<div class="r-chips"><span>월 합계 ' + won(c.monthly) + '</span><span>구독 ' + c.count + '개</span><span>안 쓰는 ' + c.unusedRows.length + '개</span></div>' +
        '</div>' +
        '<div class="sub-stats">' +
          '<div class="sub-stat"><span>월 합계</span><strong>' + won(c.monthly) + '</strong></div>' +
          '<div class="sub-stat"><span>1년 누적</span><strong>' + won(c.year) + '</strong></div>' +
          '<div class="sub-stat leak"><span>1년 누수</span><strong>' + won(leak) + '</strong></div>' +
        '</div>' +
        '<div class="m-h" style="margin-top:4px">매달 나가는 돈 구성</div>' +
        bar +
        '<dl class="breakdown">' +
          '<div><dt>월 구독료 합계 (' + c.count + '개)</dt><dd>' + won(c.monthly) + '</dd></div>' +
          '<div><dt>1년 누적 (×12)</dt><dd>' + won(c.year) + '</dd></div>' +
          '<div><dt>안 쓰는 구독 월액 (' + c.unusedRows.length + '개)</dt><dd>' + won(c.unusedMonthly) + '</dd></div>' +
          '<div class="total"><dt>1년 누적 누수액</dt><dd>' + won(leak) + '</dd></div>' +
          '<div><dt>5년 그대로 두면</dt><dd>' + won(leak * 5) + '</dd></div>' +
        '</dl>' +
        '<div class="m-h" style="margin-top:2px">새는 돈 줄이는 순서</div>' +
        '<div class="tips">' + tips.join('') + '</div>' +
        '<button class="m-guide-cta" type="button" data-tool="checklist">숨은 돈·환급 10개도 함께 점검하기 →</button>';
    }

    function update() {
      subsSave(rows);
      host.innerHTML = subsHTML(compute());
      addBtn.disabled = rows.length >= SUBS_MAX;
      addBtn.textContent = rows.length >= SUBS_MAX ? '구독 8개까지 넣을 수 있어요' : '＋ 구독 추가';
      if (!sent && ctx.track && rows.some((r) => r.amount > 0)) {
        sent = true;
        ctx.track('tool_calculate', { action: 'subs' });
      }
    }

    addBtn.addEventListener('click', () => {
      if (rows.length >= SUBS_MAX) return;
      seq += 1;
      const r = { id: 'subs-custom-' + Date.now() + '-' + seq, name: '', sample: 0, amount: 0, unused: false, custom: true };
      rows.push(r);
      const el = rowEl(r);
      list.appendChild(el);
      const nm = el.querySelector('.sub-name-input');
      if (nm) nm.focus();
      update();
    });

    sampleBtn.addEventListener('click', () => {
      SUBS_PRESETS.forEach((p) => {
        const r = rows.find((x) => x.id === p.id);
        if (r && !r.amount) r.amount = p.sample;
      });
      renderRows();
      update();
    });

    renderRows();
    update();
  }

  /* ======================= 6. 자유의 개월 수 계산기 ======================= */
  // ‘내가 당장 회사에 아니요라고 말할 수 있는 시간’ = 쓸 수 있는 돈 ÷ 월 지출
  const FREEDOM_STAGES = [
    { max: 3, key: 'danger', label: '위험 구간', color: '#e8897c', name: '3개월 미만 · 비상금부터' },
    { max: 6, key: 'base', label: '기본 안전망 구간', color: '#f2c14e', name: '3~6개월 · 기본 안전망' },
    { max: 12, key: 'leave', label: '이직·휴식 여유 구간', color: '#8fd0a8', name: '6~12개월 · 이직·휴식 여유' },
    { max: Infinity, key: 'free', label: '선택의 자유 구간', color: '#6fb2f2', name: '12개월 이상 · 선택의 자유' }
  ];

  function freedomStage(months) {
    for (let i = 0; i < FREEDOM_STAGES.length; i++) {
      if (months < FREEDOM_STAGES[i].max) return FREEDOM_STAGES[i];
    }
    return FREEDOM_STAGES[FREEDOM_STAGES.length - 1];
  }

  function freedomYearsText(months) {
    if (!(months > 0)) return '0개월';
    if (months < 1) return '1개월 미만';
    const t = Math.floor(months);
    const y = Math.floor(t / 12);
    const m = t % 12;
    return y > 0 ? y + '년 ' + m + '개월' : t + '개월';
  }

  function calcFreedom(v) {
    const usable = Math.max(0, v.assets - v.buffer);
    const monthly = v.monthly;
    const months = monthly > 0 ? usable / monthly : 0;
    // 화면에 보이는 소수 첫째 자리 기준으로 구간을 나눠, ｢6.0개월｣이 기본 안전망으로 보이는 엇갈림을 막습니다.
    const shown = Math.round(months * 10) / 10;
    const stage = freedomStage(shown);
    const goalOf = (n) => monthly * n;
    const nextGoal = shown < 3 ? 3 : shown < 6 ? 6 : shown < 12 ? 12 : null;
    const nextNeed = nextGoal ? Math.max(0, goalOf(nextGoal) - usable) : 0;
    // 월 지출을 10만원 줄였을 때 늘어나는 개월 수
    const less = monthly > 100000 ? usable / (monthly - 100000) - months : 0;
    return { assets: v.assets, buffer: v.buffer, usable, monthly, months, stage, goalOf, nextGoal, nextNeed, less };
  }

  function renderFreedom(ctx) {
    const form = h(
      '<div class="calc-form">' +
      '<p class="tarot-intro">지금 가진 돈으로 회사 없이 몇 달을 버틸 수 있는지 봅니다. 아래 세 칸에 내 숫자를 넣으면 바로 바뀝니다.</p>' +
        '<div class="field-row">' +
          moneyField('바로 쓸 수 있는 돈', 'fy-free-assets', '3,000', '현금·예금') +
          moneyField('월 고정·생활 지출', 'fy-free-monthly', '250', '집세·카드·보험') +
        '</div>' +
        moneyField('비상금으로 남겨둘 돈', 'fy-free-buffer', '0', '선택 · 빼고 계산') +
        '<div class="calc-actions"><button class="btn btn-gold" type="button" id="fy-free-go">바로 계산하기</button>' +
          '<button class="btn btn-ghost" type="button" id="fy-free-sample">예시 숫자로 채우기</button></div>' +
        '<p class="calc-foot">월 지출에는 집세·관리비·카드값·보험료·통신비·식비처럼 매달 반복되는 돈을 넣으세요. 비상금 칸에는 병원비·수리비처럼 갑자기 나갈 돈으로 남겨둘 금액을 넣으면 그만큼을 빼고 계산합니다. 입력값은 저장하지 않습니다.</p>' +
      '</div>'
    );
    ctx.body.appendChild(form);

    const resultHost = h('<div id="fy-free-result"></div>');
    ctx.body.appendChild(resultHost);

    const assetsEl = document.getElementById('fy-free-assets');
    const monthlyEl = document.getElementById('fy-free-monthly');
    const bufferEl = document.getElementById('fy-free-buffer');

    const fields = [assetsEl, monthlyEl, bufferEl];
    const getNum = (el) => {
      const raw = (el.value || '').replace(/[^\d]/g, '');
      return raw ? Number(raw) * 10000 : 0;
    };

    let t = null;
    let sent = false;
    function debounceCalc() { clearTimeout(t); t = setTimeout(run, 220); }

    fields.forEach((el) => {
      el.addEventListener('input', () => {
        const raw = el.value.replace(/[^\d]/g, '');
        el.value = raw ? Number(raw).toLocaleString('ko-KR') : '';
        debounceCalc();
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); run(); scrollToResult(); }
      });
    });

    function scrollToResult() {
      setTimeout(function () {
        resultHost.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }

    document.getElementById('fy-free-go').addEventListener('click', function () {
      run();
      if (!monthlyEl.value.trim()) {
        monthlyEl.focus();
        return;
      }
      scrollToResult();
    });

    document.getElementById('fy-free-sample').addEventListener('click', function () {
      assetsEl.value = '3,000';
      monthlyEl.value = '250';
      bufferEl.value = '0';
      run();
      scrollToResult();
    });

    function run() {
      const v = { assets: getNum(assetsEl), monthly: getNum(monthlyEl), buffer: getNum(bufferEl) };
      const r = calcFreedom(v);
      if (!sent && v.monthly > 0 && ctx.track) { sent = true; ctx.track('tool_calculate', { action: 'freedom' }); }
      resultHost.innerHTML = freedomHTML(v, r);
    }
    run();
  }

  function freedomHTML(v, r) {
    if (!(r.monthly > 0)) {
      return '<div class="calc-empty"><strong>월 지출을 넣어 주세요.</strong>' +
        '<p>한 달에 나가는 돈(집세·카드·보험·식비)을 넣으면 몇 달 버틸 수 있는지 바로 나옵니다.</p></div>';
    }

    const s = r.stage;
    const pct = Math.min(100, (r.months / 12) * 100);
    const stageLine = {
      danger: '3개월이 안 됩니다. 예상 밖 지출 한 번(병원비·수리비)에 바로 무너지는 구간이에요. 지출을 줄이는 것보다 손대지 않는 통장을 먼저 만드는 게 급합니다.',
      base: '3개월은 넘겼습니다. 갑작스러운 지출은 버티지만, 회사 밖으로 나가면 두세 달 만에 바닥이 보입니다. 다음 목표는 6개월입니다.',
      leave: '6개월을 넘겼습니다. 이직 준비나 한두 달 휴식을 결정해도 생활이 무너지지 않는 구간이에요. 회사에 ‘아니요’라고 말할 수 있는 시간이 여기서 생깁니다.',
      free: '12개월을 넘겼습니다. 다음 선택을 급하게 하지 않아도 되는 구간입니다. 다만 전부 현금으로 두면 물가에 조금씩 깎이니, 12개월치 정도는 예금·MMF처럼 꺼내기 쉬운 곳에 나눠 두세요.'
    }[s.key];

    const tips = [];
    if (r.nextGoal) {
      tips.push('<div class="tip"><span class="tip-ico">🎯</span><div><b>' + r.nextGoal + '개월 목표 ' + manwon(r.goalOf(r.nextGoal) / 10000) + '</b> — 지금 쓸 수 있는 돈 ' + manwon(r.usable / 10000) + '에서 ' + manwon(r.nextNeed / 10000) + '이 더 필요합니다. 목표를 숫자로 정해 두면 매달 얼마를 떼야 하는지가 바로 보입니다.</div></div>');
    } else {
      const spare = r.usable - r.goalOf(12);
      tips.push('<div class="tip"><span class="tip-ico">🕊️</span><div><b>' + (spare > 0
        ? '12개월을 넘긴 ' + manwon(spare / 10000)
        : '12개월을 막 넘겼습니다') + '</b> — 당장 쓰지 않아도 되는 돈이에요. 12개월치만 남기고 나머지는 용도를 이름 붙여 따로 두면 지출 결정이 훨씬 쉬워집니다.</div></div>');
    }
    if (r.less > 0) {
      tips.push('<div class="tip"><span class="tip-ico">✂️</span><div><b>월 지출을 10만원만 줄여도 ' + r.less.toFixed(1) + '개월이 더 늘어납니다</b> — 같은 돈으로 버티는 시간이 길어지는 쪽이, 돈을 더 버는 것보다 빠를 때가 많습니다. 구독·통신·보험처럼 고정비에서 먼저 빼 보세요.</div></div>');
    }
    if (r.buffer > 0) {
      tips.push('<div class="tip"><span class="tip-ico">🛟</span><div><b>비상금 ' + manwon(r.buffer / 10000) + '은 빼고 계산했습니다</b> — 병원비·수리비 같은 돌발 지출은 이 통장에서만 꺼내세요. 비상금을 개월 수에 넣으면 실제보다 길게 보입니다.</div></div>');
    } else {
      tips.push('<div class="tip"><span class="tip-ico">🛟</span><div><b>비상금은 금액보다 ‘손대지 않는 통장’이 핵심</b> — 월 지출 3개월치를 따로 떼어 두고 위 ‘비상금으로 남겨둘 돈’에 넣으면, 그만큼 빠진 보수적인 숫자가 나옵니다.</div></div>');
    }
    tips.push('<div class="tip"><span class="tip-ico">🏢</span><div><b>나가기 전에 확인할 것</b> — 이직확인서는 회사가 10일 안에 처리해야 하고, 건강보험 임의계속가입을 신청하면 첫 고지서 납부기한이 2개월 늦어집니다. 이 두 가지를 모르면 첫 달에 지출이 튑니다.</div></div>');

    return '' +
      '<div class="calc-result">' +
        '<span class="r-label">내가 회사에 ‘아니요’라고 말할 수 있는 시간</span>' +
        '<span class="r-main">' + r.months.toFixed(1) + '개월</span>' +
        '<span class="r-sub">' + freedomYearsText(r.months) + ' · ' + s.name + '<br>' + stageLine + '</span>' +
        '<div class="r-chips"><span>월 지출 ' + manwon(r.monthly / 10000) + '</span><span>쓸 수 있는 돈 ' + manwon(r.usable / 10000) + '</span><span>1년 환산 ' + (r.months / 12).toFixed(1) + '년</span></div>' +
      '</div>' +
      '<div class="m-h" style="margin-top:4px">12개월 눈금에서 내 위치</div>' +
      '<div class="tier-bar" aria-hidden="true"><i style="width:' + pct.toFixed(1) + '%;background:' + s.color + '"></i></div>' +
      '<div class="tier-legend">' +
        '<span><i style="background:#e8897c"></i>3개월 미만 위험</span>' +
        '<span><i style="background:#f2c14e"></i>3~6개월 안전망</span>' +
        '<span><i style="background:#8fd0a8"></i>6~12개월 여유</span>' +
        '<span><i style="background:#6fb2f2"></i>12개월 이상 자유</span>' +
      '</div>' +
      '<dl class="breakdown">' +
        '<div><dt>바로 쓸 수 있는 돈</dt><dd>' + won(r.assets) + '</dd></div>' +
        (r.buffer > 0 ? '<div><dt>비상금으로 남겨둘 돈</dt><dd>−' + won(r.buffer) + '</dd></div>' : '') +
        (r.buffer > 0 ? '<div><dt>계산에 쓴 돈</dt><dd>' + won(r.usable) + '</dd></div>' : '') +
        '<div><dt>월 고정·생활 지출</dt><dd>' + won(r.monthly) + '</dd></div>' +
        '<div class="total"><dt>자유의 개월 수</dt><dd>' + r.months.toFixed(1) + '개월 (' + freedomYearsText(r.months) + ')</dd></div>' +
        (Math.round(r.goalOf(12)) === Math.round(r.usable) ? '' : '<div><dt>12개월치 필요 금액</dt><dd>' + won(r.goalOf(12)) + '</dd></div>') +
      '</dl>' +
      '<div class="m-h" style="margin-top:2px">여기서 하나만 더</div>' +
      '<div class="tips">' + tips.join('') + '</div>' +
      '<button class="m-guide-cta" type="button" data-tool="subs">고정비부터 줄이기 — 정기결제 누수 계산 →</button>' +
      '<button class="m-guide-cta" type="button" data-solution="work24-unemployment-order" style="background:#fdf4de;border-color:#eeda9f;color:#7a5a0c">실업급여 신청 4단계 순서 보기 →</button>' +
      '<button class="m-guide-cta" type="button" data-solution="separation-10days" style="background:#eef4fb;border-color:#cfe0f2;color:#1e4f80">이직확인서 10일 — 회사가 안 줄 때 →</button>' +
      '<button class="m-guide-cta" type="button" data-solution="health-ins-2months" style="background:#eef4fb;border-color:#cfe0f2;color:#1e4f80">퇴사 후 건강보험, 첫 고지서 +2개월 →</button>';
  }

  /* ============================== 라우터 ============================== */
  function render(id, ctx) {
    clear(ctx.body);
    clear(ctx.foot);
    if (id === 'tarot') renderTarot(ctx);
    else if (id === 'yearend') renderYearend(ctx);
    else if (id === 'electric') renderElectric(ctx);
    else if (id === 'subs') renderSubs(ctx);
    else if (id === 'checklist') renderChecklist(ctx);
    else if (id === 'freedom') renderFreedom(ctx);
    else ctx.body.textContent = '준비 중인 도구입니다.';
  }

  window.PickyeonTools = { render: render };
})();
