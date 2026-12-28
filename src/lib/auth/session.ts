import "server-only";
import { cookies } from "next/headers";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export const SESSION_COOKIE = "__session";
const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000;

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value;
  if (!sessionCookie) return null;
  try {
    const decoded = await getFirebaseAdminAuth().verifySessionCookie(sessionCookie, true);
    return { id: decoded.uid, email: decoded.email ?? "", name: decoded.name ?? "" };
  } catch {
    return null;
  }
}

export function getSessionDuration() {
  return SESSION_DURATION_MS;
}