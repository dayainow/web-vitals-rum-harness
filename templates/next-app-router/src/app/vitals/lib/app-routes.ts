import fs from "node:fs";
import path from "node:path";

const APP_DIR = path.join(process.cwd(), "src", "app");
const ROUTE_FILE_NAMES = new Set(["page.tsx", "page.ts", "page.jsx", "page.js"]);
const IGNORED_SEGMENTS = new Set(["api", "vitals"]);

function isRouteFile(fileName: string) {
  return ROUTE_FILE_NAMES.has(fileName);
}

function normalizeSegment(segment: string) {
  if (segment.startsWith("(") && segment.endsWith(")")) {
    return "";
  }

  if (segment.startsWith("@")) {
    return "";
  }

  if (segment.startsWith("[[...") && segment.endsWith("]]")) {
    return "*";
  }

  if (segment.startsWith("[...") && segment.endsWith("]")) {
    return "*";
  }

  if (segment.startsWith("[") && segment.endsWith("]")) {
    return `:${segment.slice(1, -1)}`;
  }

  return segment;
}

function walkRoutes(dir: string, segments: string[] = [], routes: Set<string> = new Set()) {
  if (!fs.existsSync(dir)) {
    return routes;
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  if (entries.some((entry) => entry.isFile() && isRouteFile(entry.name))) {
    const routePath = `/${segments.filter(Boolean).join("/")}` || "/";
    routes.add(routePath);
  }

  for (const entry of entries) {
    if (!entry.isDirectory() || IGNORED_SEGMENTS.has(entry.name)) {
      continue;
    }

    const nextSegment = normalizeSegment(entry.name);
    walkRoutes(path.join(dir, entry.name), [...segments, nextSegment], routes);
  }

  return routes;
}

export function getAppRoutes() {
  return Array.from(walkRoutes(APP_DIR)).sort((a, b) => a.localeCompare(b));
}

export function isKnownAppRoute(pathname: string) {
  const routes = getAppRoutes();
  const normalizedPath = pathname.split("?")[0] || "/";

  return routes.some((route) => {
    if (route === normalizedPath) {
      return true;
    }

    const routePattern = route
      .replace(/:[^/]+/g, "[^/]+")
      .replace(/\*/g, ".*");

    return new RegExp(`^${routePattern}$`).test(normalizedPath);
  });
}
