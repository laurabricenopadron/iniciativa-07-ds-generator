import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = getSessionUser(req);

  if (!user) {
    return NextResponse.json({ success: false, user: null });
  }

  return NextResponse.json({ success: true, user });
}
