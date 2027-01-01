const AUTH_ERROR_MESSAGES: Record<string, string> = {
  "auth/invalid-email": "The email address is not valid. Check it and try again.",
  "auth/user-not-found": "No RIVILR account was found with this email address. Check the address or create an account.",
  "auth/wrong-password": "The password is incorrect. Try again or use Forgot password to reset it.",
  "auth/invalid-credential": "The email or password is incorrect, or the sign-in details are no longer valid. Check both fields or reset your password.",
  "auth/user-disabled": "This account has been disabled. Contact the RIVILR support team for help.",
  "auth/too-many-requests": "Sign-in is temporarily blocked after too many attempts. Wait a few minutes before trying again.",
  "auth/network-request-failed": "RIVILR could not reach Firebase Authentication. Check your internet connection and try again.",
  "auth/operation-not-allowed": "Email and password sign-in is disabled for this Firebase project. Enable the Email/Password provider in Firebase Authentication.",
  "auth/invalid-api-key": "Firebase rejected the configured API key. Check the public Firebase web configuration in Vercel.",
  "auth/app-not-authorized": "This domain or app is not authorised by the Firebase project. Check Firebase authorised domains and project configuration.",
  "auth/email-already-in-use": "An account already exists with this email address. Sign in instead or reset its password.",
  "auth/weak-password": "Choose a stronger password with at least 8 characters.",
  "auth/requires-recent-login": "For security, sign out and sign in again before repeating this action.",
  "auth/account-exists-with-different-credential": "An account already exists with this email using a different sign-in method. Sign in with that method first.",
  "auth/credential-already-in-use": "These sign-in details are already linked to another account. Try signing in to that account.",
  "auth/popup-closed-by-user": "The sign-in window was closed before authentication completed.",
  "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups for RIVILR and try again.",
};

export function formatFirebaseAuthError(cause: unknown): string {
  if (typeof cause === "object" && cause !== null && "code" in cause) {
    const code = String((cause as { code?: unknown }).code ?? "");
    if (code.startsWith("auth/")) {
      const detail = AUTH_ERROR_MESSAGES[code] ?? "Firebase Authentication could not complete the request. Check the details and try again.";
      return `${detail} (Firebase error: ${code})`;
    }
  }

  if (cause instanceof Error && cause.message.trim()) return cause.message;
  return "Sign-in could not be completed because of an unexpected error. Please try again.";
}
