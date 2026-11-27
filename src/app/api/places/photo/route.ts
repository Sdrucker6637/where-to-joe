import { NextResponse } from "next/server";
import { photoUrl } from "@/lib/server/places";
import { errorResponse, num } from "@/lib/server/respond";

export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const url = await photoUrl(sp.get("name") || "", num(sp.get("w")) ?? 640);
    return NextResponse.redirect(url, {
      status: 302,
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=21600" },
    });
  } catch (e) {
    return errorResponse(e);
  }
}

export const dynamic = "force-dynamic";
