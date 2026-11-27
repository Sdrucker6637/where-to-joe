import { NextResponse } from "next/server";
import { searchText } from "@/lib/server/places";
import { CDN_CACHE, errorResponse, num, requireLatLng } from "@/lib/server/respond";

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const { lat, lng } = requireLatLng(sp);
    const results = await searchText({
      query: (sp.get("q") || "").slice(0, 200),
      lat,
      lng,
      radiusMeters: num(sp.get("radius")) ?? 8000,
      kind: "cafe",
    });
    return NextResponse.json({ results }, { headers: CDN_CACHE });
  } catch (e) {
    return errorResponse(e);
  }
}

export const dynamic = "force-dynamic";
