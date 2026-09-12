import type { Metadata } from "next";
import "./globals.css";

import Sidebar from "@/components/sidebar";
import Topbar from "@/components/topbar";

export const metadata: Metadata = {
  title: "IntelliDoc AI",
  description: "AI-powered document intelligence workspace",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-white">
        <Sidebar />

        <main className="min-h-screen lg:pl-72">
          <Topbar />

          {children}
        </main>
      </body>
    </html>
  );
}