"use client";

import { useState, useEffect } from "react";
import { ChevronRight, MapPin, Leaf, ShoppingCart, Cpu, ShieldCheck } from "lucide-react";

const tutorialSteps = [
  {
    title: "Selamat Datang di Taniga B2B!",
    description: "Platform B2B Smart Supply Chain terenkripsi yang menghubungkan Anda langsung dengan koperasi petani lokal terbaik.",
    icon: <Leaf className="w-12 h-12 text-emerald-500" />
  },
  {
    title: "Eksklusif Malang & Surabaya",
    description: "Untuk menjaga kualitas kesegaran komoditas dan efisiensi logistik Cold-chain IoT kami, saat ini logistik difokuskan khusus area Malang dan Surabaya.",
    icon: <MapPin className="w-12 h-12 text-amber-500 animate-bounce" />
  },
  {
    title: "Eksplorasi Telemetri Cerdas",
    description: "Nikmati verifikasi otomatis dana Escrow, pemantauan logistik real-time, dan transparansi rantai pasok dengan dasbor terintegrasi.",
    icon: <Cpu className="w-12 h-12 text-teal-500" />
  }
];

export default function OnboardingTutorial() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem("taniga_hasSeenTutorial");
    if (!hasSeenTutorial) {
      setIsVisible(true);
    }
  }, []);

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      localStorage.setItem("taniga_hasSeenTutorial", "true");
      setIsVisible(false);
    }
  };

  const handleSkip = () => {
    localStorage.setItem("taniga_hasSeenTutorial", "true");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-md px-4">
      <div className="bg-white/95 backdrop-blur-2xl border border-slate-100 rounded-[32px] p-6 md:p-8 w-full max-w-md shadow-2xl relative animate-in fade-in-50 zoom-in-95 duration-500">
        
        {/* Decorative Glow */}
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl"></div>
        
        {/* Progress indicators */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {tutorialSteps.map((_, idx) => (
            <div 
              key={idx} 
              className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentStep ? "w-8 bg-gradient-to-r from-emerald-500 to-teal-500" : "w-2 bg-slate-200"}`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-24 h-24 bg-slate-50 rounded-3xl flex items-center justify-center mb-2 shadow-inner border border-slate-100">
            {tutorialSteps[currentStep].icon}
          </div>
          <h2 className="text-2xl font-black font-poppins text-slate-800 tracking-tight leading-tight">
            {tutorialSteps[currentStep].title}
          </h2>
          <p className="text-slate-500 text-xs md:text-sm leading-relaxed font-semibold">
            {tutorialSteps[currentStep].description}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3">
          <button 
            onClick={handleNext}
            className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl font-black text-sm hover:from-emerald-400 hover:to-teal-400 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-[0_10px_25px_rgba(16,185,129,0.25)] glow-btn cursor-pointer"
          >
            {currentStep < tutorialSteps.length - 1 ? "Selanjutnya" : "Mulai Eksplorasi"} 
            {currentStep < tutorialSteps.length - 1 && <ChevronRight className="w-4 h-4 stroke-[3]" />}
          </button>
          
          {currentStep < tutorialSteps.length - 1 && (
            <button 
              onClick={handleSkip}
              className="w-full py-3 text-slate-400 font-extrabold text-xs hover:text-slate-600 transition-colors uppercase tracking-wider cursor-pointer"
            >
              Lewati Tutorial
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
