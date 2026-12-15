# 필연 오늘득템 — fiyeontips.github.io

「필연 | 1분 생활재테크」의 종합 허브. 특가·생필품 가격 · 경품 퀴즈 정답 · 재테크 가이드와 무료 도구 6종을 한 화면에 모은 정적 사이트입니다.

> **2026-12-14 기준 최신 상태(이 문서의 아래 예시보다 우선)**
> - 모든 건수는 `data/items.json`·`data/site.json`·`data/solutions.json`에서 계산합니다(HTML/JS에 숫자 하드코딩 없음). `items.json`은 62건(특가 4·생필품 2·경품 50·가이드 6)입니다.
> - `0원 체험단` 카테고리는 항목 0건이라 화면에 나오지 않으며, 소개·문의·404·검색 안내에서도 체험단 문구를 쓰지 않습니다(가이드 콘텐츠에만 남음).
> - 헤더 오른쪽 메일 아이콘은 `mailto:` 대신 `contact.html`로 이동합니다.
> - 상단 목적 탭은 `핫딜(#deals)`·`3일마감(#ending)`·`계산기(#tools)`·`핵심 가이드(#solutions)`이고(핵심 가이드는 맨 뒤 칸), 개별 계산기는 `#tool-yearend`처럼 딥링크됩니다. 아래의 데이터 예시·`trial` CTA·`collab-badge` 설명은 과거 기록입니다.

- **라이브**: https://fiyeontips.github.io/
- **구성**: 순수 HTML/CSS/JS (빌드 없음) + `data/*.json`
- **배포**: GitHub Pages, `main` 브랜치 루트(`/`)

---

## 1. 폴더 구조

```
index.html                 화면 뼈대 (헤더·검색·탭·카드·모달·푸터)
about.html                 소개 — 확인·검증 기준, 수익화·제휴 고지
privacy.html               개인정보처리방침 — 로컬 저장·쿠키·광고·GA4·거부 방법
contact.html               문의·오류 제보·협업 채널
favicon.svg                SVG 파비콘
manifest.webmanifest       홈 화면 추가용
robots.txt / sitemap.xml   검색엔진 (안내 3페이지 포함)
404.html                   없는 주소 안내
assets/
  css/style.css            디자인 기반 (모바일 퍼스트) + 도구·모달·안내 페이지·도표·제휴 CTA
  css/hub.css              2026-12 리뉴얼 화면 레이어 — 색·여백·히어로·혜택 카드·특가 카드
  fiyeon-checklist-2026.pdf 무료 체크리스트 PDF (A4 2장, assets/ 에서 바로 배포)
  js/app.js                데이터 로드 · 탭/검색/찜/모달 · 관련 특가 CTA · SVG 도표 · GA4
  js/tools.js              도구 6종 (타로 · 연말정산 · 전기요금 · 정기결제 누수 · 숨은 돈 · 자유의 개월 수)
  img/logo.png             로고 96px
  img/logo-192.png         로고 192px (애플 터치 아이콘)
  img/og.png               공유 미리보기 1200×630
data/
  categories.json          탭(카테고리) 정의 — essentials(생필품) 포함
  site.json                브랜드·제휴 고지·도구 메타(dealTags/dealIds)·ga4_id·시즌 TOP3·채널
  items.json               카드 목록 (이 파일만 고치면 사이트가 바뀝니다)
  solutions.json           글 주제별 핵심 가이드 (#solutions) — 항목만 추가하면 카드가 자동 생성
```

### 2026-12 리뉴얼 메모

