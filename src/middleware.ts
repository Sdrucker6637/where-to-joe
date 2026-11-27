import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";

// Per-IP caps on routes that call metered Google APIs (pattern reused from
// the bar app). Photo requests are cheap per call but numerous, so they get
// a higher ceiling.
const ROUTE_LIMITS = [
  { prefix: "/api/places/photo", limit: 120, windowMs: 60_000 },
  { prefix: "/api/places", limit: 30, windowMs: 60_000 },
  { prefix: "/api/geocode", limit: 20, windowMs: 60_000 },
];
const DEFAULT_LIMIT = { limit: 60, windowMs: 60_000 };

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const matched = ROUTE_LIMITS.find((r) => pathname.startsWith(r.prefix));
  const { limit, windowMs } = matched || DEFAULT_LIMIT;
  const result = checkRateLimit(`${matched?.prefix ?? pathname}:${clientIp(req)}`, limit, windowMs);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Too many requests — please slow down and try again shortly.", code: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
    );
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
