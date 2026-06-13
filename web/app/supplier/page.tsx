"use client";

import { TrendingUp, Package, Clock, ShieldCheck, Wallet, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";

export default function SupplierDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({ revenue: 0, activeOrders: 0, products: 0 });
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // Fetch products count (real-time)
    const unsubProducts = onSnapshot(
      collection(db, "products"),
      (snap) => {
        // Hitung produk milik supplier ini
        let count = 0;
        snap.forEach((doc) => {
          const data = doc.data();
          if (data.supplierId === user.uid) count++;
        });
        setStats(prev => ({ ...prev, products: count }));
        setLoading(false);
      },
      (error) => {
        console.error("Gagal fetch products:", error);
        setLoading(false);
      }
    );

    // Fetch orders (real-time) — untuk supplier ini
    const unsubOrders = onSnapshot(
      collection(db, "orders"),
      (snap) => {
        const supplierOrders: any[] = [];
        let totalRevenue = 0;
        let activeCount = 0;

        snap.forEach((doc) => {
          const data = doc.data();
          if (data.supplierId === user.uid) {
            supplierOrders.push({ id: doc.id, ...data });
            if (data.status === "ACTIVE" || data.status === "PROCESSING") {
              activeCount++;
            }
            if (data.status === "COMPLETED") {
              totalRevenue += data.total || 0;
            }
          }
        });

        setOrders(supplierOrders.slice(0, 5)); // Ambil 5 terbaru
        setStats(prev => ({ ...prev, revenue: totalRevenue, activeOrders: activeCount }));
      },
      (error) => {
        // Koleksi orders mungkin belum ada, tidak masalah
        console.log("Orders collection belum ada atau tidak bisa diakses:", error.message);
      }
    );

    return () => {
      unsubProducts();
      unsubOrders();
    };
  }, [user]);

  const statCards = [
    {
      label: "Total Pendapatan",
      value: stats.revenue > 0 ? `Rp ${stats.revenue.toLocaleString("id-ID")}` : "Rp 0",
      icon: Wallet,
      color: "text-taniga-pine",
      bg: "bg-taniga-mint",
    },
    {
      label: "Pesanan Aktif",
      value: stats.activeOrders.toString(),
      icon: Clock,
      color: "text-taniga-emerald",
      bg: "bg-taniga-mint",
    },
    {
      label: "Produk Aktif",
      value: stats.products.toString(),
      icon: Package,
      color: "text-gray-600",
      bg: "bg-gray-100",
    },
  ];

  return (
    <div className="p-4 md:p-10 max-w-6xl mx-auto w-full">
      
      {/* Header */}
      <div className="mb-8 hidden md:block">
        <h2 className="text-2xl md:text-3xl font-bold font-poppins text-gray-800">Dasbor Utama</h2>
        <p className="text-sm text-gray-500 mt-1">Pantau performa penjualan toko Anda secara real-time.</p>
      </div>

      {/* Info Escrow Banner */}
      <div className="bg-gradient-to-br from-taniga-pine to-taniga-emerald rounded-3xl p-6 md:p-8 mb-8 text-white shadow-lg shadow-taniga-emerald/20 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        <div className="flex items-start gap-4 relative z-10">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-poppins mb-1">Sistem Escrow Aktif</h3>
            <p className="text-xs md:text-sm text-white/90 max-w-lg leading-relaxed">Dana hasil penjualan B2B diamankan oleh Taniga. Dana otomatis cair ke saldo Anda saat sistem IoT mendeteksi barang telah tiba di gudang pembeli.</p>
          </div>
        </div>
        <button className="px-6 py-2.5 bg-white text-taniga-pine text-sm font-bold rounded-xl shadow-sm hover:bg-gray-50 transition-colors w-full md:w-auto relative z-10 whitespace-nowrap">
          Tarik Saldo
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-8">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-white p-5 md:p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5 hover:shadow-md transition-shadow group">
            <div className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform`}>
              <stat.icon className="w-6 h-6 md:w-8 md:h-8" />
            </div>
            <div>
              <p className="text-[10px] md:text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">{stat.label}</p>
              <h3 className="text-xl md:text-2xl font-bold font-poppins text-gray-800">{loading ? "..." : stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Link href="/supplier/products" className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4 group">
          <div className="w-12 h-12 bg-taniga-mint rounded-2xl flex items-center justify-center text-taniga-emerald group-hover:scale-110 transition-transform">
            <Plus className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-gray-800 text-sm">Tambah Produk</h4>
            <p className="text-xs text-gray-500">Upload komoditas baru</p>
          </div>
        </Link>
        <Link href="/supplier/orders" className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4 group">
          <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-500 group-hover:scale-110 transition-transform">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-gray-800 text-sm">Kelola Pesanan</h4>
            <p className="text-xs text-gray-500">Lihat pesanan masuk</p>
          </div>
        </Link>
      </div>

      {/* Pesanan Terbaru */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden mb-8">
        <div className="px-5 md:px-6 py-4 md:py-5 border-b border-gray-50 flex items-center justify-between">
          <h3 className="text-base md:text-lg font-bold font-poppins text-gray-800">Pesanan B2B Terbaru</h3>
          <Link href="/supplier/orders" className="text-xs md:text-sm font-bold text-taniga-emerald hover:text-taniga-pine transition-colors flex items-center gap-1">
            Lihat Semua <ChevronRight className="w-4 h-4 hidden md:block" />
          </Link>
        </div>
        
        {orders.length > 0 ? (
          <div className="divide-y divide-gray-50">
            {orders.map((order) => (
              <div key={order.id} className="p-5 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                <div>
                  <span className="font-bold text-gray-800 text-sm">{order.buyerName || "Pembeli"}</span>
                  <span className="text-xs text-gray-500 block mt-0.5">
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString("id-ID") : "-"}
                  </span>
                </div>
                <span className={`px-2.5 py-1 text-[10px] font-bold rounded-md uppercase ${
                  order.status === "COMPLETED" ? "bg-gray-100 text-gray-500" :
                  order.status === "ACTIVE" ? "bg-taniga-mint text-taniga-pine" :
                  "bg-gray-100 text-gray-500"
                }`}>
                  {order.status || "PENDING"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <TrendingUp className="w-8 h-8 text-gray-300" />
            </div>
            <p className="font-medium text-gray-800 mb-1">Belum ada pesanan baru</p>
            <p className="text-xs">Tunggu pembeli membuat pesanan dari toko Anda.</p>
          </div>
        )}
      </div>
      
    </div>
  );
}
