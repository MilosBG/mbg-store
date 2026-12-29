import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getPersonalAnnouncements } from "@/lib/header-announcements";

export const dynamic = "force-dynamic";
export async function GET() {
  const { userId } = await auth();
  const items = userId ? await getPersonalAnnouncements(userId) : [];
  return NextResponse.json({ items }, { headers: {
    "Cache-Control": "private, no-store, max-age=0",
    Vary: "Cookie, Authorization",
  } });
}
