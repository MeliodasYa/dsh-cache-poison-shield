/**
 * Web cache poisoning & cache deception static scanner (zero deps).
 */
import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/cdn.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const full = lines.join("\n");
  const hasPublicCache = /Cache-Control[^\n]*(?:public|s-maxage)/i.test(full);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  const win = (a, b) => lines.slice(Math.max(0, a), Math.min(lines.length, b + 1)).join("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    // 1. CACHE_POISON_UNKEYED_HEADER_REFLECTED
    const unkeyM = /headers\s*(?:\[|\.(?:get)\s*\()\s*["'](?:x-forwarded-host|x-forwarded-scheme|x-original-url|x-rewrite-url|x-host)["']/i.exec(code);
    if (unkeyM && hasPublicCache) {
      push("CACHE_POISON_UNKEYED_HEADER_REFLECTED", "CRITICAL", i, unkeyM.index,
        "Unkeyed forwarding header (`x-forwarded-host`, `x-original-url`, `x-rewrite-url`) read in a publicly cached response enables CDN cache poisoning.",
        "Ignore unkeyed proxy override headers or enforce `Cache-Control: private, no-store`.");
    }

    // 2. CACHE_DECEPTION_AUTH_WITH_PUBLIC_MAXAGE
    const pubM = /["'][^"']*(?:\bpublic\b|\bs-maxage=)[^"']*["']/i.exec(code);
    if (pubM && /\b(?:req\.cookies|req\.session|req\.headers\.authorization|req\.user|current_user)\b/.test(win(i - 6, i + 4))) {
      push("CACHE_DECEPTION_AUTH_WITH_PUBLIC_MAXAGE", "CRITICAL", i, pubM.index,
        "Authenticated/cookie-dependent response sets `Cache-Control: public` / `s-maxage`, leaking user data via shared CDN caches.",
        "Call `setPrivateNoStoreHeaders(res)` whenever `Authorization` or session cookies are used.");
    }

    // 3. CACHE_MISSING_VARY_ON_NEGOTIATED_HEADER
    const negM = /headers\s*(?:\[|\.get\s*\()\s*["'](?:accept-language|origin|x-tenant-id)["']/i.exec(code);
    if (negM && hasPublicCache && !/\bVary\b/i.test(full)) {
      push("CACHE_MISSING_VARY_ON_NEGOTIATED_HEADER", "HIGH", i, negM.index,
        "Publicly cacheable response branches on `Accept-Language` / `Origin` / `X-Tenant-Id` without sending a matching `Vary` header.",
        "Include every negotiated header name in `Vary` (e.g. `Vary: Accept-Encoding, Accept-Language`).");
    }

    // 4. CACHE_WILDCARD_ROUTE_DECEPTION_SINK
    const wldM = /(?:app|router)\.get\s*\(\s*["'][^"']*(?:account|profile|settings|billing)\/\*["']/.exec(code);
    if (wldM) {
      push("CACHE_WILDCARD_ROUTE_DECEPTION_SINK", "HIGH", i, wldM.index,
        "Wildcard route on sensitive path (`/account/*`) can be requested as `/account/avatar.css` to trick CDNs into caching private responses.",
        "Reject static extensions on dynamic routes via `isCacheDeceptionPath()` and enforce `no-store`.");
    }

    // 5. CACHE_UNQUOTED_OR_MD5_ETAG
    const etagM = /["']ETag["'][^;\n]*createHash\s*\(\s*["']md5["']/.exec(code);
    if (etagM) {
      push("CACHE_UNQUOTED_OR_MD5_ETAG", "LOW", i, etagM.index,
        "Weak MD5 or unquoted `ETag` helper weakens cache revalidation integrity.",
        "Compute strong quoted SHA-256 ETags via `computeStrongEtag()`.");
    }
  }

  return findings;
}
