"use client";

import { useEffect, useState } from "react";
import { Leaf, ShieldCheck, Cpu, Truck } from "lucide-react";

export default function SplashScreen() {
  const [show, setShow] = useState(true);
  const [loadingStep, setLoadingStep] = useState(0);

  const steps = [
    { text: "Menginisialisasi Taniga v2.0...", icon: Cpu },
    { text: "Mengkoneksikan Logistik Kargo IoT...", icon: Truck },
    { text: "Mengamankan Transaksi Escrow...", icon: ShieldCheck },
    { text: "Memuat Sayuran Segar...", icon: Leaf }
  ];

  useEffect(() => {
    const hasSeenSplash = sessionStorage.getItem("hasSeenSplash");
    
    if (hasSeenSplash) {
      setShow(false);
      return;
    }

    // Step text rotation
    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 600);

    const timer = setTimeout(() => {
      setShow(false);
      sessionStorage.setItem("hasSeenSplash", "true");
    }, 2800);

    return () => {
      clearInterval(stepInterval);
      clearTimeout(timer);
    };
  }, [steps.length]);

  if (!show) return null;

  const ActiveIcon = steps[loadingStep].icon;

  return (
    <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-[#021a11] via-[#064e3b] to-[#047857] flex flex-col items-center justify-center animate-out fade-out duration-1000 delay-[2200ms] fill-mode-forwards">
      {/* Decorative Glow Spheres */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-400/10 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-400/10 rounded-full blur-[120px] animate-pulse"></div>
      
      <div className="relative flex flex-col items-center animate-in zoom-in-95 duration-1000">
        <div className="flex flex-col items-center gap-8">
          {/* Outer glowing rotating circle with leaf inside */}
          <div className="w-24 h-24 bg-gradient-to-tr from-emerald-400 via-teal-400 to-emerald-300 text-white rounded-[32px] flex items-center justify-center shadow-[0_0_60px_rgba(16,185,129,0.35)] border border-emerald-300/20 relative group overflow-hidden animate-[float_4s_ease-in-out_infinite]">
            <div className="absolute inset-0 bg-white/10 opacity-100 animate-pulse"></div>
            <Leaf className="w-12 h-12 animate-[spin_8s_linear_infinite] drop-shadow-[0_4px_12px_rgba(0,0,0,0.2)] text-white" />
          </div>
          
          <div className="text-center space-y-4 px-6">
            <h1 className="text-5xl font-black font-poppins text-transparent bg-clip-text bg-gradient-to-r from-white via-emerald-100 to-white tracking-widest drop-shadow-md">
              Taniga
            </h1>
            <div className="h-0.5 w-24 bg-gradient-to-r from-transparent via-emerald-400 to-transparent mx-auto rounded-full"></div>
            
            {/* Dynamic loading text and icon */}
            <div className="flex items-center justify-center gap-2 text-emerald-300/80 text-xs font-bold tracking-widest uppercase mt-4 h-6 animate-pulse">
              <ActiveIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{steps[loadingStep].text}</span>
            </div>
          </div>
        </div>

        {/* Premium linear progress bar */}
        <div className="absolute bottom-[-100px] w-64 h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-300 rounded-full animate-[shimmer_1.5s_infinite_linear] premium-shimmer" style={{ width: '100%' }}></div>
        </div>
      </div>
    </div>
  );
}
