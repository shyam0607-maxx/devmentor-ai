import type { Metadata } from "next";
import { Geist_Mono, Manrope, Marcellus } from "next/font/google";
import "./globals.css";

const marcellus = Marcellus({ variable: "--font-marcellus", weight: "400", subsets: ["latin"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DevMentor AI",
  description: "Learn data structures, algorithms and full-stack development by watching them run.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${marcellus.variable} ${manrope.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