- `index.html`은 `style.css` → `hub.css` 순서로 읽습니다. **화면 모양은 `hub.css`에서 고치고, 도구·모달 내부 규칙은 `style.css`에 그대로 둡니다.**
- 상단 첫 화면(Above the Fold)은 **슬림 히어로(한 줄 카피 + PDF 무료 받기 CTA + 진행/마감 통계 1줄)** → **핵심 메뉴 2×2 그리드**(계산기 6종 · 핵심 가이드 · 경품·퀴즈 · 오늘 특가) → **AI 비서 슬림 카드 1장**(`section.aibene`) → 제휴 고지 1줄 캡션 → **오늘의 특가**(할인율 높은 순) → 도구 → **숨은 내 돈 공식 조회 모음**(`section.money` · `#hiddenMoney`) → 핵심 가이드 → 시즌 → 목록 순서입니다. 모바일 390×844에서 PDF 버튼과 특가 첫 카드가 스크롤 없이 보이도록 여백을 잡았으니, 히어로에 요소를 더 넣을 때는 이 높이를 다시 확인하세요.
- 특가·생필품 카드는 `data/items.json`의 `cat:"deal"|"essentials"` 항목이면 자동으로 사진·할인율·가격·[보러가기]/[링크 복사] 카드로 그려집니다. `thumb`에 상품 이미지 URL을 넣으면 사진이 뜨고, 없으면 대체 타일이 나옵니다.
- `#solutions`, `#solutions-<id>` 해시 딥링크와 `items.json`·`solutions.json` 스키마는 리뉴얼 전과 같습니다.
- **AI 비서 슬림 카드 1장** — `index.html`의 `<section class="aibene" id="aiBenefit">`(히어로·4개 분기 버튼 **바로 아래**). 피클(`pickle.com/i/…`), 뮤즈(`muse.ai/join`, `data-code="JYLW79"` 원클릭 복사)가 카드 1장 안에 들어 있고, 코드 복사는 `app.js`의 `initAssistCard()`, 스타일은 `hub.css`의 `.aibene*` 묶음(560px 이상 2단)입니다. **푸터 위 독립 홍보 섹션(`.assist`)은 넣지 않습니다 — 같은 내용이 두 번 보이면 광고로 읽힙니다.** 링크·코드를 바꿀 때는 `href`·`data-code`·버튼 글자를 함께 고칩니다.
- **숨은 내 돈 공식 조회 모음** — `<section class="money" id="hiddenMoney">`에 공식 사이트 5곳 + `숨은 돈 10개 체크리스트` 타일(6칸 그리드, `data-hub-tool="checklist"`). 체크리스트 모달 안의 `공식 조회 사이트 5곳 모아 보기` 버튼(`data-hub-jump="hiddenMoney"`)이 모달을 닫고 이 섹션으로 이동합니다. 링크는 모두 `target="_blank" rel="noopener"`이고, 바꿀 때는 **주소가 살아 있는지 먼저 열어 보고** `money-note`의 확인 날짜도 함께 고칩니다.
- **협업·체험단 문의 배지** — `header .collab-badge`(상단 하트 버튼 왼쪽) 하나만 둡니다. `mailto:ilbumzzang@naver.com`으로 연결되고 스타일은 `hub.css`의 `.collab-badge`입니다. 화면 글자에 **"초대"라는 단어는 쓰지 않습니다**(혜택·시작 프레임으로 씁니다).
- **2026-12-11 방문자 감사 수정** — ① `전체` 기본 목록은 상단 `오늘의 특가`와 겹치지 않게 `deal`·`essentials`를 빼고(검색·찜·특가 탭에서는 그대로 보입니다) `#listNote` 한 줄로 안내합니다. ② 마감일이 확인된 카드를 먼저, `deadline`이 없는 카드는 `#cards .list-divider`(마감일 미확인·상시) 아래로 모읍니다. ③ `site.json`의 `season.items[].action.type`에 `"item"`을 쓰면 시즌 카드에서 바로 그 항목 모달이 열립니다(`tool`·`tab`도 그대로). ④ 연말정산 계산기 `바로 계산하기`는 결과 영역으로 자동 스크롤합니다(`tools.js`). ⑤ 쿠팡·외부 링크는 모두 `target="_blank" rel="noopener noreferrer"`.

---

## 2. 매일 갱신하는 방법 (05시 · 08시 · 18시 루틴)

**`data/items.json`만 수정해서 push하면 끝입니다.** 나머지 파일은 건드릴 필요 없습니다.

```bash
# 1) 저장소로 이동
cd fiyeontips.github.io

# 2) data/items.json 편집 (항목 추가·수정·마감 변경)

# 3) 버전 갱신 — **세 곳을 같은 날짜로 함께 쓴다(생략 금지)**
#    · data/site.json의 version → 헤더 "최근 확인" 배지·푸터 기준일
#    · data/items.json(또는 solutions.json)의 version
#    · sitemap.xml의 <lastmod> (홈 URL)
#    확인 날짜를 실제보다 뒤에 두면 about의 "확인일을 숨기지 않는다" 약속과 어긍난다(2026-12-09 지적).

# 4) push
git add data/items.json data/site.json
git commit -m "chore(data): 12-07 오전 목록 갱신 (체험단 3건·퀴즈 2건)"
git push origin main
```

