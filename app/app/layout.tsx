import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chat IA Local",
  description: "Chat com agente local via Ollama e LangChain",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
