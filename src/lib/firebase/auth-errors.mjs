const AUTH_ERROR_MESSAGES = {
  "auth/invalid-credential": "The email or password is incorrect, or this account uses a different sign-in method. Check your details or use password reset.",
  "auth/invalid-login-credentials": "The email or password is incorrect. Check your details or reset your password.",
  "auth/wrong-password": "The password is incorrect. Try again or reset your password.",
  "auth/user-not-found": "No account was found for this email address. Check the address or create an account.",
  "auth/invalid-email": "The email address is not valid. Check the spelling and try again.",
  "auth/user-disabled": "This account has been disabled. Contact the RIVILR administrator.",
  "auth/too-many-requests": "Too many unsuccessful attempts. Wait a while before trying again.",
  "auth/network-request-failed": "Firebase could not be reached. Check your internet connection, then try again.",
  "auth/operation-not-allowed": "Email and password sign-in is disabled for this Firebase project. Enable the Email/Password provider in Firebase Authentication settings.",
  "auth/weak-password": "The password is too weak. Use at least 8 characters and choose a stronger password.",
  "auth/email-already-in-use": "An account already exists with this email address. Sign in instead or reset its password.",
  "auth/unauthorized-domain": "This website domain is not authorised in Firebase Authentication. Add the current hostname under Authentication settings → Authorized domains.",
  "auth/invalid-api-key": "Firebase rejected the configured web API key. Check that the public Firebase settings belong to the intended Firebase project.",
  "auth/app-not-authorized": "This app is not authorised to use the Firebase project. Check the Firebase app configuration and API key restrictions.",
  "auth/expired-action-code": "This password reset or verification link has expired. Request a new link.",
  "auth/invalid-action-code": "This password reset or verification link is invalid or has already been used. Request a new link.",
  "auth/requires-recent-login": "For security, sign in again before repeating this action."
};

export function formatFirebaseAuthError(cause) {
  const error = cause && typeof cause === "object" ? cause : {};
  const code = typeof error.code === "string" ? error.code : "";
  const rawMessage = typeof error.message === "string" ? error.message.replace(/^Firebase: /, "").replace(/ \\(auth\\/[\\w-]+\\)\\.?$/, "") : "";
  const friendly = AUTH_ERROR_MESSAGES[code];
  if (friendly) return code ? `${friendly} (Firebase error: ${code})` : friendly;
  if (rawMessage && code) return `${rawMessage} (Firebase error: ${code})`;
  if (rawMessage) return rawMessage;
  return "Authentication failed for an unknown reason. Please try again. If it continues, contact support and share the browser console error.";
}
