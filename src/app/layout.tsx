import type { Metadata, Viewport } from "next";
import { Gabarito } from "next/font/google";
import "./globals.css";
import AuthGate from "@/components/AuthGate";

const display = Gabarito({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Día a Día",
  description: "Grelez, calendario, gym y francés en un solo sitio",
  appleWebApp: { capable: true, title: "Día a Día", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#f2f6f9",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={display.variable}>
      <body>
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
