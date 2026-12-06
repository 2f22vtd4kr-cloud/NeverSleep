import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { BrandHome } from "@/components/BrandHome";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "Never Sleep — Global economic activity",
  description: "A spatial interface for exploring global business activity. Current events are static illustrative fixtures.",
  applicationName: "Never Sleep",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f1f2f3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${inter.variable} ${plusJakartaSans.variable}`}><body><BrandHome />{children}</body></html>;
}
