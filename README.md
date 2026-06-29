# Web Vitals RUM Harness

## 요약

`web-vitals-rum-harness`는 Lighthouse 같은 lab 측정만으로는 알기 어려운 **실제 사용자 체감 성능(Real User Monitoring, RUM)** 을 수집하기 위한 Next.js App Router 기반 하네스다.

사용자 브라우저에서 Core Web Vitals를 수집하고, 페이지·기기별로 조회할 수 있는 API와 대시보드, 개발 환경 NDJSON 로그 구조까지 한 번에 제공한다.

이 하네스는 특정 서비스에 종속되지 않으며, Next.js 프로젝트에 복사해 바로 붙일 수 있는 템플릿과 AI 에이전트용 스킬 지침을 함께 포함한다.

---

## 배경 · 해결한 문제

| 기존 Pain Point | 개선 방향 |
| --- | --- |
| 실제 사용자가 느끼는 성능을 수치로 확인하기 어려움 | 브라우저에서 LCP, INP, CLS, TTFB를 직접 수집 |
| Lighthouse 결과는 실제 사용자 환경 데이터가 아님 | RUM 기반 field data로 페이지/기기별 체감 성능 확인 |
| 페이지별 성능 편차를 보기 어려움 | `path`, `deviceType`, `rating` 기반 필터링 제공 |
| 개발 중 성능 이벤트를 추적하기 어려움 | 개발 환경에서 `src/web-vital-logs/**.ndjson` 로그 기록 |
| 운영 저장소로 확장하기 어려움 | 메모리 저장을 DB/Elastic/BigQuery로 교체하기 쉬운 API 경계 제공 |

---

## 수집 지표

| 지표 | 설명 | 단위 | Good 기준 |
| --- | --- | ---: | ---: |
| LCP | Largest Contentful Paint, 최대 콘텐츠 렌더 시간 | ms | ≤ 2500 |
| INP | Interaction to Next Paint, 상호작용 반응 속도 | ms | ≤ 200 |
| CLS | Cumulative Layout Shift, 레이아웃 이동 점수 | score | ≤ 0.1 |
| TTFB | Time To First Byte, 서버 응답 속도 | ms | ≤ 800 |

---

## 하네스 구조

```text
web-vitals-rum-harness/
├── README.md
├── SKILL.md
├── package.json
├── agents/
│   └── openai.yaml
├── references/
│   └── implementation-guide.md
└── templates/
    └── next-app-router/
        └── src/app/vitals/
            ├── WebVitalsInitializer.tsx
            ├── lib/
            │   ├── app-routes.ts
            │   └── web-vitals.ts
            ├── api/
            │   ├── route.ts
            │   └── routes/route.ts
            └── dashboard/
                ├── VitalsDashboard.tsx
                └── page.tsx
```

---

## 설치 방법

전제:

- Next.js App Router 프로젝트
- `src/app` 구조
- React 18 이상

### 1. 템플릿 복사

대상 Next.js 프로젝트 루트에서 실행한다.

```bash
git clone https://github.com/dayainow/web-vitals-rum-harness.git /tmp/web-vitals-rum-harness
cp -R /tmp/web-vitals-rum-harness/templates/next-app-router/src/app/vitals ./src/app/vitals
```

### 2. 의존성 설치

```bash
npm install web-vitals
# or
yarn add web-vitals
# or
pnpm add web-vitals
```

### 3. 전역 layout에 초기화 컴포넌트 추가

`src/app/layout.tsx`에 추가한다.

```tsx
import WebVitalsInitializer from "./vitals/WebVitalsInitializer";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <WebVitalsInitializer />
        {children}
      </body>
    </html>
  );
}
```

### 4. 개발 로그 Git 제외

```gitignore
src/web-vital-logs/
```

---

## 사용 방법

### 개발 환경에서 수집 확인

앱 실행 후 여러 페이지를 방문하고 클릭/입력 같은 상호작용을 발생시킨다.

```bash
npm run dev
```

브라우저 콘솔에서 다음 로그를 확인한다.

```text
[web-vitals]
```

전송 실패 시:

```text
[web-vitals] 전송 실패
```

### 대시보드 확인

