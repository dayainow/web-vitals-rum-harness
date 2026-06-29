"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { initWebVitals, resetWebVitalsForRoute } from "./lib/web-vitals";

export default function WebVitalsInitializer() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    initWebVitals();
  }, []);

  useEffect(() => {
    resetWebVitalsForRoute(pathname || "/", searchParams?.toString() || "");
  }, [pathname, searchParams]);

  return null;
}
