import { NextResponse } from "next/server";
import { searchNearby } from "@/lib/server/places";
import { CDN_CACHE, errorResponse, num, requireLatLng } from "@/lib/server/respond";

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const { lat, lng } = requireLatLng(sp);
    const results = await searchNearby({ lat, lng, radiusMeters: num(sp.get("radius")) ?? 1609 });
    return NextResponse.json({ results }, { headers: CDN_CACHE });
  } catch (e) {
    return errorResponse(e);
  }
}

export const dynamic = "force-dynamic";
