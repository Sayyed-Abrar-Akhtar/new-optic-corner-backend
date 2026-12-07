import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";

export async function GET(request: Request) {
  return NextResponse.json({ authenticated: verifyAdminRequest(request) }, {
    status: verifyAdminRequest(request) ? 200 : 401,
  });
}
