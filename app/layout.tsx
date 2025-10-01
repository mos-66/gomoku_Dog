import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../styles/globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gomoku",
  description: "Gomoku (AI / Realtime PVP)",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // 這段小腳本會在 hydration 前執行，先把 data-theme 套上
  const themeBoot = `
    (function(){
      try {
        var t = localStorage.getItem('gomoku-theme') || 'eye';
        document.documentElement.dataset.theme = t;
      } catch (e) {}
    })();
  `;

  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
