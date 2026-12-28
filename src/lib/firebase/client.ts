"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirebaseWebConfig } from "./config";

export function getFirebaseAuth() {
  const config = getFirebaseWebConfig();
  if (!config) throw new Error("Firebase is not configured. Add the public Firebase web app settings.");
  const app = getApps().length ? getApp() : initializeApp(config);
  return getAuth(app);
}