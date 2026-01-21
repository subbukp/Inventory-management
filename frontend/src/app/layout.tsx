import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from '@/contexts/AuthContext';

export const metadata: Metadata = {
  title: "Inventory Management System",
  description: "Modern inventory management with real-time tracking",
};

// ✅ Force dynamic rendering - disable static generation
export const dynamic = 'force-dynamic';
export const dynamicParams = true;
export const revalidate = 0;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-slate-50">
      <body suppressHydrationWarning={true} className="bg-slate-50 text-gray-900">
        <AuthProvider>
          <div className="bg-slate-50 min-h-screen">
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}