"use client";

import { useEffect, useState } from "react";
import { Leaf } from "lucide-react";

export default function SplashScreen() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const hasSeenSplash = sessionStorage.getItem("hasSeenSplash");
    
    if (hasSeenSplash) {
      setShow(false);
      return;
    }

    const timer = setTimeout(() => {
      setShow(false);
      sessionStorage.setItem("hasSeenSplash", "true");
    }, 2800);

    return () => clearTimeout(timer);
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-[#0F2E1E] via-[#14532D] to-[#047857] flex flex-col items-center justify-center animate-out fade-out duration-1000 delay-[2200ms] fill-mode-forwards">
      {/* Decorative Blur Spheres */}
      <div className="absolute -top-10 -left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl"></div>
      <div className="absolute -bottom-10 -right-10 w-72 h-72 bg-taniga-mint/10 rounded-full blur-3xl"></div>

      <div className="relative flex flex-col items-center animate-in zoom-in-95 duration-1000">
        <div className="flex flex-col items-center gap-6">
          {/* Glowing rotating container */}
          <div className="w-20 h-20 bg-gradient-to-tr from-emerald-400 to-teal-500 text-white rounded-[24px] flex items-center justify-center shadow-[0_0_50px_rgba(16,185,129,0.4)] border border-emerald-300/20 relative group overflow-hidden">
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <Leaf className="w-10 h-10 animate-[spin_6s_linear_infinite] drop-shadow-[0_2px_8px_rgba(0,0,0,0.15)] text-white" />
          </div>
          
          <div className="text-center space-y-2">
            <h1 className="text-5xl font-black font-poppins text-transparent bg-clip-text bg-gradient-to-r from-white via-emerald-100 to-white tracking-wider drop-shadow-md">
              Taniga
            </h1>
            <div className="h-0.5 w-16 bg-gradient-to-r from-transparent via-emerald-400 to-transparent mx-auto rounded-full"></div>
            <p className="text-emerald-300/80 text-xs font-semibold tracking-widest uppercase mt-3">
              Kesegaran Tani & Logistik IoT
            </p>
          </div>
        </div>

        {/* Shimmer loading indicator at bottom */}
        <div className="absolute bottom-[-100px] w-48 h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="w-1/3 h-full bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full animate-[shimmer_1.5s_infinite_linear]"></div>
        </div>
      </div>
    </div>
  );
}
