import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "../components/AuthContext";

function getSiteUrl(): URL {
  const rawUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    "https://careercompiler.example.com";

  const normalizedUrl =
    rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
      ? rawUrl
      : `https://${rawUrl}`;

  return new URL(normalizedUrl);
}

const siteTitle = "CareerCompiler — AI Resume Engineering Platform";
const siteDescription =
  "Upload your master PDF resume and target job description to generate tailored, ATS-friendly resume variants with AI matching and scoring.";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    type: "website",
    url: "/",
    siteName: "CareerCompiler",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 627,
        alt: "CareerCompiler — AI Resume Engineering Platform for tailored, ATS-friendly PDF resumes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
