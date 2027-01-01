import test from "node:test";
import assert from "node:assert/strict";
import { formatFirebaseAuthError } from "../src/lib/firebase/auth-errors.mjs";

test("explains invalid email/password credentials and preserves Firebase code", () => {
  const message = formatFirebaseAuthError({ code: "auth/invalid-credential", message: "Firebase: Error (auth/invalid-credential)." });
  assert.match(message, /email or password is incorrect/i);
  assert.match(message, /auth\/invalid-credential/);
});

test("explains disabled email/password provider", () => {
  const message = formatFirebaseAuthError({ code: "auth/operation-not-allowed", message: "Firebase: Error (auth/operation-not-allowed)." });
  assert.match(message, /Email\/Password provider/i);
  assert.match(message, /auth\/operation-not-allowed/);
});

test("preserves useful server-side session errors", () => {
  const message = formatFirebaseAuthError(new Error("Your Firebase sign-in succeeded, but RIVILR could not create your workspace session (HTTP 503). Database unavailable."));
  assert.match(message, /HTTP 503/);
  assert.match(message, /Database unavailable/);
});

test("does not hide unknown Firebase error codes", () => {
  const message = formatFirebaseAuthError({ code: "auth/some-new-code", message: "Firebase: An unexpected error. (auth/some-new-code)" });
  assert.match(message, /An unexpected error/);
  assert.match(message, /auth\/some-new-code/);
});
