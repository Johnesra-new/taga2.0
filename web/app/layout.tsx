import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import SplashScreen from "@/components/SplashScreen";
import { ToastProvider } from "@/components/ToastProvider";
import ErrorBoundary from "@/components/ErrorBoundary";
import ConnectionIndicator from "@/components/ConnectionIndicator";
import Script from "next/script";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const poppins = Poppins({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Taniga - Platform B2B Agri-Tech",
  description: "Marketplace Komoditas Pertanian dengan IoT Tracking",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${inter.variable} ${poppins.variable} font-sans antialiased bg-gray-50 text-gray-900 min-h-full flex flex-col`}>
        <SplashScreen />
        <AuthProvider>
          <ToastProvider>
            <ErrorBoundary>
              <ConnectionIndicator />
              {children}
            </ErrorBoundary>
          </ToastProvider>
        </AuthProvider>
        {/* Load Midtrans Snap Script conditionally for sandbox or production */}
        <Script 
          src={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.startsWith("SB-") ? "https://app.sandbox.midtrans.com/snap/snap.js" : "https://app.midtrans.com/snap/snap.js"} 
          data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY} 
          strategy="beforeInteractive"
        />
      </body>
    </html>
  );
}
