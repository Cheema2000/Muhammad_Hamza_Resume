import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Muhammad Hamza — Software Engineer | Ask my resume",
  description:
    "Interactive resume of Muhammad Hamza, software engineer (Applied AI, Python, iOS). Ask questions and get answers grounded in his real experience.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
