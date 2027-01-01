import type { Metadata, Viewport } from "next";
import "./globals.css";
import Book from "./book";
export const viewport: Viewport = { colorScheme: "dark", themeColor: "#0b1026" };
export const metadata: Metadata = {
  title: "Agent Atelier — One Brief. A Whole Creative Crew.",
  description: "A LangGraph multi-agent creative studio: a planner, four parallel specialists and a judge turn one brief into a production-ready plan.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><Book />{children}</body>
    </html>
  );
}
