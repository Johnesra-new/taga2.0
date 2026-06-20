"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { Search, ShoppingCart, Star, Sparkles, MapPin, ChevronLeft } from "lucide-react";
import Image from "next/image";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ProductDetailModal from "@/components/ProductDetailModal";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";

const DUMMY_CATEGORIES = [
  { name: "Semua", icon: "📦" },
  { name: "Sayuran", icon: "🥬" },
  { name: "Buah", icon: "🍎" },
  { name: "Beras", icon: "🍚" },
  { name: "Bumbu", icon: "🧄" },
  { name: "Daging", icon: "🥩" },
];

function CategoriesContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const router = useRouter();
  const { showToast } = useToast();

  const handleUpdateCart = async (e: React.MouseEvent, product: any) => {
    e.stopPropagation();
    if (!user) {
      router.push("/account");
      return;
    }
    try {
      const { error } = await supabase
        .from("cart_items")
        .upsert({
          user_id: user.id,
          product_id: product.id,
          qty: 1,
          added_at: new Date().toISOString()
        }, {
          onConflict: "user_id,product_id"
        });
      
      if (error) throw error;
      showToast("Produk berhasil ditambahkan ke keranjang!", "success");
    } catch (error) {
      console.error("Gagal menambahkan ke keranjang:", error);
      showToast("Gagal menambahkan ke keranjang", "error");
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*");
        
        if (!error && data) {
          setProducts(data);
        }
      } catch (error) {
        console.error("Gagal mengambil produk dari database:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchCategory = activeCategory === "Semua" || product.category === activeCategory;
    const matchSearch = product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        product.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <ResponsiveLayout>
      {/* Glassmorphic Search Header */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-30 px-4 pt-6 pb-4 border-b border-gray-100 shadow-[0_4px_30px_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 active:scale-95 transition-all">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold font-poppins text-gray-800 tracking-tight">Jelajah Komoditas</h1>
            <p className="text-xs text-gray-400 font-semibold">Cari komoditas pertanian terbaik</p>
          </div>
        </div>
        <div className="relative group">
          <input 
            type="text" 
            placeholder="Cari kubis, bawang merah, beras organik..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-50 border border-gray-100 text-sm py-3.5 pl-11 pr-4 rounded-2xl outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all duration-300"
          />
          <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-3.5 group-focus-within:text-taniga-emerald transition-colors" />
        </div>
      </div>

      <div className="p-4 md:p-8 space-y-8">
        {/* Categories Carousel */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-taniga-emerald animate-pulse" />
            Kategori Unggulan
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
            {DUMMY_CATEGORIES.map((category, index) => (
              <button
                key={index}
                onClick={() => setActiveCategory(category.name)}
                className={`flex flex-col items-center justify-center min-w-[76px] md:min-w-[90px] h-22 md:h-26 rounded-[24px] border transition-all duration-300 ${
                  activeCategory === category.name 
                  ? "bg-gradient-to-br from-taniga-emerald to-emerald-600 text-white border-transparent shadow-lg shadow-emerald-500/20 transform -translate-y-1" 
                  : "bg-white text-gray-600 border-gray-100/80 hover:border-emerald-500/10 hover:bg-emerald-50/10 hover:-translate-y-0.5"
                }`}
              >
                <span className="text-2xl md:text-3xl mb-1.5">{category.icon}</span>
                <span className={`text-[10px] md:text-xs font-extrabold ${activeCategory === category.name ? "text-white" : "text-gray-700"}`}>
                  {category.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Product List */}
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-gray-50 pb-2">
            <h2 className="text-base md:text-xl font-extrabold font-poppins text-gray-800">
              {activeCategory === "Semua" ? "Semua Komoditas" : `Kategori: ${activeCategory}`}
            </h2>
            <span className="text-[10px] md:text-xs font-bold text-slate-500 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100">{filteredProducts.length} Produk</span>
          </div>

          {loading ? (
            /* Shimmer loading */
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {[...Array(5)].map((_, idx) => (
                <div key={idx} className="bg-white border border-gray-100 rounded-3xl p-4 space-y-3 animate-pulse">
                  <div className="w-full aspect-square bg-gray-50 rounded-2xl"></div>
                  <div className="h-4 bg-gray-50 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-50 rounded w-1/2"></div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="h-4 bg-gray-50 rounded w-1/3"></div>
                    <div className="w-8 h-8 bg-gray-50 rounded-full"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map((product) => (
                <div 
                  key={product.id} 
                  onClick={() => setSelectedProduct(product)}
                  className="bg-white border border-gray-100/85 rounded-[28px] p-3 shadow-sm hover:shadow-xl hover:shadow-emerald-950/[0.03] hover:-translate-y-1.5 hover:border-emerald-500/10 transition-all duration-300 relative group flex flex-col h-full cursor-pointer"
                >
                  {product.discount && (
                    <div className="absolute top-4 left-4 bg-red-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full z-10 shadow-sm uppercase tracking-wider">
                      {product.discount}
                    </div>
                  )}
                  
                  <div className="w-full aspect-square bg-gray-50/50 rounded-2xl mb-3 relative overflow-hidden shadow-inner">
                    <Image 
                      src={product.image_url || product.image} 
                      alt={product.name} 
                      fill
                      sizes="(max-width: 768px) 50vw, 20vw"
                      className="absolute inset-0 object-cover group-hover:scale-105 transition-transform duration-700 ease-out" 
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-slate-900/5 transition-colors duration-300"></div>
                  </div>
                  
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1 mb-1.5">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="text-[10px] font-bold text-gray-700">{product.rating || "4.8"}</span>
                        <span className="text-[10px] text-gray-400 font-medium">| {product.sold || "50+"} Terjual</span>
                      </div>
                      <h4 className="font-extrabold text-xs md:text-sm text-gray-800 leading-snug line-clamp-2 group-hover:text-taniga-emerald transition-colors">
                        {product.name}
                      </h4>
                      <p className="text-[10px] text-gray-400 mb-1 flex items-center gap-1 mt-1 font-semibold">
                        <MapPin className="w-3 h-3 text-gray-400" /> {product.location || "Malang"}
                      </p>
                    </div>
                    
                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-gray-50">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider leading-none mb-0.5">{product.weight || product.unit || "1 Kg"}</p>
                        <p className="font-black font-poppins text-taniga-pine text-sm md:text-base leading-none">
                          Rp {Number(product.price).toLocaleString("id-ID")}
                        </p>
                      </div>
                      <button 
                        onClick={(e) => handleUpdateCart(e, product)}
                        className="w-8.5 h-8.5 bg-taniga-mint text-taniga-emerald rounded-xl flex items-center justify-center hover:bg-taniga-emerald hover:text-white transition-all shadow-sm active:scale-95"
                      >
                        <ShoppingCart className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-20 flex flex-col items-center justify-center text-center bg-gray-50 rounded-3xl border border-gray-100 border-dashed">
              <span className="text-4xl mb-3">🔍</span>
              <h3 className="text-gray-800 font-bold text-sm mb-1">Produk Tidak Ditemukan</h3>
              <p className="text-xs text-gray-400 leading-relaxed max-w-xs">Komoditas yang Anda cari belum tersedia. Coba ganti kata kunci pencarian atau ganti kategori.</p>
            </div>
          )}
        </div>
      </div>

      <ProductDetailModal 
        product={selectedProduct} 
        isOpen={!!selectedProduct} 
        onClose={() => setSelectedProduct(null)} 
      />
    </ResponsiveLayout>
  );
}

export default function Categories() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-gray-500 font-bold animate-pulse">Memuat katalog komoditas...</div>}>
      <CategoriesContent />
    </Suspense>
  );
}
