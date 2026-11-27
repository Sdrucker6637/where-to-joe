import { NextResponse } from "next/server";
import { searchText } from "@/lib/server/places";
import { CDN_CACHE, errorResponse, num } from "@/lib/server/respond";
import { BRAND } from "@/lib/brand";

/** Resolves an address, landmark, business, neighborhood or city into
 *  candidate starting locations. */
export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const results = await searchText({
      query: (sp.get("q") || "").slice(0, 200),
      lat: num(sp.get("lat")) ?? BRAND.defaultLocation.lat,
      lng: num(sp.get("lng")) ?? BRAND.defaultLocation.lng,
      radiusMeters: 50000,
      kind: "any",
    });
    return NextResponse.json({ results }, { headers: CDN_CACHE });
  } catch (e) {
    return errorResponse(e);
  }
}

export const dynamic = "force-dynamic";
