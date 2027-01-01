const ALLOWED_FIELDS = new Set(["requestId", "method", "route", "status", "durationMs", "code", "dependency", "outcome"]);
const SECRET_KEYS = /token|secret|password|authorization|cookie|email|answer|payload|body|query|connection|string|url/i;
const SECRET_VALUE = /(?:Bearer\s+)[A-Za-z0-9._~+\/-]+=*|(?:postgres(?:ql)?:\/\/)[^\s"'<>]+/gi;

function safeString(value, max = 160) {
  return String(value).replace(SECRET_VALUE, "[REDACTED]").replace(/[\r\n\t]/g, " ").slice(0, max);
}

export function sanitizeRoute(route) {
  return safeString(String(route || "/").split("?")[0]
    .replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, "/[id]")
    .replace(/\/[A-Za-z0-9_-]{24,}/g, "/[id]"), 180);
}

export function buildLogRecord(level, event, fields = {}, now = new Date()) {
  const record = { timestamp: now.toISOString(), level, event: safeString(event, 80) };
  for (const [key, value] of Object.entries(fields)) {
    if (!ALLOWED_FIELDS.has(key) || SECRET_KEYS.test(key) || value === undefined || value === null) continue;
    if (key === "status" || key === "durationMs") {
      const number = Number(value);
      if (Number.isFinite(number)) record[key] = Math.max(0, Math.min(number, 86400000));
    } else if (key === "route") record.route = sanitizeRoute(value);
    else record[key] = safeString(value, key === "requestId" ? 80 : 120);
  }
  return record;
}

export function logEvent(level, event, fields = {}) {
  const record = buildLogRecord(level, event, fields);
  const output = JSON.stringify(record);
  if (level === "error") console.error(output);
  else if (level === "warn") console.warn(output);
  else console.info(output);
  return record;
}
