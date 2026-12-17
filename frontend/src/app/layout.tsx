import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "MagangHub Tracker",
  description: "Cari lowongan MagangHub, bandingkan kuota, dan pantau lamaran magang Anda.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <div className="flex flex-col md:flex-row min-h-screen bg-slate-950 text-slate-100 font-sans antialiased">
          <Sidebar />
          <main className="flex-1 ml-0 md:ml-[260px] p-4 sm:p-6 lg:p-8 min-h-screen min-w-0 flex flex-col justify-start">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
