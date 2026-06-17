"use client";

import { useOnlineStatus } from "@/lib/resilience";
import { WifiOff } from "lucide-react";

export default function ConnectionIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] bg-gray-800 text-white py-2 px-4 text-center text-xs font-semibold flex items-center justify-center gap-2 animate-in slide-in-from-top duration-300">
      <WifiOff className="w-3.5 h-3.5" />
      Mode Offline — Data tersimpan lokal, akan sinkron saat koneksi kembali
    </div>
  );
}
