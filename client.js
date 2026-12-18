/**
 * dsh-cache-poison-shield — Browser UI (Apple HIG Cache Poison Shield Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-cache-poison-shield",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-cache-poison-shield-panel";
    const SIDE_ID = "dsh-cache-poison-shield-side";
    const API_BASE = "/dsh-cache-poison-shield/api";
    const STYLE_ID = "dsh-cache-poison-shield-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Cache Poison Shield",
        "subtitle": "Unkeyed Header · Public Auth Cache · Missing Vary · .css Deception · Weak ETag",
        "auditTab": "CDN & Cache Risks",
        "guardTab": "Cache Policy Gen",
        "hits": "Cache Risks",
        "scanBtn": "Audit HTTP Cache",
        "genBtn": "Generate Safe Policy",
        "noScan": "Click Audit HTTP Cache to catch CDN poisoning via unkeyed headers and .css account deception.",
        "cleanMsg": "Cache headers isolate authenticated traffic, enforce Vary, and block deception paths."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Cache Poison Shield 缓存投毒盾",
        "subtitle": "未入键代理头 · 认证页公共缓存 · 漏配 Vary 头 · .css 路径欺骗 · 弱/MD5 ETag",
        "auditTab": "缓存投毒风险",
        "guardTab": "安全缓存生成",
        "hits": "缓存风险",
        "scanBtn": "审计 HTTP 缓存",
        "genBtn": "生成安全缓存策略",
        "noScan": "点击「审计 HTTP 缓存」，抓出 CDN 投毒回显恶意脚本和 /account/x.css 泄露隐私漏洞。",
        "cleanMsg": "公共缓存与鉴权响应严格隔离，Vary、强 ETag 与路径欺骗检查已完整生效！"
      }
    };

    const CSS = `
.cp-root { --cp-bg:#f5f5f7; --cp-surface:#ffffff; --cp-glass:rgba(255,255,255,0.78); --cp-fill:rgba(118,118,128,0.12); --cp-border:rgba(60,60,67,0.12); --cp-text:#1d1d1f; --cp-text-2:rgba(29,29,31,0.68); --cp-blue:#0071e3; --cp-green:#248a3d; --cp-red:#d70015; --cp-red-tint:rgba(255,59,48,0.14); --cp-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --cp-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--cp-font); color:var(--cp-text); background:var(--cp-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .cp-root,[data-theme="dark"] .cp-root,[data-color-mode="dark"] .cp-root { --cp-bg:#000000; --cp-surface:#1c1c1e; --cp-glass:rgba(28,28,30,0.78); --cp-fill:rgba(118,118,128,0.24); --cp-border:rgba(255,255,255,0.12); --cp-text:#f5f5f7; --cp-text-2:rgba(245,245,247,0.70); --cp-blue:#0a84ff; --cp-green:#30d158; --cp-red:#ff453a; --cp-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .cp-root { --cp-bg:#000000; --cp-surface:#1c1c1e; --cp-glass:rgba(28,28,30,0.78); --cp-fill:rgba(118,118,128,0.24); --cp-border:rgba(255,255,255,0.12); --cp-text:#f5f5f7; --cp-text-2:rgba(245,245,247,0.70); --cp-blue:#0a84ff; --cp-green:#30d158; --cp-red:#ff453a; --cp-red-tint:rgba(255,69,58,0.18); } }
.cp-num { font-variant-numeric:tabular-nums; }
.cp-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--cp-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--cp-border); flex-wrap:wrap; }
.cp-seg { display:inline-flex; padding:2px; gap:2px; background:var(--cp-fill); border-radius:10px; }
.cp-seg button { border:0; background:transparent; color:var(--cp-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.cp-seg button[aria-selected="true"] { background:var(--cp-surface); color:var(--cp-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.cp-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--cp-fill); color:var(--cp-text); }
.cp-btn-primary { background:var(--cp-blue); color:#fff; }
.cp-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.cp-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.cp-card { background:var(--cp-surface); border:1px solid var(--cp-border); border-radius:14px; padding:13px 15px; }
.cp-kpi-label { font-size:11px; color:var(--cp-text-2); font-weight:500; }
.cp-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.cp-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--cp-border); background:var(--cp-fill); cursor:pointer; }
.cp-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.cp-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--cp-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--cp-text); font-family:var(--cp-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 7L12 3L20 7L12 11L4 7M4 12L12 16L20 12M4 17L12 21L20 17" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "cp-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("publicMaxAge=300 vary=Accept-Encoding,Accept-Language");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "cp-root" },
        h("div", { className: "cp-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--cp-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "cp-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "cp-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "cp-btn cp-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "cp-body" },
          h("div", { className: "cp-bento cp-num" },
            h("div", { className: "cp-card" }, h("div", { className: "cp-kpi-label" }, t.filesScanned), h("div", { className: "cp-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "cp-card" }, h("div", { className: "cp-kpi-label" }, t.hits), h("div", { className: "cp-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--cp-red)" : "var(--cp-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "cp-card" }, h("div", { className: "cp-kpi-label" }, t.critical), h("div", { className: "cp-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--cp-red)" : "var(--cp-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "cp-card" }, h("div", { className: "cp-kpi-label" }, t.liveAlerts), h("div", { className: "cp-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "cp-card", style: { color: "var(--cp-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "cp-card", style: { color: "var(--cp-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "cp-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--cp-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "cp-badge", style: { background: "var(--cp-red-tint)", color: "var(--cp-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--cp-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--cp-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "cp-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "cp-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "cp-btn cp-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--cp-mono)", fontSize: 11.5, background: "var(--cp-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "cp-pill cp-num", onClick, title: "Open Cache Poison Shield" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `CDN · ${c} risks` : "CDN · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 105, label: () => "Cache Poison Shield" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Cache Poison Shield",
          guide: [{ id: "cpguide", order: 95, title: () => "Cache Poison Shield", description: () => "Web Cache Poisoning & Deception Auditor" }],
        }), "dsh-cache-poison-shield: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-cache-poison-shield-hdr", order: 77 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
