"use client";

import { onCLS, onINP, onLCP, onTTFB, type Metric } from "web-vitals";

type WebVitalName = "LCP" | "INP" | "CLS" | "TTFB";
type DeviceType = "desktop" | "mobile";

type WebVitalsPayload = {
  name: WebVitalName;
  value: number;
  id: string;
  delta: number;
  rating: "good" | "needs-improvement" | "poor";
  navigationType?: string;
  path: string;
  deviceType: DeviceType;
};

declare global {
  interface Window {
    __webVitalsRumInitialized?: boolean;
    __webVitalsRumPath?: string;
  }
}

function getCurrentPath() {
  if (typeof window === "undefined") {
    return "/";
  }

  return window.__webVitalsRumPath || window.location.pathname || "/";
}

function getDeviceType(): DeviceType {
  if (typeof window === "undefined") {
    return "desktop";
  }

  return window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
}

function toPayload(metric: Metric): WebVitalsPayload | null {
  if (!["LCP", "INP", "CLS", "TTFB"].includes(metric.name)) {
    return null;
  }

  return {
    name: metric.name as WebVitalName,
    value: metric.value,
    id: metric.id,
    delta: metric.delta,
    rating: metric.rating,
    navigationType: metric.navigationType,
    path: getCurrentPath(),
    deviceType: getDeviceType(),
  };
}

async function sendMetric(metric: Metric) {
  const payload = toPayload(metric);
  if (!payload) {
    return;
  }

  if (process.env.NODE_ENV !== "production") {
    console.info("[web-vitals]", payload);
  }

  const body = JSON.stringify(payload);

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      const queued = navigator.sendBeacon("/vitals/api", blob);
      if (queued) {
        return;
      }
    }

    await fetch("/vitals/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[web-vitals] 전송 실패", error);
    }
  }
}

export function resetWebVitalsForRoute(pathname: string, queryString = "") {
  const nextPath = queryString ? `${pathname}?${queryString}` : pathname;
  window.__webVitalsRumPath = nextPath || "/";
}

export function initWebVitals() {
  if (typeof window === "undefined" || window.__webVitalsRumInitialized) {
    return;
  }

  window.__webVitalsRumInitialized = true;
  window.__webVitalsRumPath = window.location.pathname || "/";

  onLCP(sendMetric, { reportAllChanges: false });
  onINP(sendMetric, { reportAllChanges: false });
  onCLS(sendMetric, { reportAllChanges: false });
  onTTFB(sendMetric);
}
