import { pathToFileURL } from "node:url";

const DEFAULT_ENDPOINTS = ["/api/health/live", "/api/health/ready"];
const PRODUCTION_HOSTS = new Set(["rivilr.vercel.app"]);

export function validateLoadTestTarget(rawUrl, allowedHosts = []) {
  if (!rawUrl) throw new Error("Set RIVILR_LOAD_TEST_BASE_URL to a dedicated staging or local test URL.");
  let url;
  try { url = new URL(rawUrl); } catch { throw new Error("RIVILR_LOAD_TEST_BASE_URL must be a valid absolute URL."); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS targets are supported.");
  if (url.username || url.password) throw new Error("Do not embed credentials in the target URL.");
  if (url.search || url.hash) throw new Error("The target URL must not include a query string or fragment.");
  const host = url.hostname.toLowerCase();
  if (PRODUCTION_HOSTS.has(host) || host === "rivilr.vercel.app") throw new Error("Load tests against the RIVILR production hostname are blocked.");
  const explicitAllow = allowedHosts.map((item) => item.trim().toLowerCase()).filter(Boolean).includes(host);
  const safeLocal = host === "localhost" || host === "127.0.0.1" || host === "::1";
  const labelledNonProduction = /(^|[.-])(staging|stage|preview|test|testing|qa)([.-]|$)/.test(host);
  if (!safeLocal && !labelledNonProduction && !explicitAllow) {
    throw new Error("Target is not recognisably non-production. Use a staging/test hostname or explicitly list its exact host in RIVILR_LOAD_TEST_ALLOWED_HOSTS.");
  }
  return url;
}

export function percentile(values, percentileValue) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.max(0, Math.ceil((percentileValue / 100) * sorted.length) - 1);
  return Number(sorted[index].toFixed(2));
}

export async function runHealthLoad({ baseUrl, allowedHosts = [], iterations = 20, concurrency = 2, timeoutMs = 5000, fetchImpl = fetch }) {
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 10000) throw new Error("iterations must be an integer from 1 to 10000.");
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 25) throw new Error("concurrency must be an integer from 1 to 25.");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 250 || timeoutMs > 30000) throw new Error("timeoutMs must be an integer from 250 to 30000.");
  const origin = validateLoadTestTarget(baseUrl instanceof URL ? baseUrl.href : baseUrl, allowedHosts);
  const results = [];
  for (const endpoint of DEFAULT_ENDPOINTS) {
    const samples = [];
    let next = 0;
    async function worker() {
      while (true) {
        const current = next++;
        if (current >= iterations) return;
        const started = performance.now();
        try {
          const response = await fetchImpl(new URL(endpoint, origin), {
            method: "GET",
            cache: "no-store",
            signal: AbortSignal.timeout(timeoutMs),
            headers: { "Accept": "application/json", "User-Agent": "RIVILR-staging-load-check/1.0" }
          });
          const durationMs = performance.now() - started;
          samples.push({ durationMs, status: response.status, ok: response.ok });
          if (response.body) await response.body.cancel().catch(() => {});
        } catch (error) {
          samples.push({ durationMs: performance.now() - started, status: null, ok: false, error: error?.name === "TimeoutError" ? "timeout" : "network_error" });
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, iterations) }, () => worker()));
    const durations = samples.map((sample) => sample.durationMs);
    const failures = samples.filter((sample) => !sample.ok).length;
    results.push({
      endpoint,
      requests: samples.length,
      failures,
      errorRatePercent: Number(((failures / samples.length) * 100).toFixed(2)),
      p50Ms: percentile(durations, 50),
      p95Ms: percentile(durations, 95),
      maxMs: Number(Math.max(...durations).toFixed(2)),
      statusCounts: samples.reduce((counts, sample) => {
        const key = sample.status === null ? sample.error : String(sample.status);
        counts[key] = (counts[key] ?? 0) + 1;
        return counts;
      }, {})
    });
  }
  return { service: "rivilr", target: origin.origin, mode: "read-only-health-smoke", iterationsPerEndpoint: iterations, concurrency, timeoutMs, results };
}

async function main() {
  const allowedHosts = (process.env.RIVILR_LOAD_TEST_ALLOWED_HOSTS ?? "").split(",");
  const target = validateLoadTestTarget(process.env.RIVILR_LOAD_TEST_BASE_URL, allowedHosts);
  const report = await runHealthLoad({
    baseUrl: target,
    iterations: Number(process.env.RIVILR_LOAD_TEST_ITERATIONS ?? 20),
    concurrency: Number(process.env.RIVILR_LOAD_TEST_CONCURRENCY ?? 2),
    timeoutMs: Number(process.env.RIVILR_LOAD_TEST_TIMEOUT_MS ?? 5000)
  });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (report.results.some((result) => result.failures > 0)) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { process.stderr.write(`Load test aborted: ${error.message}\n`); process.exitCode = 1; });
}
