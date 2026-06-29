import { NextResponse } from "next/server";
import { getAppRoutes } from "../../lib/app-routes";

export async function GET() {
  return NextResponse.json({ routes: getAppRoutes() });
}
