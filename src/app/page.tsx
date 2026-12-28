import { redirect } from "next/navigation";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { isDatabaseConfigured } from "@/lib/neon";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!isFirebaseConfigured() || !isDatabaseConfigured()) redirect("/setup");
  const user = await getCurrentUser();
  redirect(user ? "/workspace" : "/login");
}
