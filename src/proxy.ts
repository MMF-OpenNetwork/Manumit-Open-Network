
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Keep admin login working
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const authHeader = request.headers.get("authorization");

    if (!adminUsername || !adminPassword) {
      return new NextResponse("Admin access is not configured.", {
        status: 503,
      });
    }

    if (authHeader?.startsWith("Basic ")) {
      try {
        const decoded = atob(authHeader.slice(6));
        const separatorIndex = decoded.indexOf(":");

        if (separatorIndex !== -1) {
          const username = decoded.slice(0, separatorIndex);
          const password = decoded.slice(separatorIndex + 1);

          if (username === adminUsername && password === adminPassword) {
            return NextResponse.next();
          }
        }
      } catch {
        // Invalid credentials
      }
    }

    return new NextResponse("Authentication required.", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Admin", charset="UTF-8"',
      },
    });
  }

  // Block API requests during maintenance
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { message: "Website under maintenance." },
      { status: 503 }
    );
  }

  // Pass maintenance header to the layout
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-maintenance-page", "1");

  // Allow maintenance page to load without a redirect loop
  if (pathname === "/maintenance") {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Show maintenance page for every other visitor
  return NextResponse.rewrite(
    new URL("/maintenance", request.url),
    {
      request: {
        headers: requestHeaders,
      },
    }
  );
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
