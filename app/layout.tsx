import { AuthProvider } from "@/lib/auth";
import { AuthGate } from "@/components/auth-gate";
import { AppShell } from "@/components/app-shell";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { RosterProvider } from "@/lib/store";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Roster Manager",
  description: "Smart roster management for multi-brand operations teams",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="en">
      <head><script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}` }} /></head>
      <body className={`${inter.className} antialiased`}>
        <TooltipProvider>
          <RosterProvider><AuthProvider><AuthGate><AppShell>{children}</AppShell></AuthGate></AuthProvider></RosterProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