- 반영 시간: push 후 GitHub Pages 빌드 30~90초. 새로고침하면 바로 보입니다.
- 데이터 요청은 `cache: no-cache` + `?v=타임스탬프`로 불러오므로 CDN 캐시에 걸리지 않습니다.

### 항목 추가 예시

```json
{
  "id": "trial-example-brand",
  "cat": "trial",
  "source": "스타일씨",
  "tags": ["식품", "전액 페이백"],
  "title": "상품명 그대로",
  "value": "19,900원 전액 페이백",
  "valueNote": "자부담 0원",
  "meta": ["2박스", "모집 12-09 마감"],
  "summary": "한 줄 요약. 카드에 2줄까지 보입니다.",
  "deadline": "2026-12-09",
  "checkedAt": "2026-12-07",
  "url": "https://www.stylec.co.kr/trials/000000",
  "detail": {
    "highlights": ["확인한 사실 1", "확인한 사실 2"],
    "answer": ["① 정답 (퀴즈일 때만)"],
    "steps": ["신청 순서 1", "신청 순서 2"],
    "notes": ["주의할 점"]
  }
}
```

### 필드 규칙

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `id` | ✔ | 고유값. 공유 링크(`#id`)와 찜 저장에 쓰입니다. 영문·숫자·하이픈 |
| `cat` | ✔ | `categories.json`의 id 중 하나 (`deal`·`essentials`·`trial`·`quiz`·`guide`·`contest`·`apptech`·`trip`) |
| `title` | ✔ | 카드 제목 |
| `value` / `valueNote` | ✔ | 카드에 크게 보이는 값과 보조 설명 |
| `summary` | ✔ | 2줄 요약 |
| `deadline` | | `YYYY-MM-DD`. **지난 날짜는 자동으로 목록에서 숨겨지고** 하단에 숨긴 건수가 표시됩니다. `null`이면 계속 노출 |
| `checkedAt` | ✔ | 확인한 날짜. 카드에 `12/06 확인`으로 표시 |
| `url` | | `바로가기` 버튼 링크. 없으면 공유 버튼만 나옵니다 |
| `meta` | | 카드의 작은 태그 (2~4개 권장) |
| `thumb` | | 상품 썸네일 이미지 URL (쿠팡 파트너스 제공 이미지 그대로). 있으면 카드·관련 특가 카드에 작은 사진이 붙고, 없으면 글자만 나옵니다 |
| `detail.answer` | | 퀴즈 정답. 모달에서 형광펜으로 강조됩니다 |
| `detail.steps` | | 참여 순서 (번호 목록) |
| `detail.notes` | | 주의사항 |
| `detail.type` | | `quiz`(정답 있음) / `survey`(정답 없음) / `event` |
| `guide` | | 가이드 본문. `{ "readMin": 4, "body": [...] }` |
| `links` | | `[{ "name": "원문", "url": "https://..." }]` |
| `related_deal_ids` | | 가이드·도구 하단에 먼저 띄울 특가 ID (예: `["deal-philips-lint-remover-gc026"]`). 없으면 `tags`와 특가 항목의 `tags`·제목·요약이 자동 매칭됩니다 |

### 가이드 본문 블록

```json
"guide": {
  "readMin": 4,
  "body": [
    { "t": "p", "text": "문단" },
    { "t": "h", "text": "소제목" },
    { "t": "ul", "items": ["목록", "목록"] },
    { "t": "ol", "items": ["순서1", "순서2"] },
    { "t": "callout", "title": "강조 제목", "text": "강조 내용" },
    { "t": "table", "head": ["열1", "열2"], "rows": [["값", "값"]] },
    { "t": "diagram", "id": "yearend-rates", "title": "선택: 도표 제목 덮어쓰기" },
    { "t": "cta", "tool": "yearend", "text": "계산기 열기" },
    { "t": "cta", "tab": "trial", "text": "체험단 보기" }
  ]
}
```

