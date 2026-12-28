import "server-only";
import { neon } from "@neondatabase/serverless";

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Neon DATABASE_URL is not configured.");
  return neon(url);
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}