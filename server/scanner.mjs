import path from "node:path";

const EXTS = new Set([".sql", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".py", ".json", ".yml", ".yaml", ".conf", ".cnf", ".cfg", ".sh", ".tf", ".zone", ".txt"]);
const BASENAMES = new Set(["sshd_config", "ssh_config", "wg0.conf", "memcached.conf", "my.cnf"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  if (BASENAMES.has(base)) return true;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext, fileLabel = "") {
  let src = String(text || "");
  const base = path.basename(String(fileLabel || "").toLowerCase());
  const hashComment = ext === ".py" || ext === ".yml" || ext === ".yaml" || ext === ".conf" || ext === ".cnf" || ext === ".cfg" || ext === ".sh" || ext === ".tf" || BASENAMES.has(base);
  const sqlComment = ext === ".sql";
  if (!hashComment && !sqlComment && ext !== ".zone") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => {
    if (hashComment) return line.replace(/(^|\s)#.*$/, "$1");
    if (sqlComment) return line.replace(/(^|\s)--.*$/, "$1");
    if (ext === ".zone") return line.replace(/(^|\s);.*$/, "$1");
    return line.replace(/(^|[^:"'\\])\/\/.*$/, "$1");
  });
}

export function scanText(rawText, fileLabel = "cdc/pg-connector.json") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext, fileLabel);
  const full = lines.join("\n");
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/["']database\.password["']\s*:\s*["'](?!\$\{)[^"']+["']/.test(code)) {
      push("CDC_PLAINTEXT_DB_CREDENTIAL", "CRITICAL", i, 0,
        "Storing plaintext database.password in Debezium connector JSON exposes DB credentials via Kafka Connect REST API.",
        "Reference externalized secrets via \${file:...} or \${vault:...} config providers.");
    }
    if (/["']snapshot\.mode["']\s*:\s*["']always["']/.test(code)) {
      push("CDC_SNAPSHOT_MODE_ALWAYS", "CRITICAL", i, 0,
        "snapshot.mode: 'always' re-dumps entire production tables on every connector restart.",
        "Use snapshot.mode: 'initial' or 'when_needed'.");
    }
    if (/PostgresConnector/.test(code) && !/heartbeat\.interval\.ms/.test(full)) {
      push("CDC_MISSING_HEARTBEAT_WAL_BLOAT", "HIGH", i, 0,
        "Debezium PostgresConnector omits heartbeat.interval.ms, allowing idle replication slots to fill WAL disks.",
        "Set heartbeat.interval.ms (e.g. 10000) to advance LSNs continuously.");
    }
    if (/["']errors\.tolerance["']\s*:\s*["']all["']/.test(code) && !/errors\.deadletterqueue\.topic\.name/.test(full)) {
      push("CDC_SILENT_ERROR_DROP_NO_DLQ", "HIGH", i, 0,
        "errors.tolerance: 'all' without a dead-letter queue silently discards failed CDC change events.",
        "Configure errors.deadletterqueue.topic.name or fail fast with errors.tolerance: 'none'.");
    }
    if (/["']max\.batch\.size["']\s*:\s*["']?(?:[2-9]\d{4}|\d{6,})/.test(code)) {
      push("CDC_EXCESSIVE_BATCH_SIZE_OOM", "MEDIUM", i, 0,
        "Excessively large max.batch.size (>= 20000) risks Kafka Connect worker OOM and rebalance timeouts.",
        "Keep max.batch.size near 2048..4096.");
    }
  }
  return findings;
}
