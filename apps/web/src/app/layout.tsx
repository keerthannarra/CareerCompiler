import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerCompiler — AI Resume Engineering Platform",
  description:
    "Upload your master resume and automatically generate job-specific PDF variants using AI.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <nav className="site-nav" aria-label="Primary navigation">
          <a href="/" className="brand" aria-label="CareerCompiler home">
            <span className="brand-mark" aria-hidden="true">CC</span>
            <span>Career<span className="text-gradient">Compiler</span></span>
          </a>
          <div className="nav-links">
            <a href="/" className="nav-link">
              Upload
            </a>
            <a href="/resumes" className="nav-link">
              My Resumes
            </a>
            <a href="/docs" className="nav-link">
              Documentation
            </a>
          </div>
          </nav>
        </header>
        <main style={{ minHeight: 'calc(100vh - 80px)' }}>
          {children}
        </main>
      </body>
    </html>
  );
}
