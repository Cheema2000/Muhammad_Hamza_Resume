import type { Metadata } from "next";
import "./globals.css";

const title = "Muhammad Hamza — Software Engineer | Ask my resume";
const description =
  "Interactive resume of Muhammad Hamza, software engineer (Applied AI, Python, iOS). Ask questions and get answers grounded in his real experience, with sources.";

export const metadata: Metadata = {
  // Lets LinkedIn and other sites find the preview image (app/opengraph-image.png).
  metadataBase: new URL("https://muhammad-hamza-resume.vercel.app"),
  title,
  description,
  openGraph: { title, description, url: "/", siteName: "Ask Hamza", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
