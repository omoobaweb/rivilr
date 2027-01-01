import test from "node:test";
import assert from "node:assert/strict";
import { validateLoadTestTarget, percentile, runHealthLoad } from "../scripts/load/health-smoke.mjs";

test("load-test target rejects production and unsafe URLs", () => {
  assert.throws(() => validateLoadTestTarget("https://rivilr.vercel.app"), /production/);
  assert.throws(() => validateLoadTestTarget("https://example.com"), /non-production/);
  assert.throws(() => validateLoadTestTarget("https://user:pass@staging.rivilr.example"), /credentials/);
  assert.throws(() => validateLoadTestTarget("ftp://staging.rivilr.example"), /HTTP and HTTPS/);
});

test("load-test target accepts localhost, labelled staging and exact allowlist", () => {
  assert.equal(validateLoadTestTarget("http://localhost:3000").hostname, "localhost");
  assert.equal(validateLoadTestTarget("https://staging.rivilr.example").hostname, "staging.rivilr.example");
  assert.equal(validateLoadTestTarget("https://rivilr.example", ["rivilr.example"]).hostname, "rivilr.example");
});

test("percentile returns nearest-rank values and handles empty samples", () => {
  assert.equal(percentile([9, 1, 5, 3], 50), 3);
  assert.equal(percentile([9, 1, 5, 3], 95), 9);
  assert.equal(percentile([], 95), null);
});

test("health load runner is read-only and reports latency and status counts", async () => {
  const requested = [];
  const report = await runHealthLoad({
    baseUrl: "http://localhost:3000",
    iterations: 3,
    concurrency: 2,
    fetchImpl: async (url, options) => {
      requested.push({ path: new URL(url).pathname, method: options.method });
      return new Response(null, { status: 200 });
    }
  });
  assert.equal(report.results.length, 2);
  assert.ok(report.results.every((item) => item.requests === 3 && item.failures === 0 && item.p95Ms >= 0));
  assert.equal(requested.length, 6);
  assert.ok(requested.every((item) => item.method === "GET"));
  assert.deepEqual(new Set(requested.map((item) => item.path)), new Set(["/api/health/live", "/api/health/ready"]));
});

test("health load runner also blocks production when passed a URL object", async () => {\n  await assert.rejects(() => runHealthLoad({ baseUrl: new URL("https://rivilr.vercel.app") }), /production/);\n});\n\ntest("health load runner validates bounded workload settings", async () => {
  await assert.rejects(() => runHealthLoad({ baseUrl: "http://localhost", iterations: 10001 }), /iterations/);
  await assert.rejects(() => runHealthLoad({ baseUrl: "http://localhost", concurrency: 26 }), /concurrency/);
});
