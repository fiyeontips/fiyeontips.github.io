# 필연 오늘득템 — fiyeontips.github.io

「필연 | 1분 생활재테크」의 종합 허브. 특가 · 0원 체험단 · 경품 퀴즈 정답 · 재테크 가이드와 무료 도구 4종을 한 화면에 모은 정적 사이트입니다.

- **라이브**: https://fiyeontips.github.io/
- **구성**: 순수 HTML/CSS/JS (빌드 없음) + `data/*.json`
- **배포**: GitHub Pages, `main` 브랜치 루트(`/`)

---

## 1. 폴더 구조

```
index.html                 화면 뼈대 (헤더·검색·탭·카드·모달·푸터)
favicon.svg                SVG 파비콘
manifest.webmanifest       홈 화면 추가용
robots.txt / sitemap.xml   검색엔진
404.html                   없는 주소 안내
assets/
  css/style.css            디자인 전체 (모바일 퍼스트)
  js/app.js                데이터 로드 · 탭/검색/찜/모달 · 마감 자동 숨김
  js/tools.js              도구 4종 (타로 · 연말정산 · 전기요금 · 숨은 돈)
  img/logo.png             로고 96px
  img/logo-192.png         로고 192px (애플 터치 아이콘)
  img/og.png               공유 미리보기 1200×630
data/
  categories.json          탭(카테고리) 정의
  site.json                브랜드·제휴 고지·도구 메타·시즌 TOP3·공식 채널
  items.json               카드 목록 (이 파일만 고치면 사이트가 바뀝니다)
```

---

## 2. 매일 갱신하는 방법 (05시 · 08시 · 18시 루틴)

**`data/items.json`만 수정해서 push하면 끝입니다.** 나머지 파일은 건드릴 필요 없습니다.

```bash
# 1) 저장소로 이동
cd fiyeontips.github.io

# 2) data/items.json 편집 (항목 추가·수정·마감 변경)

# 3) 버전 갱신 (data/site.json의 version, data/items.json의 version)
#    → 상단 "최근 확인" 배지와 푸터 기준일이 이 값으로 표시됩니다.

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
| `cat` | ✔ | `categories.json`의 id 중 하나 (`deal`·`trial`·`quiz`·`guide`·`contest`·`apptech`·`trip`) |
| `title` | ✔ | 카드 제목 |
| `value` / `valueNote` | ✔ | 카드에 크게 보이는 값과 보조 설명 |
| `summary` | ✔ | 2줄 요약 |
| `deadline` | | `YYYY-MM-DD`. **지난 날짜는 자동으로 목록에서 숨겨지고** 하단에 숨긴 건수가 표시됩니다. `null`이면 계속 노출 |
| `checkedAt` | ✔ | 확인한 날짜. 카드에 `12/06 확인`으로 표시 |
| `url` | | `바로가기` 버튼 링크. 없으면 공유 버튼만 나옵니다 |
| `meta` | | 카드의 작은 태그 (2~4개 권장) |
| `detail.answer` | | 퀴즈 정답. 모달에서 형광펜으로 강조됩니다 |
| `detail.steps` | | 참여 순서 (번호 목록) |
| `detail.notes` | | 주의사항 |
| `detail.type` | | `quiz`(정답 있음) / `survey`(정답 없음) / `event` |
| `guide` | | 가이드 본문. `{ "readMin": 4, "body": [...] }` |
| `links` | | `[{ "name": "원문", "url": "https://..." }]` |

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

---

## 4. 도구 4종 (모두 무료 · 로그인 없음)

| 도구 | 계산 기준 | 저장 |
| --- | --- | --- |
| 🔮 금전운 타로 | 16장 중 1장, 하루 고정 | 하루 단위 localStorage |
| 💰 연말정산 환급액 | 2026년 귀속 · 소득세율 8구간 · 카드 한도(자녀별) · 월세 17/15% · 연금 16.5/13.2% · 고향사랑 3구간 | 없음 |
| ⚡ 전기·난방비 | 한전 주택용 저압 (200·400kWh / 하계 300·450), 기후환경 9원, 연료비 +5원(2026 4Q), 부가세 10%, 기금 2.7% | 없음 |
| 🔍 숨은 돈 체크 | 10개 항목 진행률 | 연도별 localStorage |

- 모든 금액은 **입력 즉시** 다시 계산됩니다.
- 결과 아래에 "더 챙길 수 있는 것"으로 남은 한도·문턱·구간 점프 금액을 안내하고, 관련 가이드/도구로 연결합니다.
- 요금·세법이 바뀌면 `assets/js/tools.js` 상단의 `ELE`, `TAX_BRACKETS` 상수와 `calcYearend()`만 고치면 됩니다.

---

## 5. 배포 확인 체크리스트

```bash
gh api //repos/fiyeontips/fiyeontips.github.io/pages --jq '.status,.html_url'
curl -sI https://fiyeontips.github.io/ | head -1   # HTTP/2 200
```

Pages 설정이 비어 있으면 저장소 `Settings → Pages`에서 **Deploy from a branch / main / (root)** 를 선택합니다.

---

## 6. 콘텐츠 원칙

- **직접 확인한 것만** 올립니다. 가격·마감·경품은 확인 날짜를 카드에 같이 표시합니다.
- 임의 가격·임의 링크를 만들지 않습니다.
- 제휴 고지는 상단과 푸터에 상시 노출합니다.
- 체험단은 **자부담 0원 · 실구매가 0원**인 건만 소개합니다.

---

© 필연 | 1분 생활재테크 · 네이버 블로그 https://blog.naver.com/ilbumzzang · 티스토리 https://ilbumzzang.tistory.com · 리틀리 https://litt.ly/ilbumzzang