---

## 3. 카테고리 확장 (공모전 · 앱테크 · 여행 특가 등)

`categories.json`에 이미 정의되어 있고, **항목이 0건이면 탭이 자동으로 숨겨집니다.**

```json
{ "id": "contest", "name": "공모전", "emoji": "🏆", "desc": "상금·작품 공모" }
```

→ `items.json`에 `"cat": "contest"` 항목을 **1건만 추가해 push하면** 탭과 카운트가 자동으로 나타납니다.
→ 모든 항목이 마감되면 탭도 다시 사라집니다. 별도 코드 수정 없음.

새 카테고리를 만들려면 `categories.json`에 한 줄 추가하고, `items.json`에 그 id로 항목을 넣으면 됩니다. (색상은 `assets/css/style.css`의 `.card-cat[data-cat="..."]`에서 지정)

### 생필품·핫딜 추가
`essentials`(🧺 생필품) 카테고리가 이미 정의되어 있습니다. 핫딜과 생필품은 같은 방식으로 넣고, 계산기·가이드 하단의 제휴 CTA 후보가 됩니다.

```json
{
  "id": "essentials-3m-tape-2p",
  "cat": "essentials",
  "source": "쿠팡파트너스",
  "tags": ["생필품", "테이프"],
  "title": "상품명 그대로",
  "value": "4,900원",
  "valueNote": "2개 묶음 · 무료배송",
  "meta": ["2개입", "12-07 가격 확인"],
  "summary": "한 줄 요약.",
  "deadline": null,
  "checkedAt": "2026-12-07",
  "url": "https://link.coupang.com/a/실제링크"
}
```

- `cat`이 `deal` 또는 `essentials`이고 `url`이 있으면 CTA 카드로 쓰일 수 있습니다.
- 가이드·도구에 **`tags`·`dealTags`** 를 넣어 두면 제목·요약·태그가 겹칠 때 자동으로 붙습니다.
- 특정 상품을 먼저 보여 주려면 가이드에 `"related_deal_ids": ["상품 id"]`를 넣습니다. 확인되지 않은 제휴 URL은 만들지 마세요.

---

## 4. 도구 6종 (모두 무료 · 로그인 없음)

| 도구 | 계산 기준 | 저장 |
| --- | --- | --- |
| 🔮 금전운 타로 | 16장 중 1장, 하루 고정 | 하루 단위 localStorage |
| 💰 연말정산 환급액 | 2026년 귀속 · 소득세율 8구간 · 카드 한도(자녀별) · 월세 17/15% · 연금 16.5/13.2% · 고향사랑 3구간 | 없음 |
| ⚡ 전기·난방비 | 한전 주택용 저압 (200·400kWh / 하계 300·450), 기후환경 9원, 연료비 +5원(2026 4Q), 부가세 10%, 기금 2.7% | 없음 |
| 🔁 정기결제 누수 | 5개 프리셋 + 직접 추가(최대 8개) × 월 결제액, ‘안 씀’ 체크분 ×12 = 연 누수액 | localStorage(구독 목록·금액·체크) |
| 🔍 숨은 돈 체크 | 10개 항목 진행률 | 연도별 localStorage |
| 🕊️ 자유의 개월 수 | (유동자산 − 비상금) ÷ 월 지출, 소수점 1자리 · 3/6/12개월 4단계 진단 · 월 지출 10만원 절감 시 늘어나는 개월 | 없음 |

- 모든 금액은 **입력 즉시** 다시 계산됩니다.
- `바로 계산하기`를 누르면 결과 영역으로 자동 스크롤합니다(연말정산·자유의 개월 수).
- **도구 모달 안에서 해결책 카드로 이동**할 때는 `<button data-solution="solutions.json의 id">`를 씁니다. `app.js`의 `goSolution()`이 모달을 닫고 `#solutions-<id>`로 이동합니다.
- 결과 아래에 "더 챙길 수 있는 것"으로 남은 한도·문턱·구간 점프 금액을 안내하고, 관련 가이드/도구로 연결합니다.
- 요금·세법이 바뀌면 `assets/js/tools.js` 상단의 `ELE`, `TAX_BRACKETS` 상수와 `calcYearend()`만 고치면 됩니다.

