"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, Bell, MessageCircle, Leaf, Star, LayoutGrid, Package } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function TopNavbar() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    if (user) {
      const fetchCartCount = async () => {
        const { data, error } = await supabase
          .from("cart_items")
          .select("qty")
          .eq("user_id", user.id);
        
        if (!error && data) {
          let count = 0;
          data.forEach((item) => {
            count += item.qty || 1;
          });
          setCartCount(count);
        }
      };

      fetchCartCount();

      const channel = supabase
        .channel(`public:cart_items_top:user_id=eq.${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "cart_items",
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            fetchCartCount();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setCartCount(0);
    }
  }, [user]);

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      router.push(`/categories?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleSearchClick = () => {
    if (searchQuery.trim()) {
      router.push(`/categories?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <header className="hidden md:block sticky top-0 z-50 glass-header shadow-[0_4px_30px_rgba(0,0,0,0.01)]">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-6">
        
        {/* Logo & Branding */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-11 h-11 bg-gradient-to-tr from-emerald-500 to-teal-500 text-white rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)] group-hover:scale-110 group-hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] transition-all duration-300">
            <Leaf className="w-6 h-6 group-hover:rotate-12 transition-transform duration-300" />
          </div>
          <div>
            <h1 className="text-2xl font-black font-poppins text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-emerald-800 tracking-tight">
              Taniga
            </h1>
            <span className="block text-[9px] font-extrabold uppercase tracking-widest text-emerald-600/70 -mt-1">
              B2B IoT Escrow
            </span>
          </div>
        </Link>

        {/* Global Search Bar */}
        <div className="flex-1 max-w-2xl relative group ml-4">
          <input 
            type="text" 
            placeholder="Cari komoditas, supplier, atau kargo (tekan Enter)..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearch}
            className="w-full bg-slate-50/90 border border-slate-200/80 text-sm py-3.5 pl-12 pr-24 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 focus:shadow-[0_0_25px_rgba(16,185,129,0.1)] transition-all duration-300"
          />
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5 group-focus-within:text-emerald-500 transition-colors" />
          <div className="absolute right-2 top-2">
            <button 
              onClick={handleSearchClick} 
              className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-black px-5 py-2 rounded-xl hover:from-emerald-400 hover:to-teal-400 transition-all shadow-[0_4px_15px_rgba(16,185,129,0.2)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.35)] active:scale-95 glow-btn"
            >
              Cari
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/categories" className="group w-11 h-11 flex items-center justify-center text-slate-500 hover:text-emerald-600 hover:bg-emerald-50/60 rounded-2xl transition-all relative active:scale-95">
            <LayoutGrid className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="absolute top-full mt-2 scale-0 opacity-0 transition-all rounded-xl bg-slate-900 px-3 py-1.5 text-[9px] font-black text-white group-hover:scale-100 group-hover:opacity-100 whitespace-nowrap shadow-xl z-50">Eksplor</span>
          </Link>
          
          {user && (
            <Link href="/orders" className="group w-11 h-11 flex items-center justify-center text-slate-500 hover:text-emerald-600 hover:bg-emerald-50/60 rounded-2xl transition-all relative active:scale-95">
              <Package className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="absolute top-full mt-2 scale-0 opacity-0 transition-all rounded-xl bg-slate-900 px-3 py-1.5 text-[9px] font-black text-white group-hover:scale-100 group-hover:opacity-100 whitespace-nowrap shadow-xl z-50">Pesanan</span>
            </Link>
          )}

          <Link href="/messages" className="group w-11 h-11 flex items-center justify-center text-slate-500 hover:text-emerald-600 hover:bg-emerald-50/60 rounded-2xl transition-all relative active:scale-95">
            <MessageCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white animate-ping"></span>
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            <span className="absolute top-full mt-2 scale-0 opacity-0 transition-all rounded-xl bg-slate-900 px-3 py-1.5 text-[9px] font-black text-white group-hover:scale-100 group-hover:opacity-100 whitespace-nowrap shadow-xl z-50">Pesan</span>
          </Link>
          
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-emerald-600 hover:bg-emerald-50/60 rounded-2xl transition-all relative active:scale-95"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
              <span className="absolute top-full mt-2 scale-0 opacity-0 transition-all rounded-xl bg-slate-900 px-3 py-1.5 text-[9px] font-black text-white group-hover:scale-100 group-hover:opacity-100 whitespace-nowrap shadow-xl z-50">Notifikasi</span>
            </button>
            
            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 bg-white/95 backdrop-blur-xl border border-slate-100 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden z-50 animate-fade-in-scale">
                <div className="px-4 py-3.5 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                  <h3 className="font-extrabold text-slate-800 text-sm">Notifikasi</h3>
                  <span className="text-[10px] text-emerald-600 font-extrabold bg-emerald-50 px-2.5 py-1 rounded-full">2 Baru</span>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  <div className="px-4 py-3.5 border-b border-slate-50 hover:bg-slate-50/50 cursor-pointer transition-colors bg-emerald-50/10">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <Leaf className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-800">Program Subsidi Petani B2B</h4>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">Taniga mengadakan program khusus subsidi ongkos kirim untuk pesanan di atas 100 kg. Cek syaratnya!</p>
                        <p className="text-[9px] text-slate-400 font-medium mt-1">2 jam yang lalu</p>
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3.5 border-b border-slate-50 hover:bg-slate-50/50 cursor-pointer transition-colors bg-emerald-50/10">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <Star className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-800">Promo Flash Sale Sayuran</h4>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">Harga spesial Pakcoy dan Tomat langsung dari petani hari ini saja. Jangan sampai kehabisan!</p>
                        <p className="text-[9px] text-slate-400 font-medium mt-1">5 jam yang lalu</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="px-4 py-2.5 text-center border-t border-slate-50 hover:bg-slate-50">
                  <button className="text-xs font-extrabold text-emerald-600 w-full py-1">Tandai semua sudah dibaca</button>
                </div>
              </div>
            )}
          </div>
          
          <Link href="/cart" className="group w-11 h-11 flex items-center justify-center text-slate-500 hover:text-emerald-600 hover:bg-emerald-50/60 rounded-2xl transition-all relative active:scale-95">
            <ShoppingCart className="w-5 h-5 group-hover:scale-110 transition-transform" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-[0_4px_10px_rgba(16,185,129,0.3)]">
                {cartCount}
              </span>
            )}
            <span className="absolute top-full mt-2 scale-0 opacity-0 transition-all rounded-xl bg-slate-900 px-3 py-1.5 text-[9px] font-black text-white group-hover:scale-100 group-hover:opacity-100 whitespace-nowrap shadow-xl z-50">Keranjang</span>
          </Link>
          <div className="w-px h-6 bg-slate-200 mx-2"></div>
          {user ? (
            <Link href="/account" className="flex items-center gap-3 hover:bg-slate-50 p-1.5 pr-4 rounded-2xl transition-all border border-transparent hover:border-slate-200/50 hover:shadow-sm">
              <div className="w-9 h-9 bg-gradient-to-tr from-emerald-500 via-emerald-600 to-teal-600 rounded-xl text-white flex items-center justify-center font-black text-sm shadow-md shadow-emerald-500/10">
                {(user.user_metadata?.full_name || user.email)?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-black text-slate-800 leading-none">{user.user_metadata?.full_name || user.email || "Pengguna"}</p>
                <p className="text-[10px] font-extrabold text-emerald-600/70 mt-1">Akun Saya</p>
              </div>
            </Link>
          ) : (
            <Link href="/account" className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-black px-6 py-3 rounded-2xl hover:from-emerald-400 hover:to-teal-400 shadow-[0_4px_15px_rgba(16,185,129,0.2)] transition-all active:scale-95 glow-btn">
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
