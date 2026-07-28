import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("session");

    if (!sessionCookie) {
      return NextResponse.json({ success: false, user: null });
    }

    const user = JSON.parse(sessionCookie.value);

    return NextResponse.json({
      success: true,
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    return NextResponse.json({ success: false, user: null });
  }
}
