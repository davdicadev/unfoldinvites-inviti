var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// wrangler-config:config:middleware/patch-console-prefix
var prefix = "[unfold-inviti-staging]";

// ../../node_modules/wrangler/templates/middleware/middleware-patch-console-prefix.ts
["log", "debug", "info"].forEach((method) => {
  globalThis.console[method] = new Proxy(globalThis.console[method], {
    apply(target, thisArg, argumentsList) {
      return target.apply(thisArg, [prefix, ...argumentsList]);
    }
  });
});

// src/index.js
var APP_PREFIXES = /* @__PURE__ */ new Set(["app", "pro", "admin", "api", "frame", "_next", "t", "dev", "cdn-cgi", "monitoring"]);
var SLUG = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;
var LANG = /^[a-z]{2}$/;
var PUBLIC_FILE = /^(t|p|m)\/[A-Za-z0-9._/-]+$/;
var INVITE_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests"
].join("; ");
var SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Robots-Tag": "noindex, nofollow"
};
function htmlResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      ...SECURITY,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": INVITE_CSP,
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
      // Si ricontrolla a ogni apertura: dopo "Ripubblica" gli ospiti vedono subito la versione nuova.
      "Cache-Control": "no-cache"
    }
  });
}
__name(htmlResponse, "htmlResponse");
function redirect(location, status = 301) {
  return new Response(null, { status, headers: { ...SECURITY, Location: location, "Cache-Control": "no-cache" } });
}
__name(redirect, "redirect");
var NOT_FOUND_PAGE = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Invito non trovato \xB7 Unfold</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF7F2;color:#2A2622;font:16px/1.6 Montserrat,system-ui,sans-serif;text-align:center;padding:24px}h1{font:400 30px/1.2 "Playfair Display",Georgia,serif;color:#2F4237;margin:0 0 8px}</style></head><body><main><h1>Invito non trovato</h1><p>Controllate il link che avete ricevuto.<br>Invitation not found: please check your link.</p></main></body></html>`;
async function readJson(bucket, key) {
  const obj = await bucket.get(key);
  if (!obj) return null;
  try {
    return await obj.json();
  } catch {
    return null;
  }
}
__name(readJson, "readJson");
async function servePublicFile(request, env, key) {
  if (!PUBLIC_FILE.test(key) || key.includes("..") || key.endsWith("/.complete")) return null;
  const obj = await env.INVITI.get(key, { onlyIf: request.headers });
  if (!obj) return null;
  const headers = new Headers(SECURITY);
  obj.writeHttpMetadata(headers);
  headers.set("ETag", obj.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  if (!("body" in obj) || !obj.body) return new Response(null, { status: 304, headers });
  return new Response(request.method === "HEAD" ? null : obj.body, { headers });
}
__name(servePublicFile, "servePublicFile");
async function serveInvitation(env, slug, lang, search) {
  const pointer = await readJson(env.INVITI, `s/${slug}.json`);
  if (!pointer) return null;
  if (typeof pointer.redirect === "string" && SLUG.test(pointer.redirect)) {
    return redirect(`/${pointer.redirect}${lang ? `/${lang}` : ""}${search}`);
  }
  const languages = Array.isArray(pointer.languages) ? pointer.languages : ["it"];
  const main = languages[0];
  if (lang === main) return redirect(`/${slug}${search}`);
  if (lang && !languages.includes(lang)) return htmlResponse(NOT_FOUND_PAGE, 404);
  const base = `i/${pointer.invitation}/${pointer.version}/`;
  if (pointer.expiresAt && Date.parse(pointer.expiresAt) <= Date.now()) {
    const closing = await env.INVITI.get(`${base}closing.html`);
    return closing ? htmlResponse(closing.body, 410) : htmlResponse(NOT_FOUND_PAGE, 410);
  }
  const page = await env.INVITI.get(`${base}${lang ? lang : "index"}.html`);
  return page ? htmlResponse(page.body) : null;
}
__name(serveInvitation, "serveInvitation");
async function handle(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const first = parts[0] ?? "";
  const readOnly = request.method === "GET" || request.method === "HEAD";
  if (first === "_u") {
    if (!readOnly) return new Response("Metodo non consentito", { status: 405, headers: SECURITY });
    const file = await servePublicFile(request, env, parts.slice(1).join("/"));
    return file ?? new Response("Non trovato", { status: 404, headers: { ...SECURITY, "Cache-Control": "no-store" } });
  }
  const maybeInvite = readOnly && parts.length >= 1 && parts.length <= 2 && !APP_PREFIXES.has(first) && SLUG.test(first) && (parts.length === 1 || LANG.test(parts[1]));
  if (maybeInvite) {
    if (url.pathname.endsWith("/")) return redirect(`/${parts.join("/")}${url.search}`);
    const res = await serveInvitation(env, first, parts[1] ?? null, url.search);
    if (res) return res;
    if (parts.length === 2) return htmlResponse(NOT_FOUND_PAGE, 404);
  }
  return env.APP.fetch(forwarded(request, url));
}
__name(handle, "handle");
function forwarded(request, url) {
  const headers = new Headers(request.headers);
  headers.set("x-forwarded-host", url.host);
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
  return new Request(request, { headers });
}
__name(forwarded, "forwarded");
var src_default = { fetch: handle };

// ../../node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-a8QSa7/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-a8QSa7/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default,
  handle
};
//# sourceMappingURL=index.js.map