```text
/vitals/dashboard
```

대시보드에서 페이지와 기기 타입을 필터링해 LCP, INP, CLS, TTFB를 확인한다.

### API 확인

```text
POST /vitals/api
GET  /vitals/api
GET  /vitals/api/routes
```

---

## 전송 Payload

```json
{
  "name": "LCP",
  "value": 1830,
  "id": "v3-1234",
  "delta": 1830,
  "rating": "good",
  "navigationType": "navigate",
  "path": "/total-list",
  "deviceType": "desktop"
}
```

---

## 개발 로그

개발 환경에서는 API 수신 데이터가 NDJSON 파일로도 기록된다.

```text
src/web-vital-logs/{path}/YYYY-MM-DD.ndjson
```

path 변환 규칙:

| 실제 path | 로그 폴더 |
| --- | --- |
| `/` | `_root` |
| `/total-list` | `total-list` |
| `/foo/bar` | `foo-bar` |

---

## Lighthouse Audit Skill과 함께 쓰는 방식

이 하네스는 실제 사용자 기준으로 “어느 페이지가 느린지”를 찾는다. Lighthouse Audit Skill은 그 페이지가 “왜 느린지”를 코드 레벨로 분석한다.

두 하네스를 같이 쓰면 성능 개선 흐름이 감이나 단발성 점검이 아니라, 발견·진단·수정·재검증 루프로 정리된다.

```text
Web Vitals RUM
→ 실제 사용자 기준으로 느린 페이지와 나쁜 지표 발견

Web Performance Audit Skill
→ 해당 페이지를 Lighthouse로 깊게 분석
→ LCP element, unused JS, CLS culprit, TBT 원인 찾기
→ 코드 개선안 도출

수정 후
→ Lighthouse로 before/after 확인
→ Web Vitals RUM으로 실제 사용자 지표 개선 확인
```

### 역할 분리

| 목적 | 사용하는 하네스 | 확인하는 것 |
| --- | --- | --- |
| 실제 사용자가 느끼는 성능 관측 | Web Vitals RUM Harness | 페이지, 기기, 지표, rating, poor 비율 |
| 원인 분석 | Web Performance Audit Skill | LCP 요소, render-blocking 리소스, unused JS, layout shift, TBT |
| 코드 수정 우선순위 결정 | 두 하네스 함께 사용 | 실제 영향이 큰 페이지부터 수정 |
| 개선 여부 확인 | Lighthouse + RUM | lab 개선값과 field 개선 추세 |

### A to Z 운영 흐름

1. 대상 프로젝트에 Web Vitals RUM Harness를 설치한다.

```bash
git clone https://github.com/dayainow/web-vitals-rum-harness.git /tmp/web-vitals-rum-harness
cp -R /tmp/web-vitals-rum-harness/templates/next-app-router/src/app/vitals ./src/app/vitals
npm install web-vitals
```

2. `src/app/layout.tsx`에서 전역 수집기를 켠다.

```tsx
import WebVitalsInitializer from "./vitals/WebVitalsInitializer";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <WebVitalsInitializer />
        {children}
      </body>
    </html>
  );
}
```

3. 개발 서버를 실행하고 실제 사용자처럼 이동·클릭·입력을 발생시킨다.

```bash
npm run dev
```

4. `/vitals/dashboard`에서 문제 페이지를 찾는다.

주로 보는 신호:

- `poor`가 반복되는 페이지
- 모바일에서만 나빠지는 페이지
- 특정 지표만 계속 나쁜 페이지
- 최근 배포 이후 나빠진 페이지

예시:

```text
/total-list
deviceType = mobile
metric = LCP
rating = poor
```

이 경우 “모바일 사용자 기준으로 `/total-list`의 주요 콘텐츠 렌더링이 느리다”는 뜻이다.

5. 문제 페이지를 Lighthouse Audit Skill로 분석한다.

```text
Use $web-performance-audit to analyze /total-list and recommend code-level fixes.
```

이미 Lighthouse 결과 JSON이 있다면 파일을 바로 분석한다.

```text
Use $web-performance-audit to analyze docs/lighthouse/total-list/summary_latest.json and recommend code-level fixes.
```

