import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

// Body text in Inter, headings and amounts in Plus Jakarta Sans (design system v1.0).
const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const heading = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cuádralo",
  description: "Cobra con CoDi y amarra cada pago con su factura.",
};

export const viewport: Viewport = {
  // Mobile browser chrome blends with the paper background.
  themeColor: "#eef2f7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-MX"
      className={`${sans.variable} ${heading.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
