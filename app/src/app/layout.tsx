import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import Shell from "@/components/Shell";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mycelium · Ventas",
  description: "Mycelium Ventas: la memoria compartida del equipo comercial. Briefing de cliente, seguimiento de compromisos y reactivación de cuentas, con la fuente de cada dato.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
