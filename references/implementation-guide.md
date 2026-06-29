# Implementation Guide

## Good Thresholds

| Metric | Good | Needs improvement | Poor |
| --- | ---: | ---: | ---: |
| LCP | <= 2500ms | <= 4000ms | > 4000ms |
| INP | <= 200ms | <= 500ms | > 500ms |
| CLS | <= 0.1 | <= 0.25 | > 0.25 |
| TTFB | <= 800ms | <= 1800ms | > 1800ms |

## Payload Contract

```ts
type WebVitalsPayload = {
  name: "LCP" | "INP" | "CLS" | "TTFB";
  value: number;
  id: string;
  delta: number;
  rating: "good" | "needs-improvement" | "poor";
  navigationType?: string;
  path: string;
  deviceType: "desktop" | "mobile";
};
```

## Development Log Policy

- Write NDJSON only in development.
- Store logs under `src/web-vital-logs/{route}/{YYYY-MM-DD}.ndjson`.
- Do not commit logs.
- Keep each line as one complete JSON event.

## Production Storage Policy

The template stores only the latest 500 metrics in memory. For production, replace this with:

- relational database for dashboard queries,
- BigQuery/ClickHouse for large-scale analytics,
- queue or log drain for burst tolerance,
- aggregation jobs for p75/p90/poor ratio.

## Analysis Policy

- Keep `analysis` empty for `good`.
- Populate `analysis.possibleCauses` and `analysis.recommendations` for `needs-improvement` and `poor`.
- Use analysis as first-pass guidance only. Validate root causes with Lighthouse, Performance panel, server logs, or bundle analyzer.
