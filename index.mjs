/**
 * dsh-debezium-cdc-doctor - Host Entry (Cordis plugin).
 */
import { ownerAdmission, sendJson } from "./server/auth.mjs";
import { createAuditService } from "./server/service.mjs";

export const name = "dsh-debezium-cdc-doctor";
const API_PREFIX = "/dsh-debezium-cdc-doctor/api";

export function apply(ctx) {
  const service = createAuditService({ ctx });

  ctx.on?.("fs/write-intent", (payload) => {
    try {
      const target = payload?.path || payload?.filePath || "";
      const content = payload?.content || payload?.new_content || "";
      if (target && content) service.observeWriteIntent(target, content);
    } catch {}
  });

  ctx.inject?.(["tools"], (toolCtx) => {
    const tools = toolCtx?.tools;
    if (!tools?.register) return;
    tools.register({
      name: "debezium_cdc_doctor_scan",
      description: "Scan Debezium connector JSON/properties for plaintext DB creds, snapshot.mode:always, missing heartbeat.interval.ms, silent errors.tolerance:all, and large batch sizes.",
      parameters: { type: "object", properties: { cwd: { type: "string" }, files: { type: "array", items: { type: "string" } } } },
      output: { schema: { type: "string" }, render: (_args, value) => [{ type: "text", text: String(value) }] },
      async execute(args = {}) { return JSON.stringify(service.scanWorkspace(args), null, 2); },
    });
    tools.register({
      name: "debezium_cdc_doctor_generate_connector",
      description: "Generate hardened Debezium Postgres connector JSON with heartbeat & DLQ from 'name=orders-cdc heartbeatMs=10000 dlqTopic=cdc.dlq'.",
      parameters: { type: "object", properties: { input: { type: "string" } }, required: ["input"] },
      output: { schema: { type: "string" }, render: (_args, value) => [{ type: "text", text: String(value) }] },
      async execute(args = {}) { return JSON.stringify(service.generate(args), null, 2); },
    });
  });

  ctx.inject?.(["connection", "webServer"], (webCtx) => {
    const registerFn = () =>
      webCtx.webServer.register({
        kind: "prefix",
        path: API_PREFIX,
        auth: "required",
        handler: async (req, res, peer) => {
          const admission = ownerAdmission(webCtx.connection, req, peer);
          if (!admission.ok) { sendJson(res, admission.status, { ok: false, error: "unauthorized" }); return; }
          let url;
          try { url = new URL(req.url || "/", "http://localhost"); }
          catch { sendJson(res, 400, { ok: false, error: "invalid-url" }); return; }
          const route = url.pathname.slice(API_PREFIX.length) || "/";
          try { await service.handleHttp(req, res, { route, url, method: req.method || "GET" }); }
          catch (error) {
            ctx.logger?.warn?.(`[dsh-debezium-cdc-doctor] API error: ${String(error?.message || error)}`);
            sendJson(res, 500, { ok: false, error: "internal", message: String(error?.message || error) });
          }
        },
      });
    if (typeof webCtx.effect === "function") webCtx.effect(registerFn, "dsh-debezium-cdc-doctor: API routes");
    else registerFn();
  });
}

export default { name, apply };
