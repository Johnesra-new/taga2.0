"use client";

import { TrendingUp, Package, Clock, ShieldCheck, Wallet, ChevronRight, Plus, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";

export default function SupplierDashboard() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [stats, setStats] = useState({ revenue: 0, activeOrders: 0, products: 0 });
  const [orders, setOrders] = useState<any[]>([]);
  const [recentChats, setRecentChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // Fetch products count (real-time)
    const productsQuery = query(collection(db, "products"), where("supplierId", "==", user.uid));
    const unsubProducts = onSnapshot(
      productsQuery,
      (snap) => {
        let count = 0;
        snap.forEach(() => { count++; });
        setStats(prev => ({ ...prev, products: count }));
        setLoading(false);
      },
      (error) => {
        console.error("Gagal fetch products:", error);
        setLoading(false);
      }
    );

    // Fetch orders (real-time) — untuk supplier ini
    const ordersQuery = query(collection(db, "orders"), where("supplierId", "==", user.uid));
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const supplierOrders: any[] = [];
        let totalRevenue = 0;
        let activeCount = 0;

        snap.forEach((doc) => {
          const data = doc.data();
          supplierOrders.push({ id: doc.id, ...data });
          
          if (["ACTIVE", "PAID", "PROCESSING", "SHIPPED"].includes(data.status)) {
            activeCount++;
          }
          if (data.status === "COMPLETED") {
            totalRevenue += data.total || 0;
          }
        });

        setOrders(supplierOrders.slice(0, 5));
        setStats(prev => ({ ...prev, revenue: totalRevenue, activeOrders: activeCount }));
      },
      (error) => {
        console.log("Orders collection belum ada atau tidak bisa diakses:", error.message);
      }
    );

    // Fetch chats (real-time) — pesan masuk untuk supplier ini
    const chatQuery = query(collection(db, "chats"), where("participants", "array-contains", user.uid));
    const unsubChats = onSnapshot(
      chatQuery,
      (snap) => {
        const chats: any[] = [];
        snap.forEach((doc) => {
          const data = doc.data();
          // Hanya tampilkan chat dimana supplier bukan yang memulai
          if (data.supplierId === user.uid) {
            chats.push({ id: doc.id, ...data });
          }
        });
        // Sort by updatedAt descending
        chats.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
        setRecentChats(chats.slice(0, 5));
      },
      (error) => {
        console.log("Chats belum ada:", error.message);
      }
    );

    return () => {
      unsubProducts();
      unsubOrders();
      unsubChats();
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
        <Link href="/supplier/wallet" className="px-6 py-2.5 bg-white text-taniga-pine text-sm font-bold rounded-xl shadow-sm hover:bg-gray-50 transition-colors w-full md:w-auto relative z-10 whitespace-nowrap text-center block md:inline-block">
          Tarik Saldo
        </Link>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Pesanan Terbaru */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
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

        {/* Chat Masuk dari Buyer */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 md:px-6 py-4 md:py-5 border-b border-gray-50 flex items-center justify-between">
            <h3 className="text-base md:text-lg font-bold font-poppins text-gray-800 flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-taniga-emerald" /> Pesan Masuk
            </h3>
            <Link href="/supplier/messages" className="text-xs md:text-sm font-bold text-taniga-emerald hover:text-taniga-pine transition-colors flex items-center gap-1">
              Lihat Semua <ChevronRight className="w-4 h-4 hidden md:block" />
            </Link>
          </div>
          
          {recentChats.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {recentChats.map((chat) => (
                <div 
                  key={chat.id} 
                  onClick={() => router.push(`/messages/${chat.id}`)}
                  className="p-4 flex items-center gap-3 hover:bg-gray-50/50 transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-taniga-pine flex items-center justify-center text-white font-bold shrink-0">
                    {chat.userName?.charAt(0) || "P"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-800 text-sm truncate">{chat.userName || "Pembeli"}</h4>
                    <p className="text-xs text-gray-500 truncate">{chat.lastMessage || "Memulai percakapan..."}</p>
                  </div>
                  <div className="text-[10px] text-gray-400 shrink-0">
                    {chat.updatedAt?.toDate ? new Date(chat.updatedAt.toDate()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                <MessageCircle className="w-8 h-8 text-gray-300" />
              </div>
              <p className="font-medium text-gray-800 mb-1">Belum ada pesan</p>
              <p className="text-xs">Pesan dari pembeli akan muncul di sini.</p>
            </div>
          )}
        </div>
      </div>
      
    </div>
  );
}
