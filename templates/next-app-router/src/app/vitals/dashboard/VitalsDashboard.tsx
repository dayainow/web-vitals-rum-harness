"use client";

import { useEffect, useMemo, useState } from "react";

type WebVitalsRecord = {
  name: "LCP" | "INP" | "CLS" | "TTFB";
  value: number;
  id: string;
  delta: number;
  rating: "good" | "needs-improvement" | "poor";
  navigationType?: string;
  path: string;
  deviceType: "desktop" | "mobile";
  createdAt: string;
  analysis: {
    possibleCauses: string[];
    recommendations: string[];
  };
};

type RoutesResponse = {
  routes: string[];
};

type VitalsResponse = {
  items: WebVitalsRecord[];
  total: number;
};

const metricOrder = ["LCP", "INP", "CLS", "TTFB"] as const;
const ratingClassName = {
  good: "text-emerald-700 bg-emerald-50 border-emerald-200",
  "needs-improvement": "text-amber-700 bg-amber-50 border-amber-200",
  poor: "text-red-700 bg-red-50 border-red-200",
};

function formatMetricValue(record: WebVitalsRecord) {
  if (record.name === "CLS") {
    return record.value.toFixed(3);
  }

  return `${Math.round(record.value)}ms`;
}

export default function VitalsDashboard() {
  const [items, setItems] = useState<WebVitalsRecord[]>([]);
  const [routes, setRoutes] = useState<string[]>([]);
  const [pathFilter, setPathFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set("path", pathFilter);
    params.set("deviceType", deviceFilter);
    params.set("rating", ratingFilter);
    return params.toString();
  }, [pathFilter, deviceFilter, ratingFilter]);

  async function fetchVitals() {
    setIsLoading(true);
    try {
      const response = await fetch(`/vitals/api?${queryString}`, { cache: "no-store" });
      const data = (await response.json()) as VitalsResponse;
      setItems(data.items || []);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetch("/vitals/api/routes", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: RoutesResponse) => setRoutes(data.routes || []))
      .catch(() => setRoutes([]));
  }, []);

  useEffect(() => {
    void fetchVitals();
  }, [queryString]);

  const metricCounts = metricOrder.map((metricName) => ({
    name: metricName,
    count: items.filter((item) => item.name === metricName).length,
    poor: items.filter((item) => item.name === metricName && item.rating === "poor").length,
  }));

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 text-neutral-950">
      <header className="mb-8">
        <p className="text-sm font-medium text-neutral-500">Real User Monitoring</p>
        <h1 className="text-3xl font-bold tracking-normal">Web Vitals Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
          사용자 브라우저에서 수집한 LCP, INP, CLS, TTFB를 페이지와 기기 타입별로 확인합니다.
        </p>
      </header>

      <section className="mb-6 grid gap-3 md:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm">
          Page
          <select className="rounded-md border px-3 py-2" value={pathFilter} onChange={(event) => setPathFilter(event.target.value)}>
            <option value="all">All pages</option>
            {routes.map((route) => (
              <option key={route} value={route}>
                {route}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Device
          <select className="rounded-md border px-3 py-2" value={deviceFilter} onChange={(event) => setDeviceFilter(event.target.value)}>
            <option value="all">All devices</option>
            <option value="desktop">desktop</option>
            <option value="mobile">mobile</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Rating
          <select className="rounded-md border px-3 py-2" value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}>
            <option value="all">All ratings</option>
            <option value="good">good</option>
            <option value="needs-improvement">needs-improvement</option>
            <option value="poor">poor</option>
          </select>
        </label>

        <div className="flex items-end">
          <button className="h-10 rounded-md bg-neutral-950 px-4 text-sm font-medium text-white" onClick={() => void fetchVitals()}>
            {isLoading ? "Loading..." : "조회"}
          </button>
        </div>
      </section>

      <section className="mb-6 grid gap-3 md:grid-cols-4">
        {metricCounts.map((metric) => (
          <div key={metric.name} className="rounded-lg border p-4">
            <div className="text-sm text-neutral-500">{metric.name}</div>
            <div className="mt-1 text-2xl font-semibold">{metric.count}</div>
            <div className="text-xs text-red-600">poor {metric.poor}</div>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-lg border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Path</th>
              <th className="px-4 py-3">Device</th>
              <th className="px-4 py-3">Metric</th>
              <th className="px-4 py-3">Value</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Analysis</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-neutral-500" colSpan={7}>
                  아직 수집된 Web Vitals 데이터가 없습니다.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={`${item.id}-${item.createdAt}`} className="border-t align-top">
                  <td className="px-4 py-3 text-neutral-500">{new Date(item.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3">{item.path}</td>
                  <td className="px-4 py-3">{item.deviceType}</td>
                  <td className="px-4 py-3 font-medium">{item.name}</td>
                  <td className="px-4 py-3">{formatMetricValue(item)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2 py-1 text-xs ${ratingClassName[item.rating]}`}>{item.rating}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {item.analysis.possibleCauses.length === 0 ? (
                      <span className="text-neutral-400">-</span>
                    ) : (
                      <div className="space-y-1">
                        <div>Causes: {item.analysis.possibleCauses.join(", ")}</div>
                        <div>Fixes: {item.analysis.recommendations.join(", ")}</div>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
