import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Patrimonio Disperso — Reliquias Argentinas en el Mundo",
  description:
    "Mapa interactivo del patrimonio cultural argentino en museos extranjeros. Explorá artefactos arqueológicos, paleontológicos y artísticos de origen argentino dispersos por el mundo.",
  openGraph: {
    title: "Patrimonio Disperso",
    description: "Reliquias argentinas en museos del mundo",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Source+Sans+3:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body min-h-screen">{children}</body>
    </html>
  );
}
