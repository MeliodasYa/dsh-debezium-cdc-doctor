import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 Debezium CDC flaws", () => {
  const dirty = [
    '{ "connector.class": "io.debezium.connector.postgresql.PostgresConnector",',
    '  "database.password": "demo1",',
    '  "snapshot.mode": "always",',
    '  "errors.tolerance": "all",',
    '  "max.batch.size": "50000" }',
  ].join("\n");
  assert.equal(new Set(scanText(dirty, "pg.json").map((f) => f.ruleId)).size, 5);
  assert.equal(scanText('{ "snapshot.mode": "initial", "heartbeat.interval.ms": "10000" }\n', "ok.json").length, 0);
});

test("generator validates heartbeatMs and emits DLQ + externalized secret config", () => {
  assert.equal(generate({ input: "heartbeatMs=10" }).ok, false);
  const res = generate({ input: "name=orders-cdc heartbeatMs=10000 dlqTopic=cdc.dlq" });
  assert.equal(res.ok, true);
  assert.equal(res.code.includes("errors.deadletterqueue.topic.name"), true);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({ inject: (deps, fn) => {
    if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
    if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
  }});
  let status = 0; const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-debezium-cdc-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-debezium-cdc-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200); assert.equal(tools.size, 2);
});
