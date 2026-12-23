/**
 * dsh-debezium-cdc-doctor — Browser UI (Apple HIG Debezium CDC Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-debezium-cdc-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-debezium-cdc-doctor-panel";
    const SIDE_ID = "dsh-debezium-cdc-doctor-side";
    const API_BASE = "/dsh-debezium-cdc-doctor/api";
    const STYLE_ID = "dsh-debezium-cdc-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Debezium CDC",
        "subtitle": "Plaintext Creds · snapshot:always · No Heartbeat WAL · Silent Drop · Huge Batch",
        "auditTab": "CDC Risks",
        "guardTab": "Connector JSON Gen",
        "hits": "CDC Risks",
        "scanBtn": "Audit CDC Config",
        "genBtn": "Generate Safe Connector",
        "noScan": "Click Audit CDC Config to prevent idle replication slots filling Postgres WAL disks.",
        "cleanMsg": "Debezium connectors externalize secrets, emit heartbeats, and route errors to DLQs."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Debezium CDC 数据同步诊断",
        "subtitle": "明文库凭证 · 每次全量快照 · 缺心跳爆 WAL · 静默丢错误行 · 批处理过大",
        "auditTab": "CDC 隐患",
        "guardTab": "安全连接器生成",
        "hits": "CDC 风险",
        "scanBtn": "审计 CDC 配置",
        "genBtn": "生成稳健连接器 JSON",
        "noScan": "点击「审计 CDC 配置」，防止冷表无变更时 Postgres WAL 日志撑爆主库磁盘。",
        "cleanMsg": "外置密钥引用、心跳推进 WAL、initial 快照与死信主题均已配置！"
      }
    };

    const CSS = `
.dz-root { --dz-bg:#f5f5f7; --dz-surface:#ffffff; --dz-glass:rgba(255,255,255,0.78); --dz-fill:rgba(118,118,128,0.12); --dz-border:rgba(60,60,67,0.12); --dz-text:#1d1d1f; --dz-text-2:rgba(29,29,31,0.68); --dz-blue:#0071e3; --dz-green:#248a3d; --dz-red:#d70015; --dz-red-tint:rgba(255,59,48,0.14); --dz-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --dz-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--dz-font); color:var(--dz-text); background:var(--dz-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .dz-root,[data-theme="dark"] .dz-root,[data-color-mode="dark"] .dz-root { --dz-bg:#000000; --dz-surface:#1c1c1e; --dz-glass:rgba(28,28,30,0.78); --dz-fill:rgba(118,118,128,0.24); --dz-border:rgba(255,255,255,0.12); --dz-text:#f5f5f7; --dz-text-2:rgba(245,245,247,0.70); --dz-blue:#0a84ff; --dz-green:#30d158; --dz-red:#ff453a; --dz-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .dz-root { --dz-bg:#000000; --dz-surface:#1c1c1e; --dz-glass:rgba(28,28,30,0.78); --dz-fill:rgba(118,118,128,0.24); --dz-border:rgba(255,255,255,0.12); --dz-text:#f5f5f7; --dz-text-2:rgba(245,245,247,0.70); --dz-blue:#0a84ff; --dz-green:#30d158; --dz-red:#ff453a; --dz-red-tint:rgba(255,69,58,0.18); } }
.dz-num { font-variant-numeric:tabular-nums; }
.dz-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--dz-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--dz-border); flex-wrap:wrap; }
.dz-seg { display:inline-flex; padding:2px; gap:2px; background:var(--dz-fill); border-radius:10px; }
.dz-seg button { border:0; background:transparent; color:var(--dz-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.dz-seg button[aria-selected="true"] { background:var(--dz-surface); color:var(--dz-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.dz-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--dz-fill); color:var(--dz-text); }
.dz-btn-primary { background:var(--dz-blue); color:#fff; }
.dz-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.dz-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.dz-card { background:var(--dz-surface); border:1px solid var(--dz-border); border-radius:14px; padding:13px 15px; }
.dz-kpi-label { font-size:11px; color:var(--dz-text-2); font-weight:500; }
.dz-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.dz-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--dz-border); background:var(--dz-fill); cursor:pointer; }
.dz-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.dz-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--dz-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--dz-text); font-family:var(--dz-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 8L10 8M10 8L14 16M14 16L20 16M17 13L20 16L17 19" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "dz-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("name=orders-cdc heartbeatMs=10000 dlqTopic=cdc.dlq");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "dz-root" },
        h("div", { className: "dz-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--dz-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "dz-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "dz-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "dz-btn dz-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "dz-body" },
          h("div", { className: "dz-bento dz-num" },
            h("div", { className: "dz-card" }, h("div", { className: "dz-kpi-label" }, t.filesScanned), h("div", { className: "dz-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "dz-card" }, h("div", { className: "dz-kpi-label" }, t.hits), h("div", { className: "dz-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--dz-red)" : "var(--dz-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "dz-card" }, h("div", { className: "dz-kpi-label" }, t.critical), h("div", { className: "dz-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--dz-red)" : "var(--dz-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "dz-card" }, h("div", { className: "dz-kpi-label" }, t.liveAlerts), h("div", { className: "dz-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "dz-card", style: { color: "var(--dz-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "dz-card", style: { color: "var(--dz-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "dz-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--dz-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "dz-badge", style: { background: "var(--dz-red-tint)", color: "var(--dz-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--dz-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--dz-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "dz-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "dz-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "dz-btn dz-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--dz-mono)", fontSize: 11.5, background: "var(--dz-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "dz-pill dz-num", onClick, title: "Open Debezium CDC" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `CDC · ${c} risks` : "CDC · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 257, label: () => "Debezium CDC" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Debezium CDC",
          guide: [{ id: "dzguide", order: 247, title: () => "Debezium CDC", description: () => "Debezium & Kafka Connect WAL, Secret & DLQ Auditor" }],
        }), "dsh-debezium-cdc-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-debezium-cdc-doctor-hdr", order: 229 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
