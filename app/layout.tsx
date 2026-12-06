import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { BrandHome } from "@/components/BrandHome";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "Never Sleep — Global economic activity",
  description: "A spatial interface for accepted global business events and AI product releases. Illustrative examples are labelled when live data is unavailable.",
  applicationName: "Never Sleep",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#eaf2fb",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${inter.variable} ${plusJakartaSans.variable}`}><body><BrandHome />{children}</body></html>;
}
