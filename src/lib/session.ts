import { NextRequest } from "next/server";

export interface SessionUser {
  id: number;
  username: string;
}

export function getSessionUser(req: NextRequest): SessionUser | null {
  const cookie = req.cookies.get("session");
  if (!cookie?.value) return null;

  try {
    const parsed = JSON.parse(cookie.value);
    if (typeof parsed?.id !== "number" || typeof parsed?.username !== "string") {
      return null;
    }
    return { id: parsed.id, username: parsed.username };
  } catch {
    return null;
  }
}
