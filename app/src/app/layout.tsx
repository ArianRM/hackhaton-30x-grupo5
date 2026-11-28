import type { Metadata } from "next";
import Shell from "@/components/Shell";
import "./globals.css";
import "./glass-interface.css";
import "./kinetic-details.css";
import "./performance-layout.css";
import "./truffle-chat.css";
import "./sales-navigation.css";

export const metadata: Metadata = {
  title: "Mycelium · Ventas",
  description: "Mycelium Ventas: la memoria compartida del equipo comercial. Rescatar, retomar y preparar, con la fuente de cada dato.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
