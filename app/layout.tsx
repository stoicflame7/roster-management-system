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
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        <TooltipProvider>
          <RosterProvider>{children}</RosterProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
