---
name: web-vitals-rum
description: Implement and operate Real User Monitoring for Core Web Vitals in Next.js App Router projects. Use when asked to add field performance monitoring, collect LCP, INP, CLS, TTFB with the web-vitals library, build /vitals/api endpoints, write development NDJSON logs, create a Web Vitals dashboard, or connect RUM findings with Lighthouse code-level diagnosis.
---

# Web Vitals RUM

Use this skill to add a lightweight Real User Monitoring harness to a Next.js App Router project.

## Workflow

1. Confirm the target app uses Next.js App Router with `src/app`.
2. Install `web-vitals`.
3. Copy `templates/next-app-router/src/app/vitals` into the target app.
4. Add `<WebVitalsInitializer />` near the top of `src/app/layout.tsx` body.
5. Add `src/web-vital-logs/` to `.gitignore`.
6. Run the app, visit pages, interact with the UI, then inspect `/vitals/dashboard`.
7. For poor metrics, use Lighthouse or `web-performance-audit` to find root causes.

## Files

- `WebVitalsInitializer.tsx`: initializes collection on route changes.
- `lib/web-vitals.ts`: registers LCP, INP, CLS, TTFB callbacks and sends payloads.
- `lib/app-routes.ts`: discovers valid App Router paths.
- `api/route.ts`: accepts and returns metrics, stores recent 500 in memory, writes dev logs.
- `api/routes/route.ts`: returns route list for dashboard filters.
- `dashboard/page.tsx`: dashboard route.
- `dashboard/VitalsDashboard.tsx`: client dashboard UI.

## Rules

- Treat Web Vitals as field data. It shows where users feel slowness, not the full root cause.
- Keep POST payloads small and privacy-safe. Do not include user IDs, tokens, raw URLs with secrets, or PII.
- In production, replace memory storage with DB/log infrastructure before relying on historical trends.
- Use p75 or poor ratio for decisions, not isolated single events.
- Pair RUM with Lighthouse/DevTools when recommending code-level fixes.
