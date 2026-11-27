import { NextResponse } from "next/server";
import { placeDetails } from "@/lib/server/places";
import { CDN_CACHE, errorResponse } from "@/lib/server/respond";

export async function GET(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get("id") || "";
    return NextResponse.json({ place: await placeDetails(id) }, { headers: CDN_CACHE });
  } catch (e) {
    return errorResponse(e);
  }
}

export const dynamic = "force-dynamic";
