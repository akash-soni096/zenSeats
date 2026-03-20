import type { Metadata } from "next";
import { Inter } from "next/font/google"; 
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from "@/components/AuthProvider"; 
import TimeGuard from "@/components/TimeGuard"; // ⚡ 1. IMPORT TIMEGUARD

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Scholar Canvas",
  description: "Library & Study Hall Management",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode; }>) {
  return (
    <html lang="en">
      {/* Changed to flex-col to allow the banner to sit neatly at the top */}
      <body className={`${inter.className} antialiased flex flex-col min-h-screen bg-[#F8FAFC]`}>
        
        {/* ⚡ 2. MOUNT THE BANNER AT THE ABSOLUTE TOP ⚡ */}
        <TimeGuard />

        {/* Wrap the rest of the app in a flex row */}
        <div className="flex flex-1 overflow-hidden">
          <AuthProvider>
            <Sidebar />
            
            <main className="flex-1 overflow-y-auto">
              <div className="p-8 max-w-7xl mx-auto">
                {children}
              </div>
            </main>
          </AuthProvider>
        </div>
        
        <Toaster 
          position="bottom-right"
          toastOptions={{
            style: { background: '#334155', color: '#fff', fontWeight: '600', borderRadius: '12px' },
            success: { iconTheme: { primary: '#10B981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#EF4444', secondary: '#fff' } },
          }} 
        />
        
      </body>
    </html>
  );
}