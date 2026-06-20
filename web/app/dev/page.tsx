"use client";

import { Users, Truck, Activity, ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function DevOverview() {
  const [stats, setStats] = useState({ 
    kycPending: 0, 
    kycApproved: 0,
    espTotal: 0,
    espOnline: 0
  });

  const fetchStats = async () => {
    try {
      // 1. Fetch KYC Documents Stats
      const { data: kycData } = await supabase
        .from("kyc_documents")
        .select("status");
      
      let pending = 0;
      let approved = 0;
      if (kycData) {
        kycData.forEach((doc) => {
          if (doc.status === "PENDING") pending++;
          if (doc.status === "APPROVED") approved++;
        });
      }

      // 2. Fetch ESP Devices Stats
      const { data: espData } = await supabase
        .from("esp_devices")
        .select("status");
      
      let total = 0;
      let online = 0;
      if (espData) {
        espData.forEach((doc) => {
          total++;
          if (doc.status === "online") online++;
        });
      }

      setStats({
        kycPending: pending,
        kycApproved: approved,
        espTotal: total,
        espOnline: online
      });

    } catch (error) {
      console.error("Gagal memuat stats dev:", error);
    }
  };

  useEffect(() => {
    fetchStats();

    // Listen to real-time updates
    const channelKyc = supabase
      .channel("public:dev_kyc_overview")
      .on("postgres_changes", { event: "*", schema: "public", table: "kyc_documents" }, () => {
        fetchStats();
      })
      .subscribe();

    const channelEsp = supabase
      .channel("public:dev_esp_overview")
      .on("postgres_changes", { event: "*", schema: "public", table: "esp_devices" }, () => {
        fetchStats();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channelKyc);
      supabase.removeChannel(channelEsp);
    };
  }, []);

  return (
    <div className="space-y-8 max-w-6xl mx-auto w-full p-4 md:p-10 animate-in fade-in duration-300">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-2xl md:text-3xl font-extrabold font-poppins text-gray-800 tracking-tight">Superadmin Dashboard</h2>
        <p className="text-xs md:text-sm text-gray-400 font-semibold mt-1">Panel utama pemantauan sistem logistik dan operasional Taniga.</p>
      </div>

      {/* System Status Banner */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-[32px] p-6 md:p-8 text-white shadow-xl shadow-slate-950/15 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
        <div className="flex items-center gap-5 relative z-10">
          <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md border border-white/10">
            <Activity className="w-7 h-7 text-taniga-emerald animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-taniga-emerald opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-taniga-emerald"></span>
              </span>
              <h3 className="text-base md:text-lg font-black font-poppins uppercase tracking-wider">Sistem Berjalan Normal</h3>
            </div>
            <p className="text-xs md:text-sm text-slate-400 font-semibold max-w-lg leading-relaxed">
              Semua modul termasuk Escrow, Peta Telemetri GPS IoT, dan Database Supabase berjalan lancar di Malang dan Surabaya.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center bg-gray-50 text-gray-500 shadow-inner">
            <Users className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none mb-1.5">KYC Pending</p>
            <h3 className="text-lg md:text-2xl font-black font-poppins text-gray-800 leading-none">{stats.kycPending}</h3>
          </div>
        </div>
        
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center bg-taniga-mint text-taniga-emerald shadow-inner">
            <Users className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none mb-1.5">Koperasi Aktif</p>
            <h3 className="text-lg md:text-2xl font-black font-poppins text-gray-800 leading-none">{stats.kycApproved}</h3>
          </div>
        </div>

        <div className="bg-white p-5 md:p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center bg-gray-50 text-gray-500 shadow-inner">
            <Truck className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none mb-1.5">Total Alat IoT</p>
            <h3 className="text-lg md:text-2xl font-black font-poppins text-gray-800 leading-none">{stats.espTotal}</h3>
          </div>
        </div>

        <div className="bg-white p-5 md:p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center bg-taniga-mint text-taniga-emerald shadow-inner">
            <MapPin className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none mb-1.5">IoT Online</p>
            <h3 className="text-lg md:text-2xl font-black font-poppins text-gray-800 leading-none">{stats.espOnline}</h3>
          </div>
        </div>
      </div>

      {/* Quick Nav */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link href="/dev/kyc" className="bg-white p-6 rounded-[28px] border border-gray-100 shadow-sm hover:shadow-xl hover:border-emerald-500/10 transition-all group flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-500 group-hover:scale-105 transition-transform shadow-inner border border-gray-100">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-gray-800 text-base leading-snug">Verifikasi Dokumen KYC</h4>
              <p className="text-xs text-gray-400 font-semibold mt-0.5">Kelola verifikasi koperasi petani untuk akses toko.</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-taniga-emerald transition-colors group-hover:translate-x-1" />
        </Link>

        <Link href="/dev/fleet" className="bg-white p-6 rounded-[28px] border border-gray-100 shadow-sm hover:shadow-xl hover:border-emerald-500/10 transition-all group flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-taniga-mint rounded-2xl flex items-center justify-center text-taniga-emerald group-hover:scale-105 transition-transform shadow-inner">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-gray-800 text-base leading-snug">IoT Fleet Management</h4>
              <p className="text-xs text-gray-400 font-semibold mt-0.5">Daftarkan dan awasi status unit modul ESP32.</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-taniga-emerald transition-colors group-hover:translate-x-1" />
        </Link>
      </div>
      
    </div>
  );
}
