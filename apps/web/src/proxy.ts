import createIntlMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import { publicEnv } from "@/lib/env";
import { buildCsp, createNonce } from "@/lib/security/csp";
import { refreshSession } from "@/lib/supabase/proxy-session";

const intl = createIntlMiddleware(routing);

/** Toglie il prefisso di lingua: "/en/area" -> { locale: "en", path: "/area" }. */
function splitLocale(pathname: string): { prefix: string; path: string } {
  const [, first, ...rest] = pathname.split("/");
  if (first && (routing.locales as readonly string[]).includes(first) && first !== routing.defaultLocale) {
    return { prefix: `/${first}`, path: `/${rest.join("/")}`.replace(/\/$/, "") || "/" };
  }
  return { prefix: "", path: pathname.replace(/\/$/, "") || "/" };
}

function redirectWithCookies(url: URL, from: NextResponse, csp: string): NextResponse {
  const res = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) res.cookies.set(cookie);
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export default async function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === "development",
    supabaseUrl: publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    // In locale il sito gira in http: niente upgrade a https.
    upgradeInsecure: process.env.NODE_ENV === "production" && process.env.UNFOLD_ENV !== "local",
  });

  // Next legge la CSP dalla richiesta per applicare il nonce ai suoi script.
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const req = new NextRequest(request, { headers });

  const response = intl(req);
  response.headers.set("Content-Security-Policy", csp);
  if (response.headers.get("location")) return response; // redirect di lingua

  const claims = await refreshSession(req, response);
  const { prefix, path } = splitLocale(request.nextUrl.pathname);
  const isArea = path === "/area" || path.startsWith("/area/");
  const isAdmin = path === "/admin" || path.startsWith("/admin/");
  const isAdminVerify = path === "/admin/verifica";

  if ((isArea || isAdmin) && !claims) {
    const url = new URL(`${prefix}/accedi`, request.url);
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return redirectWithCookies(url, response, csp);
  }
  // Il backoffice richiede la verifica in due passaggi. Il ruolo lo controllano le pagine.
  if (isAdmin && !isAdminVerify && claims?.aal !== "aal2") {
    return redirectWithCookies(new URL(`${prefix}/admin/verifica`, request.url), response, csp);
  }
  return response;
}

export const config = {
  // Anche i prefetch passano di qui: servono la lingua (riscrittura di next-intl) e i controlli di accesso.
  matcher: ["/((?!api|frame|_next/static|_next/image|_vercel|favicon.ico|.*\\..*).*)"],
};
