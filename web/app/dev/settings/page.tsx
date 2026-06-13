"use client";

import { Save, Server, Shield, Globe } from "lucide-react";

export default function DevSettings() {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold font-poppins text-gray-800">Pengaturan Sistem</h2>
        <p className="text-sm text-gray-500 mt-1">Konfigurasi variabel global platform Taniga.</p>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
          <div className="w-10 h-10 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-gray-800">Koneksi IoT & Escrow</h3>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5" /> Firebase Firestore URL
              </label>
              <input 
                type="text" 
                defaultValue="https://firestore.googleapis.com/v1/projects/taniga-app" 
                disabled
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-500 font-medium cursor-not-allowed font-mono" 
              />
              <p className="text-[10px] text-gray-400 mt-1">Hanya bisa diubah melalui .env server.</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Shield className="w-3.5 h-3.5" /> Biaya Platform (Escrow Fee)
              </label>
              <div className="relative">
                <input 
                  type="number" 
                  defaultValue="2" 
                  className="w-full bg-white border border-gray-200 rounded-xl pl-4 pr-10 py-3 text-sm focus:ring-2 focus:ring-taniga-mint focus:border-taniga-emerald outline-none transition-all" 
                />
                <span className="absolute right-4 top-3 text-gray-400 font-bold">%</span>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Server className="w-3.5 h-3.5" /> Maintenance Mode
              </label>
              <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
                <input type="checkbox" id="maintenance" className="w-5 h-5 accent-taniga-emerald" />
                <label htmlFor="maintenance" className="text-sm font-medium text-gray-700 cursor-pointer">
                  Aktifkan Mode Perbaikan (Semua user kecuali Developer akan dialihkan ke halaman maintenance)
                </label>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 flex justify-end">
            <button className="bg-taniga-emerald text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-taniga-pine active:scale-95 transition-all shadow-md shadow-taniga-emerald/20 flex items-center gap-2">
              <Save className="w-4 h-4" /> Simpan Konfigurasi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
