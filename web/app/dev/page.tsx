"use client";

import { Users, Truck, Database, Activity, ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, getDocs, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function DevOverview() {
  const [stats, setStats] = useState({ 
    kycPending: 0, 
    kycApproved: 0,
    espTotal: 0,
    espOnline: 0
  });

  // Fetch KYC stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const snap = await getDocs(collection(db, "kyc_submissions"));
        let pending = 0;
        let approved = 0;
        snap.forEach((doc) => {
          if (doc.data().status === "PENDING") pending++;
          if (doc.data().status === "APPROVED") approved++;
        });
        setStats(prev => ({ ...prev, kycPending: pending, kycApproved: approved }));
      } catch (error) {
        console.error("Gagal fetch KYC stats", error);
      }
    };
    fetchStats();
  }, []);

  // Real-time ESP32 stats
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "esp_devices"), (snap) => {
      let total = 0;
      let online = 0;
      snap.forEach((doc) => {
        total++;
        if (doc.data().status === "online") online++;
      });
      setStats(prev => ({ ...prev, espTotal: total, espOnline: online }));
    });
    return () => unsub();
  }, []);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold font-poppins text-gray-800">Superadmin Dashboard</h2>
        <p className="text-sm text-gray-500 mt-1">Sistem kontrol utama platform Taniga.</p>
      </div>

      {/* System Status Banner */}
      <div className="bg-taniga-pine rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-taniga-pine/10 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
        <div className="flex items-center gap-5 relative z-10">
          <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md">
            <Activity className="w-7 h-7 text-taniga-emerald" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-taniga-emerald opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-taniga-emerald"></span>
              </span>
              <h3 className="text-lg font-bold font-poppins">Sistem Berjalan Normal</h3>
            </div>
            <p className="text-sm text-gray-300 max-w-lg">Semua modul utama termasuk Escrow, IoT Telemetri, dan Database aktif dan tersinkronisasi.</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gray-100 text-gray-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">KYC Pending</p>
            <h3 className="text-2xl font-bold font-poppins text-gray-800">{stats.kycPending}</h3>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-taniga-mint text-taniga-emerald">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Supplier Aktif</p>
            <h3 className="text-2xl font-bold font-poppins text-gray-800">{stats.kycApproved}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gray-100 text-gray-600">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Total IoT</p>
            <h3 className="text-2xl font-bold font-poppins text-gray-800">{stats.espTotal}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-taniga-mint text-taniga-emerald">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">IoT Live</p>
            <h3 className="text-2xl font-bold font-poppins text-gray-800">{stats.espOnline}</h3>
          </div>
        </div>
      </div>

      {/* Quick Nav */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/dev/kyc" className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-600 group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-800 text-lg">Verifikasi KYC</h4>
              <p className="text-sm text-gray-500">Kelola persetujuan akun supplier baru.</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-taniga-emerald transition-colors" />
        </Link>

        <Link href="/dev/fleet" className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-taniga-mint rounded-2xl flex items-center justify-center text-taniga-emerald group-hover:scale-110 transition-transform">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-800 text-lg">IoT Fleet Management</h4>
              <p className="text-sm text-gray-500">Daftarkan dan pantau alat ESP32.</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-taniga-emerald transition-colors" />
        </Link>
      </div>
      
    </div>
  );
}