6. RUM 지표와 Lighthouse 진단을 연결해 수정 포인트를 정한다.

| RUM에서 나쁜 지표 | Lighthouse에서 확인할 것 | 대표 수정 방향 |
| --- | --- | --- |
| LCP | LCP element, image priority, server response, render-blocking CSS/JS | `next/image` 최적화, `priority`, `sizes`, preload, 서버 캐시 |
| INP | Total Blocking Time, long tasks, JS execution, hydration cost | client component 축소, dynamic import, 무거운 이벤트 핸들러 분리 |
| CLS | layout shift elements, unsized media, late banners | 이미지/iframe 크기 고정, skeleton 높이 예약, 배너 영역 고정 |
| TTFB | document request latency, server work, uncached fetch | fetch cache, API 병렬화, DB 쿼리 최적화, route caching |

7. 코드 수정 후 Lighthouse before/after를 남긴다.

```text
Before
- LCP: 4.1s
- TBT: 620ms
- CLS: 0.18

After
- LCP: 2.3s
- TBT: 210ms
- CLS: 0.04
```

8. 배포 후 RUM 대시보드에서 실제 사용자 지표를 다시 본다.

단일 이벤트보다 다음 기준으로 판단한다.

- p75
- poor 비율
- 모바일/데스크톱 분리
- 페이지별 추세
- 배포 전후 비교

### 추천 운영 리듬

```text
매일 또는 매주
1. /vitals/dashboard에서 poor 페이지 확인
2. 영향도가 큰 상위 1~3개 페이지만 Lighthouse 분석
3. 코드 레벨 수정안 도출
4. PR에 Lighthouse before/after 첨부
5. 배포 후 RUM 지표 개선 여부 확인
```

### 판단 기준

- RUM이 나쁘고 Lighthouse도 나쁘다: 우선순위가 높은 실제 성능 문제다.
- RUM은 나쁜데 Lighthouse는 괜찮다: 특정 기기, 네트워크, 사용자 환경, 서드파티 스크립트를 의심한다.
- Lighthouse는 나쁜데 RUM은 괜찮다: lab 조건에서는 취약하지만 실제 사용자 영향은 아직 낮을 수 있다.
- 둘 다 좋아졌다: 수정이 실제 사용자 경험까지 개선했을 가능성이 높다.

관련 repo:

- Web Performance Audit Skill: https://github.com/dayainow/web-performance-audit-skill

---

## 운영 확장 포인트

현재 템플릿은 빠른 적용을 위해 메모리 저장과 개발 파일 로그를 사용한다.

운영 환경에서는 다음으로 확장하는 것을 권장한다.

- DB 저장: PostgreSQL, MySQL, Supabase, Neon
- 분석 저장소: BigQuery, ClickHouse, Elastic
- 알림: Slack, Discord, Email, PagerDuty
- 지표 집계: p75, p90, poor ratio, page/device breakdown
- 샘플링: 트래픽 규모에 따라 1~10% 수집

## 품질 체크

이 레포 자체는 복사용 템플릿이므로 Next.js를 직접 번들링하지 않는다. 대상 프로젝트의 Next/React 버전을 사용하며, 템플릿 타입 검증은 다음 명령으로 확인한다.

```bash
npm install
npm run check
```

---

## 기대 효과

- **실제 사용자 기준 성능 관측**: Lighthouse가 아닌 RUM 기반 지표 확보
- **페이지/기기별 분석**: path와 deviceType 기반으로 병목 페이지 탐지
- **개발 중 빠른 디버깅**: NDJSON 로그와 대시보드로 수집 여부 즉시 확인
- **AI 분석 연계**: poor metric을 Lighthouse Audit Skill과 연결해 코드 개선안 도출
- **운영 확장성**: 메모리 저장을 DB/로그 수집 시스템으로 교체하기 쉬운 구조

---

## 키워드

`Web Vitals` · `Core Web Vitals` · `RUM` · `Real User Monitoring` · `Next.js` · `LCP` · `INP` · `CLS` · `TTFB` · `Performance Dashboard` · `Frontend Observability` · `웹 성능` · `성능 모니터링`
