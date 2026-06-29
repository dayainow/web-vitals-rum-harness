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

이 하네스는 실제 사용자 기준으로 “어느 페이지가 느린지”를 찾는다. 원인 분석은 Lighthouse/DevTools가 더 강하다.

```text
Web Vitals RUM
→ 실제 사용자 기준으로 느린 페이지 발견

Web Performance Audit Skill
→ 해당 페이지를 Lighthouse로 깊게 분석
→ LCP element, unused JS, CLS culprit, TBT 원인 찾기
→ 코드 개선안 도출

수정 후
→ Lighthouse로 before/after 확인
→ Web Vitals RUM으로 실제 사용자 지표 개선 확인
```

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

## 품질 체크

이 레포 자체는 복사용 템플릿이므로 Next.js를 직접 번들링하지 않는다. 대상 프로젝트의 Next/React 버전을 사용하며, 템플릿 타입 검증은 다음 명령으로 확인한다.

```bash
npm install
npm run check
```
- 샘플링: 트래픽 규모에 따라 1~10% 수집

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
