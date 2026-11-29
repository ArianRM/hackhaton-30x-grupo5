import type { Metadata } from "next";
import Shell from "@/components/Shell";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";
import "./glass-interface.css";
import "./kinetic-details.css";
import "./performance-layout.css";
import "./truffle-chat.css";
import "./sales-navigation.css";
import "./particle-welcome.css";
import "./onboarding-studio.css";
import "./onboarding-console.css";
import "./clients-home.css";
import "./tour-clarity.css";
import "./workspace-profile.css";
import "./client-experience.css";
import "./map-neumorphism.css";
import "./chat-welcome-fit.css";
import "./pitch-demo.css";
import "./truffle-voice.css";

export const metadata: Metadata = {
  title: "Mycelium · Ventas",
  description: "Mycelium Ventas: la memoria compartida del equipo comercial. Briefing de cliente, seguimiento de compromisos y reactivación de cuentas, con la fuente de cada dato.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full">
        <ThemeProvider><Shell>{children}</Shell></ThemeProvider>
      </body>
    </html>
  );
}
