import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("password auth displays Firebase error codes instead of stripping them", async () => {
  const form = await readFile(new URL("../src/components/auth-form.tsx", import.meta.url), "utf8");
  const helper = await readFile(new URL("../src/lib/firebase/auth-errors.ts", import.meta.url), "utf8");
  assert.match(form, /formatFirebaseAuthError\(cause\)/);
  assert.match(helper, /auth\/invalid-credential/);
  assert.match(helper, /auth\/wrong-password/);
  assert.match(helper, /Firebase error:/);
  assert.doesNotMatch(form, /replace\(.*auth\\\//);
});

test("Firebase auth error guidance covers common password and configuration failures", async () => {
  const helper = await readFile(new URL("../src/lib/firebase/auth-errors.ts", import.meta.url), "utf8");
  for (const code of ["auth/invalid-email", "auth/user-not-found", "auth/user-disabled", "auth/too-many-requests", "auth/network-request-failed", "auth/operation-not-allowed", "auth/invalid-api-key", "auth/app-not-authorized", "auth/email-already-in-use", "auth/weak-password"]) {
    assert.ok(helper.includes(code), "missing guidance for " + code);
  }
});
