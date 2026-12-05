import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chat with PDF",
  description: "Upload PDF documents and ask questions using AI.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}