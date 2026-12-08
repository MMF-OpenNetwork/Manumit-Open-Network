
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
      } catch {}
    }

    return new NextResponse("Authentication required.", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Admin", charset="UTF-8"',
      },
    });
  }

  // Allow the maintenance page itself
  if (pathname === "/maintenance") {
    return NextResponse.next();
  }

  // Block API requests
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { message: "Website under maintenance." },
      { status: 503 }
    );
  }

  // Send all visitors to maintenance
  return NextResponse.rewrite(
    new URL("/maintenance", request.url)
  );
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
