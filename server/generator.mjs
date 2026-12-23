function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}
export function generate({ input = "name=orders-cdc heartbeatMs=10000 dlqTopic=cdc.dlq" } = {}) {
  const kv = parseKv(input);
  const name = kv.name || "orders-cdc";
  const heartbeatMs = Number(kv.heartbeatMs || 10000);
  const dlqTopic = kv.dlqTopic || "cdc.dlq";
  if (!/^[a-zA-Z0-9._-]+$/.test(name) || !Number.isInteger(heartbeatMs) || heartbeatMs < 1000 || heartbeatMs > 300000) {
    return { ok: false, error: "name must be safe ASCII and heartbeatMs must be 1000..300000." };
  }
  const cfg = {
    name,
    config: {
      "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
      "database.password": "\${file:/run/secrets/cdc.properties:db_pass}",
      "snapshot.mode": "initial",
      "heartbeat.interval.ms": String(heartbeatMs),
      "max.batch.size": "2048",
      "errors.tolerance": "all",
      "errors.deadletterqueue.topic.name": dlqTopic,
    },
  };
  return { ok: true, name, heartbeatMs, dlqTopic, code: JSON.stringify(cfg, null, 2) + "\n" };
}