---

## 5. 관련 특가·제휴 CTA (수익화 구조)

| 위치 | 뜨는 조건 |
| --- | --- |
| 가이드 모달 하단 | `related_deal_ids` 우선 → 없으면 `tags` 자동 매칭. 매칭이 없으면 표시하지 않음 |
| 도구 결과 하단 | `site.json`의 `tools[].dealIds`·`dealTags` → 없으면 오늘 확인한 특가 1건 |
| 특가 상세 '바로가기' | `cat:"deal"`·`essentials`이고 `url`이 있을 때 `rel="sponsored"` + `affiliate_click` 이벤트 |

- CTA 카드에는 가격과 **확인 날짜**가 함께 나오고, 하단에 제휴 고지 문구가 붙습니다.
- 새 특가를 `items.json`에 넣고 `deadline`을 지키면 자동으로 후보가 되고, 마감되면 조용히 빠집니다.

---

## 6. 글 주제별 핵심 가이드 (data/solutions.json)

블로그·티스토리·SNS 글에서 `https://fiyeontips.github.io/#solutions-<id>` 로 들어오면 그 글 주제의 카드가 바로 열립니다(카드 강조 + 체크리스트 펼침). `#solutions`만 붙이면 보드 맨 위로 이동합니다. **카드를 `"hidden": true` 로 정리해도 이 딥링크는 그대로 살아 있습니다(그 카드 한 장만 열림).**

**`data/solutions.json`의 `items` 배열에 항목 하나만 추가하면 카드가 자동으로 그려집니다.** `app.js`는 건드리지 않습니다.

```json
{
  "id": "cartax-2gi-2026-12",
  "sort": 20,
  "emoji": "🚗",
  "kicker": "세금·납부",
  "topic": "자동차세 2기분",
  "title": "자동차세 2기분 — 12/16~12/31",
  "summary": "카드에 2~3줄로 보이는 요약",
  "startDate": "2026-12-16",
  "deadline": "2026-12-31",
  "checkedAt": "2026-12-07",
  "postUrl": "https://m.blog.naver.com/ilbumzzang/224504802831",
  "postLabel": "「자동차세 2기분」 글 다시 보기",
  "callout": { "title": "강조 제목", "text": "놓치면 손해인 한 가지" },
  "checks": [
    { "t": "체크 항목", "d": "왜 이걸 봐야 하는지 한 줄" }
  ],
  "links": [
    { "name": "위택스 납부", "url": "https://www.wetax.go.kr", "primary": true }
  ],
  "deals": ["deal-philips-lint-remover-gc026"],
  "tip": "카드 맨 아래 한 줄 메모"
}
```

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `id` | ✔ | 영문 소문자·숫자·하이픈. 공유 앵커는 `#solutions-<id>` |
| `topic` / `title` | ✔ | `topic`은 칩·검색·앵커에, `title`은 카드 제목에 쓰입니다 |
| `summary` | ✔ | 카드 요약 (2~3줄) |
| `checks` | ✔ | `{ t, d }` 3~5개. 체크 상태는 이 기기에 저장(`fy_sol_checks_v1`)되고 `0/5` 진행률이 표시됩니다 |
| `links` | | 공식 페이지만. `"primary": true` 하나를 두면 남색 버튼으로 나옵니다 |
| `deals` | | `items.json`의 특가 id. 썸네일·가격·쿠팡 파트너스 대가성 문구가 자동으로 붙습니다 |
| `opensAt` / `startDate` | | `12/8(화) 11:00 오픈`·`12/16(수)부터`처럼 배지를 자동 계산합니다 |
| `deadline` | | `YYYY-MM-DD`. 지나면 카드가 자동으로 숨겨지고 하단에 건수가 표시됩니다. `null`이면 상시 |
| `hidden` | | `true`면 목록·개수에서 빠지고 `#solutions-<id>` 딥링크로만 열립니다. 카드를 지우지 말고 이 값으로 정리하세요 |
| `postUrl` / `postLabel` | | 원문 글 링크. 없으면 확인 날짜만 표시됩니다 |
| `tool` / `toolLabel` | | 카드 안에 계산기 버튼을 붙입니다(예: `"tool": "yearend"`, `"toolLabel": "내 예상 환급액 30초 계산"`). `site.json`의 `tools[].id`와 같아야 합니다 |
| `callout` | | `{ title, text }` — 알뜰폰 제외처럼 놓치면 손해인 한 가지 |
| `tip` | | 카드 맨 아래 '알아두세요' 한 줄 |

