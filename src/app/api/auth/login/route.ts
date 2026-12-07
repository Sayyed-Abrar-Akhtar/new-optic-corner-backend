import { NextResponse } from "next/server";
import { createAdminSession, ADMIN_SESSION_COOKIE } from "@/lib/admin-auth";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json({ error: "Admin authentication is not configured." }, { status: 503 });
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const submittedUser = typeof body.username === "string" ? body.username : "";
  const submittedPassword = typeof body.password === "string" ? body.password : "";
  const userBuffer = Buffer.from(submittedUser);
  const expectedUserBuffer = Buffer.from(username);
  const passBuffer = Buffer.from(submittedPassword);
  const expectedPassBuffer = Buffer.from(password);
  const userMatches = userBuffer.length === expectedUserBuffer.length && timingSafeEqual(userBuffer, expectedUserBuffer);
  const passMatches = passBuffer.length === expectedPassBuffer.length && timingSafeEqual(passBuffer, expectedPassBuffer);

  if (!userMatches || !passMatches) {
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  const session = createAdminSession();
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: session.maxAge,
  });
  return response;
}
