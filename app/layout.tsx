import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kreovio.ai — Turn your ideas into videos",
  description:
    "A creative workspace for planning original videos from scripts. Video rendering integrations are coming next."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
