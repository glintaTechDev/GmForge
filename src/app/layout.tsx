import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/Navigation";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { RequestProvider } from "@/contexts/RequestContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GMForge - WoW Server Management",
  description: "Full-stack administration dashboard and AI-powered toolkit for managing World of Warcraft vanilla private servers",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white`}>
        <ThemeProvider>
          <RequestProvider>
            <div className="min-h-screen grid grid-cols-[260px_1fr]">
              <Navigation />
              <main className="p-8 bg-gray-50 overflow-auto">
                <div className="max-w-7xl mx-auto">
                  {children}
                </div>
              </main>
            </div>
          </RequestProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
