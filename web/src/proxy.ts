import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE, LOCALE_HEADER } from "@/i18n/config";
import { buildCsp, createNonce } from "@/lib/security/csp";
import { readSession } from "@/lib/supabase/proxy";

// Pagine accessibili senza login, per area: l'informativa la aprono anche gli ospiti, l'approvazione gli sposi con il link dello studio.
const PUBLIC_PATHS = ["/app/accesso", "/app/informativa", "/app/approva", "/pro/accesso", "/admin/accesso"];
const PROTECTED_AREAS = ["/app", "/pro", "/admin"] as const;

function areaOf(pathname: string) {
  return PROTECTED_AREAS.find((a) => pathname === a || pathname.startsWith(`${a}/`));
}

function isPrefetch(h: Headers) {
  return h.has("next-router-prefetch") || h.has("next-router-segment-prefetch") || h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch") === true;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const nonce = createNonce();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === "development",
    connectSrc: supabaseUrl ? [supabaseUrl] : [],
    imgSrc: supabaseUrl ? [supabaseUrl] : [],
    mediaSrc: supabaseUrl ? [supabaseUrl] : [],
    frameSrc: process.env.OTP_TURNSTILE_SITEKEY && pathname.endsWith("/accesso") ? ["https://challenges.cloudflare.com"] : [],
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  // Lingua da ?lang= (docs/DECISIONI.md): vale per questa richiesta e resta nel cookie.
  // Un precaricamento (il link "EN" visto, non cliccato) non cambia la lingua: il matcher sotto
  // lo esclude già con Node, ma su Cloudflare (OpenNext) le condizioni "missing" non valgono.
  const prefetch = isPrefetch(request.headers);
  const lang = prefetch ? null : request.nextUrl.searchParams.get("lang");
  if (isLocale(lang)) requestHeaders.set(LOCALE_HEADER, lang);

  const session = await readSession(request);
  const area = areaOf(pathname);
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  let response: NextResponse;
  if (area && !isPublic && !session.userId) {
    // Non ha fatto l'accesso: alla pagina di accesso dell'area, ricordando dove voleva andare.
    const target = request.nextUrl.clone();
    target.pathname = `${area}/accesso`;
    target.search = "";
    target.searchParams.set("next", pathname + search);
    if (isLocale(lang)) target.searchParams.set("lang", lang);
    response = NextResponse.redirect(target);
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } });
  }

  response.headers.set("Content-Security-Policy", csp);
  if (isLocale(lang)) {
    response.cookies.set(LOCALE_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  // Le pagine con dati personali non vanno in cache condivise.
  if (area) response.headers.set("Cache-Control", "private, no-store");
  return session.applyTo(response);
}

export const config = {
  matcher: [
    {
      // Esclude asset statici, prefetch, file dei template (/t) e pagine
      // dell'invito in anteprima (/frame), che hanno la loro CSP.
      source: "/((?!api|frame/|t/|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
