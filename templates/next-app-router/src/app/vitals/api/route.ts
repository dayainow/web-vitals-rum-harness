import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { isKnownAppRoute } from "../lib/app-routes";

type WebVitalName = "LCP" | "INP" | "CLS" | "TTFB";
type Rating = "good" | "needs-improvement" | "poor";
type DeviceType = "desktop" | "mobile";

type WebVitalsPayload = {
  name: WebVitalName;
  value: number;
  id: string;
  delta: number;
  rating: Rating;
  navigationType?: string;
  path: string;
  deviceType: DeviceType;
};

type WebVitalsRecord = WebVitalsPayload & {
  createdAt: string;
  analysis: {
    possibleCauses: string[];
    recommendations: string[];
  };
};

const MAX_RECORDS = 500;
const records: WebVitalsRecord[] = [];

function isWebVitalName(value: unknown): value is WebVitalName {
  return value === "LCP" || value === "INP" || value === "CLS" || value === "TTFB";
}

function isRating(value: unknown): value is Rating {
  return value === "good" || value === "needs-improvement" || value === "poor";
}

function isDeviceType(value: unknown): value is DeviceType {
  return value === "desktop" || value === "mobile";
}

function sanitizePath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/")) {
    return "/";
  }

  return value.split("#")[0] || "/";
}

function pathToLogFolder(pathname: string) {
  const cleanPath = pathname.split("?")[0] || "/";

  if (cleanPath === "/") {
    return "_root";
  }

  return cleanPath.replace(/^\/+|\/+$/g, "").replace(/[^\w.-]+/g, "-") || "_root";
}

function getAnalysis(metric: WebVitalsPayload): WebVitalsRecord["analysis"] {
  if (metric.rating === "good") {
    return { possibleCauses: [], recommendations: [] };
  }

  const analysisMap: Record<WebVitalName, WebVitalsRecord["analysis"]> = {
    LCP: {
      possibleCauses: ["Large hero image", "Late LCP resource discovery", "Slow server response", "Render-blocking resources"],
      recommendations: ["Optimize and prioritize the LCP image", "Use correct next/image sizes", "Preconnect critical origins", "Validate with Lighthouse"],
    },
    INP: {
      possibleCauses: ["Long JavaScript tasks", "Heavy hydration", "Expensive event handlers", "Large client bundle"],
      recommendations: ["Split heavy components", "Defer non-critical scripts", "Move expensive work off interaction path", "Profile with Performance panel"],
    },
    CLS: {
      possibleCauses: ["Unsized images or embeds", "Late popup/banner insertion", "Font swap", "Dynamic content above viewport"],
      recommendations: ["Reserve stable dimensions", "Stabilize popup/banner layout", "Use font-display and metric overrides", "Check layout-shift culprits in Lighthouse"],
    },
    TTFB: {
      possibleCauses: ["Slow server rendering", "Uncached data fetch", "Cold start", "Slow upstream API"],
      recommendations: ["Cache server data", "Parallelize fetches", "Use CDN/edge caching where possible", "Inspect server logs"],
    },
  };

  return analysisMap[metric.name];
}

function toRecord(payload: unknown): WebVitalsRecord | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Record<string, unknown>;
  const pathname = sanitizePath(data.path);

  if (
    !isWebVitalName(data.name) ||
    typeof data.value !== "number" ||
    typeof data.id !== "string" ||
    typeof data.delta !== "number" ||
    !isRating(data.rating) ||
    !isDeviceType(data.deviceType)
  ) {
    return null;
  }

  if (!isKnownAppRoute(pathname)) {
    return null;
  }

  const metric: WebVitalsPayload = {
    name: data.name,
    value: data.value,
    id: data.id,
    delta: data.delta,
    rating: data.rating,
    navigationType: typeof data.navigationType === "string" ? data.navigationType : undefined,
    path: pathname,
    deviceType: data.deviceType,
  };

  return {
    ...metric,
    createdAt: new Date().toISOString(),
    analysis: getAnalysis(metric),
  };
}

function appendRecord(record: WebVitalsRecord) {
  records.unshift(record);
  records.splice(MAX_RECORDS);
}

function writeDevLog(record: WebVitalsRecord) {
  if (process.env.NODE_ENV === "production") {
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const logDir = path.join(process.cwd(), "src", "web-vital-logs", pathToLogFolder(record.path));
  const logFile = path.join(logDir, `${today}.ndjson`);

  fs.mkdirSync(logDir, { recursive: true });
  fs.appendFileSync(logFile, `${JSON.stringify(record)}\n`, "utf8");
}

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);
  const record = toRecord(payload);

  if (!record) {
    return NextResponse.json({ ok: false, error: "Invalid Web Vitals payload" }, { status: 400 });
  }

  appendRecord(record);
  writeDevLog(record);

  return NextResponse.json({ ok: true });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const pathFilter = searchParams.get("path");
  const deviceType = searchParams.get("deviceType");
  const rating = searchParams.get("rating");

  const filtered = records.filter((record) => {
    if (pathFilter && pathFilter !== "all" && record.path !== pathFilter) {
      return false;
    }
    if (deviceType && deviceType !== "all" && record.deviceType !== deviceType) {
      return false;
    }
    if (rating && rating !== "all" && record.rating !== rating) {
      return false;
    }
    return true;
  });

  return NextResponse.json({ items: filtered.slice(0, MAX_RECORDS), total: filtered.length });
}
