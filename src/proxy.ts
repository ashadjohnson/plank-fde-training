import { NextResponse, type NextRequest } from "next/server";

import {
  isVisitorId,
  newVisitorId,
  visitorCookie,
  visitorCookieMaxAge,
} from "@/lib/visitor";

/**
 * Gives each browser a random visitor id on its first visit. The id is also
 * written onto the request, so the page rendering that first visit can read
 * it with cookies() just like later requests.
 */
export function proxy(request: NextRequest) {
  if (isVisitorId(request.cookies.get(visitorCookie)?.value)) {
    return NextResponse.next();
  }

  const id = newVisitorId();
  request.cookies.set(visitorCookie, id);
  const response = NextResponse.next({
    request: { headers: request.headers },
  });
  response.cookies.set({
    name: visitorCookie,
    value: id,
    path: "/",
    maxAge: visitorCookieMaxAge,
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
  });
  return response;
}

export const config = {
  matcher: [
    // Pages only: skip API routes, Next.js internals and files with an extension.
    "/((?!api/|_next/static|_next/image|.*\\.[\\w]+$).*)",
  ],
};
