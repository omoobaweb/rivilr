import type { Metadata } from "next";
import "./globals.css";
import "./phase2.css";
import "./phase2-extra.css";
import "./phase4.css";
import "./phase7.css";

export const metadata: Metadata = {
  title: "RIVILR — Data intelligence, made clear",
  description: "Create, collect, analyse and visualise data with RIVILR.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
