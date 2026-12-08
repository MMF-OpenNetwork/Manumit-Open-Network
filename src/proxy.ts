
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminUsername || !adminPassword) {
    return new NextResponse("Admin access is not configured.", {
      status: 503,
    });
  }

  const authHeader = request.headers.get("authorization");

  if (authHeader?.startsWith("Basic ")) {
    try {
      const decoded = atob(authHeader.slice(6));
      const separatorIndex = decoded.indexOf(":");

      if (separatorIndex !== -1) {
        const username = decoded.slice(0, separatorIndex);
        const password = decoded.slice(separatorIndex + 1);

        if (
          username === adminUsername &&
          password === adminPassword
        ) {
          return NextResponse.next();
        }
      }
    } catch {
      // Invalid Basic Auth credentials.
    }
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Admin", charset="UTF-8"',
    },
  });
}

export const config = {
  matcher: "/admin/:path*",
};
