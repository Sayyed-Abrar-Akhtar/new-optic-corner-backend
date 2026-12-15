import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "New Optic Corner - Admin Control Desk",
  description: "Administrative console for managing frames, products, and prescriptions.",
  robots: { index: false, follow: false, noarchive: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-900 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
