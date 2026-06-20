"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { Search, Plus, MapPin, ChevronRight, Star, Bell, MessageCircle, ShoppingBag, Sparkles } from "lucide-react";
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
      <OnboardingTutorial />
      
      {/* Premium Mobile Header & Search (Sticky) */}
      <div className="md:hidden sticky top-0 z-40 bg-white/80 backdrop-blur-md px-4 pt-4 pb-3 border-b border-gray-100 shadow-[0_4px_30px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              Kirim ke <MapPin className="w-3 h-3 text-taniga-emerald" />
            </div>
            <div className="font-bold font-poppins text-xs text-gray-800 flex items-center gap-1">
              Malang / Surabaya <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/messages" className="relative w-9 h-9 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 transition-all active:scale-95">
              <MessageCircle className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-taniga-danger rounded-full border-2 border-white"></span>
            </Link>
            <button className="relative w-9 h-9 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 transition-all active:scale-95">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-taniga-danger rounded-full border-2 border-white"></span>
            </button>
          </div>
        </div>
        <div className="relative group">
          <input 
            type="text" 
            placeholder="Cari sayuran segar, kubis, wortel..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearch}
            className="w-full bg-gray-50 border border-gray-100 text-sm py-3 pl-10 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all duration-300"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 group-focus-within:text-taniga-emerald transition-colors" />
        </div>
      </div>

      <div className="p-4 md:p-8 space-y-8">
        
        {/* Premium Hero Banner */}
        <div className="w-full h-60 md:h-80 rounded-[32px] overflow-hidden relative group cursor-pointer shadow-xl shadow-emerald-900/5 transition-all duration-500 hover:shadow-emerald-900/10">
          <Image 
            src={bannerImg} 
            alt="Hero Banner" 
            fill
            priority
            className="absolute inset-0 object-cover group-hover:scale-[1.03] transition-transform duration-1000 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/60 to-transparent"></div>
          <div className="absolute inset-0 p-8 md:p-12 flex flex-col justify-center">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-taniga-emerald/90 to-emerald-500/90 backdrop-blur-md text-white text-[9px] md:text-xs font-black rounded-full w-max mb-4 uppercase tracking-widest border border-white/20 shadow-md">
              <Sparkles className="w-3 h-3 text-white animate-spin" /> {badgeText}
            </span>
            <h2 
              className="text-2xl md:text-5xl font-extrabold font-poppins text-white leading-tight mb-3 max-w-sm md:max-w-2xl drop-shadow-md"
              dangerouslySetInnerHTML={{ __html: titleText }}
            />
            <p className="text-gray-300 text-xs md:text-sm mb-6 max-w-xs md:max-w-lg leading-relaxed opacity-95">
              {subtitleText}
            </p>
            <button 
              onClick={() => router.push('/categories')}
              className="bg-white text-taniga-pine px-6 py-3 rounded-2xl text-xs md:text-sm font-bold w-max hover:bg-taniga-mint transition-all flex items-center gap-2 shadow-lg hover:translate-x-1 active:scale-95"
            >
              {buttonText} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Promo Section */}
        {promoData.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg md:text-2xl font-extrabold font-poppins text-gray-800 tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-6 bg-taniga-emerald rounded-full"></span>
                Penawaran Spesial B2B
              </h3>
            </div>
            <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide snap-x">
              {promoData.map((promo, i) => {
                let imgUrl = "";
                if (promo.image) {
                  if (typeof promo.image === "string") {
                    imgUrl = promo.image;
                  } else if (promo.image.asset) {
                    try {
                      imgUrl = urlFor(promo.image).url();
                    } catch {
                      imgUrl = "https://images.unsplash.com/photo-1559103524-814cb2091bf2?auto=format&fit=crop&w=400&q=80";
                    }
                  }
                }
                return (
                  <div key={i} className="snap-start min-w-[280px] md:min-w-[340px] h-36 md:h-44 rounded-3xl overflow-hidden relative group cursor-pointer shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
                    <Image 
                      src={imgUrl || "https://images.unsplash.com/photo-1559103524-814cb2091bf2?auto=format&fit=crop&w=400&q=80"} 
                      alt={promo.title || "Promo"} 
                      fill
                      sizes="(max-width: 768px) 80vw, 340px"
                      className="absolute inset-0 object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950/90 via-gray-900/30 to-transparent"></div>
                    <div className="absolute inset-0 p-4 md:p-6 flex items-end">
                      <h4 className="text-white font-extrabold font-poppins text-xs md:text-lg leading-snug drop-shadow-sm">
                        {promo.title}
                      </h4>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Product Grid Section */}
        <div className="space-y-6">
          <div className="flex items-end justify-between">
            <div className="space-y-1">
              <h3 className="text-lg md:text-2xl font-extrabold font-poppins text-gray-800 tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-6 bg-taniga-emerald rounded-full"></span>
                Katalog Pilihan
              </h3>
              <p className="text-xs md:text-sm text-gray-400 font-medium">Panen sayur segar hari ini dari kemitraan koperasi.</p>
            </div>
            <button 
              onClick={() => router.push("/categories")}
              className="text-xs md:text-sm text-taniga-emerald font-bold hover:text-taniga-pine transition-colors flex items-center gap-1 group"
            >
              Lihat Semua <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
          
          {loadingProducts ? (
            /* Premium Shimmer Skeleton Loader */
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="bg-white border border-gray-100 rounded-3xl p-4 space-y-4 animate-pulse">
                  <div className="w-full aspect-square bg-gray-100 rounded-2xl"></div>
                  <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="h-5 bg-gray-100 rounded w-1/3"></div>
                    <div className="w-8 h-8 bg-gray-100 rounded-full"></div>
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
                  className="bg-white border border-gray-100/70 rounded-3xl p-3 md:p-4 shadow-sm hover:shadow-xl hover:shadow-emerald-950/[0.04] hover:-translate-y-1.5 hover:border-emerald-500/10 transition-all duration-300 relative group flex flex-col h-full cursor-pointer"
                >
                  {product.discount && (
                    <div className="absolute top-4 left-4 bg-red-500 text-white text-[9px] font-black px-2.5 py-1 rounded-full z-10 shadow-md uppercase tracking-wider">
                      {product.discount}
                    </div>
                  )}
                  
                  {/* Image Container */}
                  <div className="w-full aspect-square bg-gray-50/50 rounded-2xl mb-4 relative overflow-hidden shadow-inner border border-gray-50">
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
                      <div className="flex items-center gap-1.5 mb-2">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="text-[10px] font-bold text-gray-700">{product.rating || "4.8"}</span>
                        <span className="text-[10px] text-gray-400 font-medium">| {product.sold || "50+"} Terjual</span>
                      </div>
                      <h4 className="font-extrabold text-sm md:text-base text-gray-800 leading-snug mb-1.5 line-clamp-2 group-hover:text-taniga-emerald transition-colors">
                        {product.name}
                      </h4>
                      <p className="text-[10px] text-gray-400 mb-1 flex items-center gap-1 font-semibold">
                        <MapPin className="w-3 h-3 text-gray-400" /> {product.location || "Kab. Malang"}
                      </p>
                      <p className="text-[10px] text-emerald-600 mb-3 flex items-center gap-1 font-bold">
                        <ShoppingBag className="w-3 h-3" /> {product.supplierName || "Koperasi Tani Mitra"}
                      </p>
                    </div>
                    
                    <div className="flex items-end justify-between pt-3 border-t border-gray-50 h-16">
                      <div>
                        <span className="block font-black font-poppins text-base md:text-lg text-taniga-pine leading-none mb-1">
                          Rp {Number(product.price).toLocaleString("id-ID")}
                        </span>
                        <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">{product.weight || product.unit || "1 Kg"}</span>
                      </div>
                      {cartItems[product.id] > 0 ? (
                        <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200/80 rounded-full p-1 shadow-sm" onClick={(e) => e.stopPropagation()}>
                          <button 
                            onClick={(e) => handleUpdateCart(e, product, -1)}
                            className="w-7 h-7 flex items-center justify-center text-gray-600 font-bold hover:bg-gray-200 rounded-full transition-colors active:scale-90"
                          >-</button>
                          <span className="text-xs font-extrabold w-5 text-center text-gray-800">{cartItems[product.id]}</span>
                          <button 
                            onClick={(e) => handleUpdateCart(e, product, 1)}
                            className="w-7 h-7 flex items-center justify-center bg-taniga-emerald text-white font-bold hover:bg-taniga-pine rounded-full transition-all shadow-sm shadow-emerald-500/20 active:scale-90"
                          >+</button>
                        </div>
                      ) : (
                        <button 
                          onClick={(e) => handleUpdateCart(e, product, 1)}
                          className="w-9 h-9 md:w-10 md:h-10 bg-taniga-mint text-taniga-pine rounded-2xl flex items-center justify-center hover:bg-taniga-emerald hover:text-white transition-all shadow-sm hover:shadow-emerald-500/10 active:scale-95"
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
                  <div className="w-16 h-16 bg-gray-50 rounded-3xl flex items-center justify-center mb-4 border border-gray-100 shadow-inner">
                    <Search className="w-6 h-6 text-gray-300" />
                  </div>
                  <h4 className="font-extrabold text-gray-800 text-base">Katalog Kosong</h4>
                  <p className="text-sm text-gray-400 mt-1">Saat ini belum ada produk segar yang dapat ditampilkan.</p>
                </div>
              )}
            </div>
          )}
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
