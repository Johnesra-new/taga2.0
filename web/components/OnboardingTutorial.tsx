"use client";

import { useState, useEffect } from "react";
import { ChevronRight, MapPin, Leaf, ShoppingCart } from "lucide-react";

const tutorialSteps = [
  {
    title: "Selamat Datang di Taniga!",
    description: "Platform B2B Smart Supply Chain yang menghubungkan Anda langsung dengan petani lokal terbaik.",
    icon: <Leaf className="w-12 h-12 text-taniga-emerald" />
  },
  {
    title: "Eksklusif Malang & Surabaya",
    description: "Untuk menjaga kualitas kesegaran komoditas dan efisiensi logistik IoT kami, saat ini pendaftaran dan pengiriman difokuskan khusus untuk area Malang dan Surabaya.",
    icon: <MapPin className="w-12 h-12 text-taniga-warning" />
  },
  {
    title: "Eksplorasi Tanpa Batas",
    description: "Meskipun belum login, Anda tetap dapat melihat-lihat katalog produk kami. Klik pada produk untuk melihat deskripsi lengkapnya secara full-screen.",
    icon: <ShoppingCart className="w-12 h-12 text-taniga-pine" />
  }
];

export default function OnboardingTutorial() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    // Cek apakah tutorial sudah pernah dilihat
    const hasSeenTutorial = localStorage.getItem("taniga_hasSeenTutorial");
    if (!hasSeenTutorial) {
      setIsVisible(true);
    }
  }, []);

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Selesai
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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-white rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl relative animate-in fade-in zoom-in-95 duration-300">
        
        {/* Progress indicators */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {tutorialSteps.map((_, idx) => (
            <div 
              key={idx} 
              className={`h-2 rounded-full transition-all duration-300 ${idx === currentStep ? "w-8 bg-taniga-emerald" : "w-2 bg-gray-200"}`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-2 shadow-sm border border-gray-100">
            {tutorialSteps[currentStep].icon}
          </div>
          <h2 className="text-2xl font-bold font-poppins text-gray-800">
            {tutorialSteps[currentStep].title}
          </h2>
          <p className="text-gray-500 text-sm md:text-base leading-relaxed">
            {tutorialSteps[currentStep].description}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-10 flex flex-col gap-3">
          <button 
            onClick={handleNext}
            className="w-full py-3.5 bg-taniga-emerald text-white rounded-xl font-bold text-sm md:text-base hover:bg-taniga-pine active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-taniga-emerald/30"
          >
            {currentStep < tutorialSteps.length - 1 ? "Selanjutnya" : "Mulai Eksplorasi"} 
            {currentStep < tutorialSteps.length - 1 && <ChevronRight className="w-5 h-5" />}
          </button>
          
          {currentStep < tutorialSteps.length - 1 && (
            <button 
              onClick={handleSkip}
              className="w-full py-3 text-gray-400 font-semibold text-sm hover:text-gray-600 transition-colors"
            >
              Lewati Tutorial
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
