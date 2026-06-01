import type { Metadata } from "next";
import { Montserrat, Mulish } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const mulish = Mulish({
  variable: "--font-mulish",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "FDE OS — SoterAI",
  description: "SoterAI FDE Engagement Playbook — the seven-stage agency transformation method, run from one place.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${montserrat.variable} ${mulish.variable}`}>{children}</body>
    </html>
  );
}
