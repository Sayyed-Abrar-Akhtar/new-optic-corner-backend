import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowedOrigin = process.env.ALLOWED_ORIGIN;

  // Check if origin is allowed (localhost:3000 or the production ALLOWED_ORIGIN env var)
  let isAllowed = false;
  if (origin) {
    if (origin === "http://localhost:3000" || origin === "http://localhost:3001") {
      isAllowed = true;
    } else if (allowedOrigin && origin === allowedOrigin) {
      isAllowed = true;
    }
  }

  // Define headers
  const headers = new Headers();
  if (isAllowed && origin) {
    headers.set("Access-Control-Allow-Origin", origin);
  } else {
    // Fallback or default allow for API testing via direct tools (curl, etc)
    headers.set("Access-Control-Allow-Origin", "*");
  }

  headers.set("Access-Control-Allow-Credentials", "true");
  headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");

  // Handle preflight OPTIONS requests
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers,
    });
  }

  // For other requests, pass through and append headers
  const response = NextResponse.next();
  headers.forEach((value, key) => {
    response.headers.set(key, value);
  });

  return response;
}

// Intercept all api routes
export const config = {
  matcher: "/api/:path*",
};
