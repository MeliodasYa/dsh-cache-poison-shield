/**
 * Zero-dependency CDN cache policy middleware, Vary guard, deception detector & strong ETag generator.
 */
function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

const UNKEYED_POISON = new Set(["x-forwarded-host", "x-original-url", "x-rewrite-url", "x-forwarded-scheme"]);

export function generate({ input = "publicMaxAge=300 vary=Accept-Encoding,Accept-Language" } = {}) {
  const kv = parseKv(input);
  const publicMaxAge = Number(kv.publicMaxAge || 300);
  const varyList = String(kv.vary || "Accept-Encoding").split(",").map((s) => s.trim()).filter(Boolean);
  if (!Number.isInteger(publicMaxAge) || publicMaxAge < 1 || publicMaxAge > 86400) {
    return { ok: false, error: "publicMaxAge must be between 1 and 86400." };
  }
  if (varyList.some((h) => UNKEYED_POISON.has(h.toLowerCase()))) {
    return { ok: false, error: "Never include untrusted forwarding override headers in Vary cache policy." };
  }

  const lines = [
    "import crypto from \"node:crypto\";",
    "",
    `export const PUBLIC_MAX_AGE = ${publicMaxAge};`,
    `export const SAFE_VARY_HEADERS = Object.freeze(${JSON.stringify(varyList)});`,
    "",
    "export function setPrivateNoStoreHeaders(res) {",
    "  res.setHeader(\"Cache-Control\", \"private, no-store, max-age=0, must-revalidate\");",
    "  res.setHeader(\"Pragma\", \"no-cache\");",
    "}",
    "",
    "export function isCacheDeceptionPath(pathname) {",
    "  return /\\.(?:css|js|png|jpg|jpeg|svg|ico|woff2|map)$/i.test(String(pathname || \"\"));",
    "}",
    "",
    "export function applySafePublicCache(req, res) {",
    "  const hasAuth = Boolean(req?.headers?.authorization || req?.headers?.cookie);",
    "  if (hasAuth || isCacheDeceptionPath(req?.url || \"\")) {",
    "    setPrivateNoStoreHeaders(res);",
    "    return \"private\";",
    "  }",
    "  res.setHeader(\"Cache-Control\", `public, max-age=${PUBLIC_MAX_AGE}, s-maxage=${PUBLIC_MAX_AGE}`);",
    "  res.setHeader(\"Vary\", SAFE_VARY_HEADERS.join(\", \"));",
    "  return \"public\";",
    "}",
    "",
    "export function computeStrongEtag(body) {",
    "  const digest = crypto.createHash(\"sha256\").update(Buffer.isBuffer(body) ? body : String(body ?? \"\")).digest(\"base64url\");",
    "  return `\"${digest.slice(0, 27)}\"`;",
    "}",
  ];
  return { ok: true, publicMaxAge, vary: varyList, code: lines.join("\n") + "\n" };
}
