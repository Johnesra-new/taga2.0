"use client";

import { TrendingUp, Package, Clock, ShieldCheck, Wallet, ChevronRight, Plus, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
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

    const fetchDashboardData = async () => {
      try {
        // 1. Fetch products count
        const { count: prodCount } = await supabase
          .from("products")
          .select("*", { count: "exact", head: true })
          .eq("supplier_id", user.id);

        // 2. Fetch orders
        const { data: ordData } = await supabase
          .from("orders")
          .select("*")
          .eq("supplier_id", user.id);

        let totalRevenue = 0;
        let activeCount = 0;
        const formattedOrders: any[] = [];

        if (ordData) {
          ordData.forEach((item: any) => {
            formattedOrders.push(item);
            if (["TO_SHIP", "SHIPPED"].includes(item.status)) {
              activeCount++;
            }
            if (item.status === "COMPLETED") {
              totalRevenue += Number(item.total_price) || 0;
            }
          });
        }

        setOrders(formattedOrders.slice(0, 5));
        setStats({
          products: prodCount || 0,
          revenue: totalRevenue,
          activeOrders: activeCount
        });

        // 3. Fetch chats
        const { data: chatData } = await supabase
          .from("chat_rooms")
          .select("*")
          .contains("participants", [user.id]);

        if (chatData) {
          const sortedChats = chatData.sort(
            (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
          );
          setRecentChats(sortedChats.slice(0, 5));
        }

      } catch (error) {
        console.error("Gagal memuat data dasbor supplier:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

    // Subscribe to updates
    const channelProducts = supabase
      .channel(`public:supplier_products:${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "products", filter: `supplier_id=eq.${user.id}` }, () => {
        fetchDashboardData();
      })
      .subscribe();

    const channelOrders = supabase
      .channel(`public:supplier_orders:${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `supplier_id=eq.${user.id}` }, () => {
        fetchDashboardData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channelProducts);
      supabase.removeChannel(channelOrders);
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
      bg: "bg-gray-50",
    },
  ];

  return (
    <div className="p-4 md:p-10 max-w-6xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="hidden md:block">
        <h2 className="text-2xl md:text-3xl font-extrabold font-poppins text-gray-800 tracking-tight">Dasbor Utama Supplier</h2>
        <p className="text-xs md:text-sm text-gray-400 font-semibold mt-1">Pantau performa penjualan koperasi tani Anda secara real-time.</p>
      </div>

      {/* Info Escrow Banner */}
      <div className="bg-gradient-to-br from-taniga-pine to-taniga-emerald rounded-[32px] p-6 md:p-8 text-white shadow-xl shadow-emerald-950/10 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        <div className="flex items-start gap-4 relative z-10">
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-black font-poppins mb-1.5 uppercase tracking-wide">Sistem Escrow Aktif</h3>
            <p className="text-xs md:text-sm text-emerald-50 max-w-lg leading-relaxed font-semibold">
              Dana hasil penjualan B2B diamankan oleh Taniga. Dana otomatis cair ke saldo Anda saat sistem IoT mendeteksi barang telah tiba di gudang pembeli.
            </p>
          </div>
        </div>
        <Link href="/supplier/wallet" className="px-6 py-3 bg-white text-taniga-pine text-xs font-bold rounded-2xl shadow-md hover:bg-gray-50 transition-all active:scale-95 w-full md:w-auto relative z-10 whitespace-nowrap text-center block md:inline-block">
          Kelola Dompet & Saldo
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-gray-100/80 shadow-sm flex items-center gap-5 hover:shadow-lg transition-all group">
            <div className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center ${stat.bg} ${stat.color} group-hover:scale-[1.05] transition-transform shadow-inner`}>
              <stat.icon className="w-6 h-6 md:w-7 md:h-7" />
            </div>
            <div>
              <span className="block text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1.5">{stat.label}</span>
              <span className="block font-black font-poppins text-lg md:text-2xl text-gray-800 leading-none">{stat.value}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        {/* Left Column: Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-[32px] border border-gray-100 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-gray-50 pb-3">
            <h3 className="text-sm font-extrabold uppercase text-gray-400 tracking-wider">Pesanan Terbaru</h3>
            <Link href="/supplier/orders" className="text-xs text-taniga-emerald font-bold hover:underline flex items-center gap-0.5">
              Kelola Semua <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          
          {loading ? (
            <div className="text-center py-10 text-xs text-gray-400 font-semibold animate-pulse">Memuat pesanan...</div>
          ) : orders.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {orders.map((o) => (
                <div key={o.id} className="py-4 flex justify-between items-center first:pt-0 last:pb-0">
                  <div className="space-y-1">
                    <p className="font-extrabold text-xs text-gray-800 break-all">{o.id}</p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{new Date(o.created_at || o.createdAt).toLocaleDateString("id-ID")}</p>
                  </div>
                  <div className="text-right space-y-1.5">
                    <p className="font-black text-xs text-taniga-pine">Rp {Number(o.total_price || o.totalAmount).toLocaleString("id-ID")}</p>
                    <span className={`inline-block text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      o.status === "COMPLETED" ? "bg-green-100 text-green-700" :
                      o.status === "TO_SHIP" ? "bg-amber-100 text-amber-700" :
                      o.status === "SHIPPED" ? "bg-blue-100 text-blue-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 flex flex-col items-center justify-center text-gray-400">
              <span className="text-3xl mb-2">📦</span>
              <p className="text-xs font-semibold">Belum ada pesanan masuk</p>
            </div>
          )}
        </div>

        {/* Right Column: Messages/Chats */}
        <div className="bg-white rounded-[32px] border border-gray-100 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-gray-50 pb-3">
            <h3 className="text-sm font-extrabold uppercase text-gray-400 tracking-wider">Pesan Masuk</h3>
            <Link href="/supplier/messages" className="text-xs text-taniga-emerald font-bold hover:underline flex items-center gap-0.5">
              Semua Chat <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-10 text-xs text-gray-400 font-semibold animate-pulse">Memuat pesan...</div>
          ) : recentChats.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {recentChats.map((c) => (
                <div 
                  key={c.id} 
                  onClick={() => router.push(`/messages/${c.id}`)}
                  className="py-3.5 flex items-center gap-3 cursor-pointer hover:bg-gray-50/50 rounded-xl px-1.5 -mx-1.5 transition-all first:pt-0 last:pb-0"
                >
                  <div className="w-8 h-8 rounded-full bg-taniga-emerald text-white flex items-center justify-center font-bold text-xs">
                    {c.userName?.charAt(0) || "P"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-extrabold text-xs text-gray-800 truncate">{c.userName || "Pembeli"}</p>
                    <p className="text-[10px] text-gray-400 truncate mt-0.5">{c.lastMessage}</p>
                  </div>
                  <MessageCircle className="w-4 h-4 text-gray-300" />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 flex flex-col items-center justify-center text-gray-400">
              <span className="text-3xl mb-2">💬</span>
              <p className="text-xs font-semibold">Belum ada chat masuk</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
