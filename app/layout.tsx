import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#fff7ea",
};

export const metadata: Metadata = {
  title: "Agent Atelier — One Brief. A Whole Creative Crew.",
  description:
    "A LangGraph multi-agent creative studio by Tanushka Kamle. A planner, parallel creative workers and a judge turn one brief into a production-ready plan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}