"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { 
  Search, Plus, MapPin, ChevronRight, Star, Bell, MessageCircle, 
  ShoppingBag, Sparkles, Truck, Percent, Gift, ShieldCheck, 
  TrendingUp, Leaf, Thermometer, Shield, HeartPulse, RefreshCw, Cpu
} from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { sanityClient, urlFor } from "@/lib/sanity";
import Image from "next/image";
import Link from "next/link";
import OnboardingTutorial from "@/components/OnboardingTutorial";
import ProductDetailModal from "@/components/ProductDetailModal";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/components/ToastProvider";

export default function Home() {
  const { user } = useAuthStore();
  const router = useRouter();
  const { showToast } = useToast();
  const [heroData, setHeroData] = useState<any>(null);
  const [promoData, setPromoData] = useState<any[]>([]);
  const [displayProducts, setDisplayProducts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [cartItems, setCartItems] = useState<{ [key: string]: number }>({});
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Live Telemetry Simulator state
  const [telemetrySim, setTelemetrySim] = useState({
    temp: 4.8,
    humidity: 82,
    location: "Kepanjen, Kab. Malang",
    status: "Optimal"
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetrySim(prev => {
        const tempDiff = (Math.random() - 0.5) * 0.4;
        const newTemp = Math.max(3.5, Math.min(6.5, parseFloat((prev.temp + tempDiff).toFixed(1))));
        const humDiff = Math.floor((Math.random() - 0.5) * 4);
        const newHum = Math.max(78, Math.min(88, prev.humidity + humDiff));
        return {
          ...prev,
          temp: newTemp,
          humidity: newHum,
        };
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);


  // Sync Cart items from Supabase Realtime
  useEffect(() => {
    if (!user) {
      setCartItems({});
      return;
    }

    const fetchCart = async () => {
      const { data, error } = await supabase
        .from("cart_items")
        .select("product_id, qty")
        .eq("user_id", user.id);
      
      if (!error && data) {
        const itemsMap: { [key: string]: number } = {};
        data.forEach((item) => {
          itemsMap[item.product_id] = item.qty;
        });
        setCartItems(itemsMap);
      }
    };

    fetchCart();

    const channel = supabase
      .channel(`public:cart_items:user_id=eq.${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cart_items",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchCart();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Fetch Sanity & Products from Supabase
  useEffect(() => {
    const fetchSanityData = async () => {
      try {
        const hero = await sanityClient.fetch('*[_type == "heroBanner"][0]');
        if (hero) {
          setHeroData(hero);
        } else {
          setHeroData({
            title: "Sayuran Segar Langsung dari Petani Lokal",
            subtitle: "Bebas Residu Pestisida • Panen Setiap Hari • Dukung Koperasi Desa",
            image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80",
            badge: "Panen Raya B2B"
          });
        }

        const promos = await sanityClient.fetch('*[_type == "promo"]');
        if (promos && promos.length > 0) {
          setPromoData(promos);
        } else {
          setPromoData([
            { title: "Diskon 50% Bawang Merah", image: "https://images.unsplash.com/photo-1559103524-814cb2091bf2?auto=format&fit=crop&w=400&q=80" },
            { title: "Gratis Ongkir Pulau Jawa", image: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=400&q=80" }
          ]);
        }
      } catch (error) {
        console.error("Gagal mengambil data Sanity:", error);
        setHeroData({
          title: "Sayuran Segar Langsung dari Petani Lokal",
          subtitle: "Bebas Residu Pestisida • Panen Setiap Hari • Dukung Koperasi Desa",
          image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80",
          badge: "Panen Raya B2B"
        });
        setPromoData([
          { title: "Diskon 50% Bawang Merah", image: "https://images.unsplash.com/photo-1559103524-814cb2091bf2?auto=format&fit=crop&w=400&q=80" },
          { title: "Gratis Ongkir Pulau Jawa", image: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=400&q=80" }
        ]);
      }
    };
    fetchSanityData();

    const fetchProducts = async () => {
      setLoadingProducts(true);
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*");
        
        if (error) throw error;
        if (data) {
          setDisplayProducts(data.sort(() => 0.5 - Math.random()));
        }
      } catch (error) {
        console.error("Gagal mengambil produk dari database:", error);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchProducts();
  }, []);

  const handleUpdateCart = async (e: React.MouseEvent, product: any, delta: number) => {
    e.stopPropagation();
    if (!user) {
      router.push("/account");
      return;
    }

    const currentQty = cartItems[product.id] || 0;
    const newQty = currentQty + delta;

    try {
      if (newQty <= 0) {
        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", product.id);
        if (error) throw error;
        showToast("Produk dihapus dari keranjang", "info");
      } else {
        const { error } = await supabase
          .from("cart_items")
          .upsert(
            {
              user_id: user.id,
              product_id: product.id,
              qty: newQty,
              added_at: new Date().toISOString()
            },
            { onConflict: "user_id,product_id" }
          );
        if (error) throw error;
        showToast("Keranjang berhasil diperbarui!", "success");
      }
    } catch (error) {
      console.error("Gagal update keranjang:", error);
      showToast("Gagal update keranjang", "error");
    }
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      router.push(`/categories?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  let bannerImg = "https://images.unsplash.com/photo-1595858117765-5c1fa186064c?auto=format&fit=crop&w=1200&q=80";
  if (heroData?.image) {
    if (typeof heroData.image === "string") {
      bannerImg = heroData.image;
    } else {
      try {
        bannerImg = urlFor(heroData.image).url();
      } catch (error) {
        console.error("Invalid Sanity Image Ref", error);
      }
    }
  }

  const badgeText = heroData?.badge || "Panen Raya B2B";
  const titleText = heroData?.title || "Pasokan Langsung dari <span class='text-emerald-400'>Petani Lokal</span>";
  const subtitleText = heroData?.subtitle || "Dapatkan komoditas sayur dan buah organik segar dengan harga grosir terbaik. Terintegrasi dengan sistem IoT Taniga.";
  const buttonText = heroData?.buttonText || "Belanja Sekarang";

  return (
    <ResponsiveLayout>
      <div className="premium-emerald-mesh min-h-screen pb-16">
        <OnboardingTutorial />
        
        {/* Premium Mobile Header & Search (Sticky) */}
        <div className="md:hidden sticky top-0 z-40 bg-white/80 backdrop-blur-xl px-4 pt-4 pb-3 border-b border-emerald-500/10 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-1 text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                Kirim ke <MapPin className="w-3 h-3 text-emerald-500 animate-pulse" />
              </div>
              <div className="font-black font-poppins text-xs text-slate-800 flex items-center gap-1">
                Malang / Surabaya <ChevronRight className="w-3.5 h-3.5 text-emerald-500" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/messages" className="relative w-9 h-9 flex items-center justify-center bg-white border border-slate-100 text-slate-600 rounded-full hover:bg-slate-50 transition-all active:scale-95 shadow-sm">
                <MessageCircle className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full"></span>
              </Link>
              <button className="relative w-9 h-9 flex items-center justify-center bg-white border border-slate-100 text-slate-600 rounded-full hover:bg-slate-50 transition-all active:scale-95 shadow-sm">
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full"></span>
              </button>
            </div>
          </div>
          <div className="relative group">
            <input 
              type="text" 
              placeholder="Cari sayur, kentang, kubis, wortel..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearch}
              className="w-full bg-white/90 border border-slate-200 text-sm py-3 pl-10 pr-4 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 focus:bg-white transition-all duration-300 shadow-sm"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 group-focus-within:text-emerald-500 transition-colors" />
          </div>
        </div>

        <div className="p-4 md:p-8 space-y-10 max-w-7xl mx-auto">
          
          {/* Premium Hero Banner (Modern B2B Layout) */}
          <div className="w-full min-h-[300px] md:min-h-[380px] rounded-[36px] overflow-hidden relative group shadow-2xl shadow-emerald-950/15 border border-emerald-900/10 flex flex-col md:flex-row bg-[#021a11] premium-gradient-green animate-fade-in-scale">
            {/* Background Decorative Circles */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/10 rounded-full blur-[100px] pointer-events-none"></div>
            <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-teal-500/10 rounded-full blur-[80px] pointer-events-none"></div>
            
            {/* Left Content Column */}
            <div className="flex-1 p-8 md:p-14 flex flex-col justify-center relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/10 backdrop-blur-md text-emerald-300 text-[10px] font-black rounded-full w-max mb-5 uppercase tracking-widest border border-emerald-400/20 shadow-md">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> {badgeText}
              </span>
              <h2 
                className="text-3xl md:text-5xl font-black font-poppins text-white leading-[1.15] mb-4 drop-shadow-md tracking-tight"
                dangerouslySetInnerHTML={{ __html: titleText }}
              />
              <p className="text-emerald-200/80 text-xs md:text-sm mb-8 max-w-xl leading-relaxed font-semibold">
                {subtitleText}
              </p>
              <button 
                onClick={() => router.push('/categories')}
                className="bg-gradient-to-r from-emerald-400 to-teal-400 text-[#021a11] px-8 py-4 rounded-2xl text-xs md:text-sm font-black w-max hover:from-emerald-300 hover:to-teal-300 transition-all flex items-center gap-2 shadow-[0_10px_30px_rgba(52,211,153,0.3)] hover:-translate-y-0.5 active:scale-95 glow-btn cursor-pointer"
              >
                {buttonText} <ChevronRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            {/* Right Interactive Stats Card (Dashboard IoT Simulasi) */}
            <div className="hidden lg:flex p-12 relative z-10 shrink-0 self-center">
              <div className="flex flex-col p-8 bg-slate-900/60 backdrop-blur-2xl border border-white/10 rounded-[32px] text-white space-y-6 shadow-2xl min-w-[300px] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-400/10 rounded-full blur-2xl"></div>
                <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-teal-400/10 rounded-full blur-2xl"></div>

                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h4 className="text-[10px] uppercase tracking-widest text-emerald-400 font-extrabold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    Live Telemetry IoT
                  </h4>
                  <span className="text-[9px] bg-emerald-500/10 text-emerald-300 border border-emerald-400/20 px-2 py-0.5 rounded-full font-bold">
                    Connected
                  </span>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-400/10 flex items-center justify-center border border-emerald-400/20 text-emerald-400 shrink-0 shadow-inner">
                    <Thermometer className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-sm font-poppins text-slate-100">Suhu Cold Storage</h5>
                    <p className="text-xl font-black font-poppins text-emerald-400 mt-0.5 tracking-tight transition-all">
                      {telemetrySim.temp} <span className="text-xs font-semibold text-slate-300">°C</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-400/10 flex items-center justify-center border border-emerald-400/20 text-emerald-400 shrink-0 shadow-inner">
                    <RefreshCw className="w-5 h-5 animate-[spin_12s_linear_infinite]" />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-sm font-poppins text-slate-100">Kelembaban Kargo</h5>
                    <p className="text-xl font-black font-poppins text-emerald-300 mt-0.5 tracking-tight">
                      {telemetrySim.humidity} <span className="text-xs font-semibold text-slate-300">% RH</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-400/10 flex items-center justify-center border border-emerald-400/20 text-emerald-400 shrink-0 shadow-inner">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-xs font-poppins text-slate-300">Lokasi Armada GPS</h5>
                    <p className="text-[10px] text-emerald-300/80 font-bold mt-1 line-clamp-1">
                      {telemetrySim.location}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Platform Stats Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 p-6 bg-white/70 backdrop-blur-xl border border-slate-100 rounded-[32px] shadow-[0_8px_30px_rgba(0,0,0,0.01)] premium-card-border-glow">
            <div className="text-center p-2">
              <span className="block text-2xl md:text-3xl font-black text-emerald-600 font-poppins">1.4K+ Ton</span>
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mt-1 block">Sayur Terdistribusi</span>
            </div>
            <div className="text-center p-2 border-l border-slate-100">
              <span className="block text-2xl md:text-3xl font-black text-emerald-600 font-poppins">50+ Mitra</span>
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mt-1 block">Koperasi Pertanian</span>
            </div>
            <div className="text-center p-2 border-l border-slate-100">
              <span className="block text-2xl md:text-3xl font-black text-emerald-600 font-poppins">99.8%</span>
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mt-1 block">Kualitas Panen Segar</span>
            </div>
            <div className="text-center p-2 border-l border-slate-100">
              <span className="block text-2xl md:text-3xl font-black text-emerald-600 font-poppins">100% Aman</span>
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mt-1 block">Garansi Escrow IoT</span>
            </div>
          </div>

          {/* Kategori Populer Visual Grid */}
          <div className="space-y-4">
            <h3 className="text-lg font-black font-poppins text-slate-800 tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-6 bg-emerald-500 rounded-full"></span>
              Pilih Layanan & Kategori Utama
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { name: "Sayur Daun", sub: "Organik & Segar", icon: Leaf, grad: "premium-gradient-emerald" },
                { name: "IoT Dipantau", sub: "Cold Chain Cargo", icon: Thermometer, grad: "premium-gradient-teal" },
                { name: "Harga Terbaik", sub: "Langsung Petani", icon: TrendingUp, grad: "premium-gradient-gold" },
                { name: "Escrow Aman", sub: "Verifikasi Sensor", icon: ShieldCheck, grad: "premium-gradient-blue" },
                { name: "Sistem Logistik", sub: "Rute Real-time", icon: Cpu, grad: "premium-gradient-green" }
              ].map((cat, i) => (
                <div 
                  key={i} 
                  onClick={() => router.push('/categories')}
                  className="p-5 rounded-3xl cursor-pointer premium-card-hover group border border-slate-100 bg-white shadow-sm flex flex-col justify-between h-32 relative overflow-hidden"
                >
                  <div className={`w-10 h-10 rounded-2xl ${cat.grad} text-white flex items-center justify-center shadow-md transition-transform group-hover:scale-110`}>
                    <cat.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800 group-hover:text-emerald-600 transition-colors leading-tight">{cat.name}</h4>
                    <p className="text-[10px] text-slate-400 font-semibold mt-1">{cat.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live IoT Cargo Telemetry Status Logs */}
          <div className="bg-slate-900 text-emerald-400 rounded-3xl p-5 shadow-2xl relative overflow-hidden border border-emerald-950/20">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl"></div>
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse-red-glow"></div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Log Pengiriman Kargo IoT Aktif</span>
              </div>
              <span className="text-[9px] text-slate-400 font-bold">Terupdate otomatis via Satelit Telemetri</span>
            </div>
            
            <div className="space-y-2.5 font-mono text-[11px] leading-relaxed">
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> TRK-9821 [Malang - Surabaya]</span>
                <span className="text-emerald-400 font-bold">4.2°C • Optimal</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> TRK-4102 [Batu - Sidoarjo]</span>
                <span className="text-emerald-400 font-bold">5.1°C • Optimal</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-amber-400 shrink-0" /> TRK-7844 [Kediri - Gresik]</span>
                <span className="text-amber-400 font-bold">6.8°C • Menyesuaikan Suhu</span>
              </div>
            </div>
          </div>

          {/* Promo Section (CSS Gradients instead of broken URLs) */}
          {promoData.length > 0 && (
            <div className="space-y-5">
              <h3 className="text-lg font-black font-poppins text-slate-800 tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-6 bg-emerald-500 rounded-full"></span>
                Penawaran Spesial Koperasi
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Promo Card 1: Bawang Merah */}
                <div className="h-48 rounded-[32px] overflow-hidden relative group cursor-pointer shadow-lg hover:shadow-2xl transition-all duration-500 border border-emerald-100 premium-gradient-emerald p-6 flex flex-col justify-between">
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none scale-150 group-hover:scale-175 transition-transform duration-700">
                    <Percent className="w-32 h-32 text-white stroke-[1.5]" />
                  </div>
                  <span className="px-3 py-1 bg-white/20 backdrop-blur-md text-white text-[9px] font-black rounded-full w-max uppercase tracking-wider border border-white/10 shadow-sm">
                    Diskon Terbatas B2B
                  </span>
                  <div className="space-y-1.5 z-10">
                    <h4 className="text-white font-extrabold font-poppins text-xl md:text-2xl tracking-tight leading-tight">
                      Diskon 50% Bawang Merah Probolinggo
                    </h4>
                    <p className="text-emerald-50/80 text-xs font-semibold max-w-sm">
                      Harga grosir khusus panen raya minggu ini. Kualitas ekspor kering terjamin.
                    </p>
                  </div>
                  <button className="z-10 bg-white text-emerald-800 font-black text-[10px] uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-md w-max hover:bg-emerald-50 transition-colors active:scale-95 cursor-pointer">
                    Klaim Potongan Harga
                  </button>
                </div>

                {/* Promo Card 2: Gratis Ongkir */}
                <div className="h-48 rounded-[32px] overflow-hidden relative group cursor-pointer shadow-lg hover:shadow-2xl transition-all duration-500 border border-amber-100 premium-gradient-gold p-6 flex flex-col justify-between">
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none scale-150 group-hover:scale-175 transition-transform duration-700">
                    <Truck className="w-32 h-32 text-white stroke-[1.5]" />
                  </div>
                  <span className="px-3 py-1 bg-white/20 backdrop-blur-md text-white text-[9px] font-black rounded-full w-max uppercase tracking-wider border border-white/10 shadow-sm">
                    Kargo IoT Coldchain
                  </span>
                  <div className="space-y-1.5 z-10">
                    <h4 className="text-white font-extrabold font-poppins text-xl md:text-2xl tracking-tight leading-tight">
                      Bebas Ongkir Truk IoT Jawa-Bali
                    </h4>
                    <p className="text-amber-50/80 text-xs font-semibold max-w-sm">
                      Bebas ongkir armada Truk Pendingin untuk transaksi di atas 100 kg.
                    </p>
                  </div>
                  <button className="z-10 bg-white text-amber-800 font-black text-[10px] uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-md w-max hover:bg-amber-50 transition-colors active:scale-95 cursor-pointer">
                    Cek Syarat & Ketentuan
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* "Mengapa Taniga?" Feature Grid */}
          <div className="space-y-5">
            <h3 className="text-lg font-black font-poppins text-slate-800 tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-6 bg-emerald-500 rounded-full"></span>
              Keuntungan Menggunakan Taniga
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { 
                  title: "Garansi Pembayaran Escrow", 
                  desc: "Dana disimpan aman di Escrow Wallet dan baru dicairkan setelah status logistik sensor IoT menyatakan kargo sayur tiba dengan kualitas optimal.", 
                  icon: ShieldCheck, 
                  color: "text-emerald-500", 
                  bg: "bg-emerald-50" 
                },
                { 
                  title: "Sensor Suhu Cold-chain Real-time", 
                  desc: "Dilengkapi sensor terkalibrasi di dalam truk kargo. Melacak grafik kelembaban dan lokasi GPS langsung selama masa pengiriman.", 
                  icon: Thermometer, 
                  color: "text-teal-500", 
                  bg: "bg-teal-50" 
                },
                { 
                  title: "100% Produk Petani Asli", 
                  desc: "Tanpa perantara tengkulak ilegal. Transaksi langsung dengan koperasi desa binaan untuk kesejahteraan ekosistem lokal.", 
                  icon: Leaf, 
                  color: "text-amber-500", 
                  bg: "bg-amber-50" 
                }
              ].map((feat, i) => (
                <div key={i} className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm premium-card-hover flex flex-col justify-between">
                  <div className={`w-12 h-12 rounded-2xl ${feat.bg} ${feat.color} flex items-center justify-center mb-5 shadow-inner`}>
                    <feat.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-slate-800 font-poppins mb-2">{feat.title}</h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-semibold">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Product Grid Section */}
          <div className="space-y-6">
            <div className="flex items-end justify-between border-b border-slate-200/40 pb-4">
              <div className="space-y-1">
                <h3 className="text-xl md:text-2xl font-black font-poppins text-slate-800 tracking-tight flex items-center gap-2">
                  <span className="w-2.5 h-7 bg-emerald-500 rounded-full"></span>
                  Katalog Sayuran Pilihan
                </h3>
                <p className="text-xs md:text-sm text-slate-400 font-semibold">Panen segar hari ini dari kemitraan koperasi tani.</p>
              </div>
              <button 
                onClick={() => router.push("/categories")}
                className="text-xs md:text-sm text-emerald-600 font-black hover:text-emerald-700 transition-colors flex items-center gap-1 group bg-white border border-emerald-500/10 px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
              >
                Lihat Semua <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
            
            {loadingProducts ? (
              /* Premium Shimmer Skeleton Loader */
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                {[...Array(5)].map((_, idx) => (
                  <div key={idx} className="bg-white/80 border border-slate-100 rounded-3xl p-4 space-y-4 animate-pulse">
                    <div className="w-full aspect-square bg-slate-100 rounded-2xl"></div>
                    <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-100 rounded w-1/2"></div>
                    <div className="flex justify-between items-center pt-2">
                      <div className="h-5 bg-slate-100 rounded w-1/3"></div>
                      <div className="w-8 h-8 bg-slate-100 rounded-full"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                {displayProducts.map((product) => (
                  <div 
                    key={product.id} 
                    onClick={() => setSelectedProduct(product)}
                    className="bg-white border border-slate-100 rounded-[28px] p-3 md:p-4 shadow-sm hover:shadow-2xl hover:shadow-emerald-950/[0.04] hover:-translate-y-2 hover:border-emerald-500/20 transition-all duration-300 relative group flex flex-col h-full cursor-pointer"
                  >
                    {product.discount && (
                      <div className="absolute top-4 left-4 bg-red-500 text-white text-[9px] font-black px-2.5 py-1 rounded-full z-10 shadow-md uppercase tracking-wider">
                        {product.discount}
                      </div>
                    )}
                    
                    {/* Image Container */}
                    <div className="w-full aspect-square bg-slate-50 rounded-[20px] mb-4 relative overflow-hidden shadow-inner border border-slate-100/50">
                      <Image 
                        src={product.image_url || product.image} 
                        alt={product.name} 
                        fill
                        sizes="(max-width: 768px) 50vw, 20vw"
                        className="absolute inset-0 object-cover group-hover:scale-105 transition-transform duration-700 ease-out" 
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-slate-900/5 transition-colors duration-300"></div>
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        {/* Rating, Tags & Temperature tag */}
                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-700">
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                            {product.rating || "4.8"}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold">| {product.sold || "50+"} Terjual</span>
                        </div>
                        
                        <h4 className="font-extrabold text-sm md:text-base text-slate-800 leading-snug mb-1.5 line-clamp-2 group-hover:text-emerald-600 transition-colors">
                          {product.name}
                        </h4>
                        
                        <p className="text-[10px] text-slate-400 mb-1 flex items-center gap-1 font-bold">
                          <MapPin className="w-3 h-3 text-slate-400" /> {product.location || "Kab. Malang"}
                        </p>
                        
                        {/* Storage Safety Info Tag */}
                        <div className="inline-flex items-center gap-1 text-[9px] bg-slate-50 border border-slate-100 text-slate-500 font-extrabold px-2 py-0.5 rounded-md mt-1 mb-2">
                          <Thermometer className="w-2.5 h-2.5 text-emerald-500" />
                          Suhu: 4°C - 8°C
                        </div>
                      </div>
                      
                      <div className="flex items-end justify-between pt-3 border-t border-slate-100 h-16">
                        <div>
                          <span className="block font-black font-poppins text-base md:text-lg text-emerald-900 leading-none mb-1">
                            Rp {Number(product.price).toLocaleString("id-ID")}
                          </span>
                          <span className="block text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">{product.weight || product.unit || "1 Kg"}</span>
                        </div>
                        {cartItems[product.id] > 0 ? (
                          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-full p-1 shadow-sm" onClick={(e) => e.stopPropagation()}>
                            <button 
                              onClick={(e) => handleUpdateCart(e, product, -1)}
                              className="w-7 h-7 flex items-center justify-center text-slate-600 font-extrabold hover:bg-slate-200 rounded-full transition-colors active:scale-90"
                            >-</button>
                            <span className="text-xs font-black w-5 text-center text-slate-800">{cartItems[product.id]}</span>
                            <button 
                              onClick={(e) => handleUpdateCart(e, product, 1)}
                              className="w-7 h-7 flex items-center justify-center bg-emerald-500 text-white font-extrabold hover:bg-emerald-600 rounded-full transition-all shadow-sm active:scale-90"
                            >+</button>
                          </div>
                        ) : (
                          <button 
                            onClick={(e) => handleUpdateCart(e, product, 1)}
                            className="w-9 h-9 md:w-10 md:h-10 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-all shadow-sm active:scale-95"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                {displayProducts.length === 0 && (
                  <div className="col-span-full py-20 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mb-4 border border-slate-100 shadow-inner">
                      <Search className="w-6 h-6 text-slate-300" />
                    </div>
                    <h4 className="font-extrabold text-slate-800 text-base">Katalog Kosong</h4>
                    <p className="text-sm text-slate-400 mt-1">Saat ini belum ada produk segar yang dapat ditampilkan.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail Produk */}
      <ProductDetailModal 
        product={selectedProduct} 
        isOpen={!!selectedProduct} 
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={(product) => setSelectedProduct(product)}
      />
    </ResponsiveLayout>
  );
}
