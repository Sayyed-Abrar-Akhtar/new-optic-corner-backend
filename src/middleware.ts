import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const LOCAL_ORIGINS = new Set(["http://localhost:3000", "http://localhost:3001"]);

function allowedOrigins() {
  return new Set([
    ...LOCAL_ORIGINS,
    ...(process.env.ALLOWED_ORIGINS || process.env.ALLOWED_ORIGIN || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  ]);
}

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowed = allowedOrigins();
  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
  if ((origin && !allowed.has(origin)) || (isMutation && (!origin || !allowed.has(origin)))) {
    return new NextResponse(null, { status: 403 });
  }

  const response = request.method === "OPTIONS"
    ? new NextResponse(null, { status: 204 })
    : NextResponse.next();

  if (origin && allowed.has(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Vary", "Origin");
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
  }
  return response;
}

export const config = { matcher: "/api/:path*" };
