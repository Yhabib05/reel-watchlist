import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Reel — Your cinematic journal", description: "A personal archive for everything you watch." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
