import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Noto_Sans_Khmer, Plus_Jakarta_Sans } from "next/font/google";
import { AppProvider } from "@/components/AppProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const notoKhmer = Noto_Sans_Khmer({
  subsets: ["khmer"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-khmer",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ThanuXLiza Modern Clothes",
  description: "Modern everyday apparel — Telegram Mini App store for Cambodia",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#faf8f5",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="km" className={`${plusJakarta.variable} ${notoKhmer.variable}`}>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
