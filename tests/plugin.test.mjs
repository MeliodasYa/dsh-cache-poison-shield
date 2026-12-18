import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches unkeyed header poisoning, auth+public cache, missing Vary, .css deception & MD5 ETag", () => {
  const dirty = `
app.get("/account/*", (req, res) => {
  const host = req.headers["x-forwarded-host"];
  const lang = req.headers["accept-language"];
  const user = req.cookies.sid;
  res.setHeader("Cache-Control", "public, s-maxage=600");
  res.setHeader("ETag", crypto.createHash("md5").update("ok").digest("hex"));
  res.json({ host, lang, user });
});
`;
  const rules = new Set(scanText(dirty, "src/cdn.ts").map((f) => f.ruleId));
  for (const r of [
    "CACHE_WILDCARD_ROUTE_DECEPTION_SINK",
    "CACHE_POISON_UNKEYED_HEADER_REFLECTED",
    "CACHE_MISSING_VARY_ON_NEGOTIATED_HEADER",
    "CACHE_DECEPTION_AUTH_WITH_PUBLIC_MAXAGE",
    "CACHE_UNQUOTED_OR_MD5_ETAG",
  ]) {
    assert.ok(rules.has(r), r);
  }
});

test("Cache policy forces no-store on auth & deception paths and computes strong quoted ETag", async () => {
  assert.equal(generate({ input: "publicMaxAge=0" }).ok, false);
  const res = generate({ input: "publicMaxAge=300 vary=Accept-Encoding,Accept-Language" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.code, "cache-policy.mjs").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.code));
  const hdrs1 = {};
  assert.equal(mod.applySafePublicCache({ url: "/catalog", headers: {} }, { setHeader: (k, v) => { hdrs1[k] = v; } }), "public");
  assert.equal(hdrs1.Vary, "Accept-Encoding, Accept-Language");

  const hdrs2 = {};
  assert.equal(mod.applySafePublicCache({ url: "/account/x.css", headers: { cookie: "sid=1" } }, { setHeader: (k, v) => { hdrs2[k] = v; } }), "private");
  assert.match(hdrs2["Cache-Control"], /no-store/);
  assert.match(mod.computeStrongEtag("hello"), /^"[A-Za-z0-9_-]{27}"$/);
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-cache-poison-shield/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-cache-poison-shield/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