- 새벽 3시 자동 제작 루틴은 `items.json`과 함께 `solutions.json`의 `items`에 오늘 글 한 건(`sort` 작은 값)을 추가하면 됩니다.
- `deadline`이 지난 카드는 자동으로 숨겨지므로 따로 지우지 않아도 됩니다.

---

## 7. 도표(diagram)·방문 통계(GA4)

### 도표
가이드 본문에 `{ "t": "diagram", "id": "..." }` 를 넣으면 HTML+SVG 도표가 들어갑니다. 그림자·그라데이션 없이 얇은 선으로만 그립니다.

| id | 내용 | 쓰는 곳 |
| --- | --- | --- |
| `yearend-rates` | 소득공제·세액공제 공제율 비교 막대 | 연말정산 공제 5가지 |
| `ele-tiers` | 주택용 저압 3단계 누진과 400kWh 경계 | 겨울 전기·난방비 |
| `trial-flow` | 0원 체험단 선별 체크 흐름 | 무료 체험단 가이드 |

새 도표는 `assets/js/app.js`의 `DIAGRAMS` 객체에 `{ title, cap, svg: function(){ return '<svg …>'; } }` 한 덩어리로 추가합니다. 가로 340 기준 좌표로 그리면 390px 모바일에서도 그대로 맞습니다.

### GA4
`data/site.json`의 `"ga4_id"` 가 비어 있으면 **스크립트도 네트워크 요청도 생기지 않습니다.** 측정 ID(`G-XXXXXXXXXX`)를 넣으면 자동으로 gtag가 로드되고 아래 이벤트가 전송됩니다.

| 이벤트 | 시점 | 담기는 값 |
| --- | --- | --- |
| `tool_calculate` | 계산기 결과가 처음 나올 때 | `tool_id`, `action` |
| `guide_open` | 가이드 모달을 열 때 | `item_id`, `cat`, `read_min` |
| `affiliate_click` | 제휴 링크를 누를 때 | `item_id`, `item_name`, `placement` |

계산기에 입력한 금액·소득은 이벤트에 담지 않습니다. 광고·통계를 실제로 켜면 `privacy.html`의 '현재 상태' 문단도 함께 고쳐 주세요.

---

## 8. 배포 확인 체크리스트

```bash
gh api //repos/fiyeontips/fiyeontips.github.io/pages --jq '.status,.html_url'
curl -sI https://fiyeontips.github.io/ | head -1   # HTTP/2 200
```

Pages 설정이 비어 있으면 저장소 `Settings → Pages`에서 **Deploy from a branch / main / (root)** 를 선택합니다.

---

## 9. 콘텐츠 원칙

- **직접 확인한 것만** 올립니다. 가격·마감·경품은 확인 날짜를 카드에 같이 표시합니다.
- 임의 가격·임의 링크를 만들지 않습니다.
- 제휴 고지는 첫 화면에서는 특가 섹션 바로 위 1줄 캡션(자세히 펼침), 전문은 푸터에 상시 노출합니다. 특가 카드 아래에는 쿠팡 파트너스 문구가 따로 붙습니다.
- AI 비서 카드의 피클·뮤즈 링크는 추천(리퍼럴) 링크입니다. 뮤즈의 `토큰 10억`은 Muse 안내 문구(가입 후 48시간 안에 설정에서 코드 입력)에서 확인한 조건만 적고, 카드에 "조건은 각 서비스 가입 화면 안내를 따릅니다" 문구를 함께 둡니다. 확인하지 않은 혜택 금액은 적지 않습니다.
- 체험단은 **자부담 0원 · 실구매가 0원**인 건만 소개합니다.

---

© 필연 | 1분 생활재테크 · 네이버 블로그 https://blog.naver.com/ilbumzzang · 티스토리 https://ilbumzzang.tistory.com · 리틀리 https://litt.ly/ilbumzzang
