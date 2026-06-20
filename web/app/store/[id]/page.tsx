"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { Star, MessageCircle, Plus, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useState, useEffect, use } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/components/ToastProvider";
import { getOrCreateChat } from "@/lib/chat";
import ProductDetailModal from "@/components/ProductDetailModal";

import { useRouter } from "next/navigation";

export default function StoreProfilePage(props: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const params = use(props.params);
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [storeData, setStoreData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("Halaman Utama");
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  useEffect(() => {
    if (user && params.id) {
      const checkFav = async () => {
        const { data, error } = await supabase
          .from("favorites")
          .select("*")
          .eq("user_id", user.id)
          .eq("supplier_id", params.id);
        setIsFavorite(!error && data && data.length > 0);
      };
      checkFav();
    }

    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("supplier_id", params.id);
      if (!error && data) {
        const fetchedProducts = data.map((d: any) => ({
          id: d.id,
          name: d.name,
          description: d.description,
          price: d.price,
          stock: d.stock,
          images: d.images,
          image: d.images?.[0] || "",
          category: d.category,
          weight: d.weight,
          supplierId: d.supplier_id,
          createdAt: d.created_at,
        }));
        setProducts(fetchedProducts);
      }
    };
    fetchProducts();

    const channelProducts = supabase
      .channel(`public:products:supplier_id=eq.${params.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
          filter: `supplier_id=eq.${params.id}`,
        },
        () => {
          fetchProducts();
        }
      )
      .subscribe();

    const fetchStoreData = async () => {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", params.id)
        .single();
      if (!error && data) {
        setStoreData({
          ...data,
          displayName: data.name,
          storeName: data.name,
          profileImage: data.profile_image,
          followersCount: data.followers_count,
          joined: data.created_at ? new Date(data.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long' }) : "Baru",
        });
      }
    };
    fetchStoreData();

    const channelStore = supabase
      .channel(`public:users:id=eq.${params.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "users",
          filter: `id=eq.${params.id}`,
        },
        () => {
          fetchStoreData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channelProducts);
      supabase.removeChannel(channelStore);
    };
  }, [params.id, user]);

  const filteredProducts = activeTab === "Halaman Utama" || activeTab === "Semua Produk" 
    ? products 
    : products.filter((p) => p.category?.toLowerCase() === activeTab.toLowerCase());

  const toggleFavorite = async () => {
    if (!user) {
      showToast("Anda harus login untuk memfavoritkan toko.", "error");
      return;
    }
    try {
      if (isFavorite) {
        await supabase
          .from("favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("supplier_id", params.id);
        
        const { data: store } = await supabase
          .from("users")
          .select("followers_count")
          .eq("id", params.id)
          .single();
        if (store) {
          await supabase
            .from("users")
            .update({ followers_count: Math.max(0, (store.followers_count || 0) - 1) })
            .eq("id", params.id);
        }
        setIsFavorite(false);
      } else {
        await supabase
          .from("favorites")
          .insert({
            user_id: user.id,
            supplier_id: params.id,
          });
        
        const { data: store } = await supabase
          .from("users")
          .select("followers_count")
          .eq("id", params.id)
          .single();
        if (store) {
          await supabase
            .from("users")
            .update({ followers_count: (store.followers_count || 0) + 1 })
            .eq("id", params.id);
        }
        setIsFavorite(true);
      }
    } catch (error) {
      console.error("Gagal update favorit:", error);
    }
  };

  const handleChatClick = async () => {
    if (!user) {
      showToast("Silakan login untuk chat.", "error");
      return;
    }
    try {
      const storeName = storeData?.displayName || storeData?.supplierName || storeData?.name || storeData?.storeName || "Koperasi Tani Makmur";
      const chatId = await getOrCreateChat(user.id, params.id, storeName, user.user_metadata?.full_name || "Pembeli");
      router.push(`/messages/${chatId}`);
    } catch {
      showToast("Gagal memulai chat", "error");
    }
  };

  const formatNum = (num: number) => num > 1000 ? (num/1000).toFixed(1).replace('.0', '') + 'RB' : num;

  const stats = {
    productsCount: products.length || 0,
    followersCount: storeData?.followersCount || 0,
    followingCount: storeData?.followingCount || 0,
    rating: storeData?.rating || 0,
    ratingCount: storeData?.ratingCount || 0,
    chatPerformance: storeData?.chatPerformance || 0,
    joined: storeData?.joined || storeData?.createdAt || "Baru",
    favoritesCount: storeData?.favoritesCount || 0 
  };

  const storeNameDisplay = storeData?.displayName || storeData?.supplierName || storeData?.name || storeData?.storeName || "Koperasi Tani Makmur";
  const storeProfileImage = storeData?.profileImage || "";

  // Helper to render store avatar
  const renderAvatar = (size: "sm" | "md" | "lg") => {
    const sizeClasses = { sm: "w-14 h-14", md: "w-20 h-20", lg: "w-14 h-14" };
    const textSize = { sm: "text-2xl", md: "text-2xl", lg: "text-2xl" };
    
    return (
      <div className={`${sizeClasses[size]} rounded-full bg-white flex items-center justify-center border-2 border-white overflow-hidden shrink-0 shadow-md`}>
        {storeProfileImage ? (
          storeProfileImage.startsWith("data:") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={storeProfileImage} alt="Profil Toko" className="w-full h-full object-cover" />
          ) : (
            <Image src={storeProfileImage} alt="Profil Toko" width={80} height={80} className="object-cover w-full h-full" />
          )
        ) : (
          <span className={`${textSize[size]} font-bold text-taniga-pine`}>
            {storeNameDisplay.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
    );
  };

  return (
    <ResponsiveLayout>
      <div className="bg-gray-50 md:bg-gray-50 min-h-screen pb-12">
        <div className="max-w-7xl mx-auto">
          
          {/* Mobile Header Image Background */}
          <div className="md:hidden relative w-full h-[200px] bg-taniga-pine overflow-hidden">
            <Image 
              src={storeData?.banner || "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80"} 
              alt="Store Banner" 
              fill 
              className="object-cover opacity-60" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
            
            {/* Store Info Overlay */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                {renderAvatar("sm")}
                <div>
                  <h1 className="text-base font-bold text-white flex items-center gap-1 line-clamp-1">
                    {storeNameDisplay} <ChevronRight className="w-4 h-4" />
                  </h1>
                  <div className="flex items-center gap-2 text-[11px] text-white/90 mt-0.5 font-medium">
                    <span className="flex items-center gap-0.5 text-orange-400"><Star className="w-3 h-3 fill-orange-400" /> {stats.rating || "0"}</span>
                    <span className="text-white/50">|</span>
                    <span>{formatNum(stats.followersCount)} Pengikut</span>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-2 shrink-0">
                <button onClick={toggleFavorite} className="flex items-center justify-center gap-1 px-3 py-1.5 border border-white/60 text-white text-[10px] font-bold rounded-lg transition-colors backdrop-blur-sm bg-white/10 active:bg-white/20">
                  <Plus className="w-3 h-3" /> {isFavorite ? "Mengikuti" : "Ikuti"}
                </button>
                <button onClick={handleChatClick} className="flex items-center justify-center gap-1 px-3 py-1.5 border border-white/60 text-white text-[10px] font-bold rounded-lg transition-colors backdrop-blur-sm bg-white/10 active:bg-white/20">
                  <MessageCircle className="w-3 h-3" /> Chat
                </button>
              </div>
            </div>
          </div>

          {/* Store Header Container (Desktop & Tablet) */}
          <div className="hidden md:block bg-white md:mt-4 md:rounded-xl border-b md:border border-gray-200 overflow-hidden shadow-sm">
            
            {/* Top Info Section */}
            <div className="p-6 md:p-8 flex flex-col lg:flex-row gap-8 items-start lg:items-center">
              
              {/* Left: Card Background */}
              <div className="bg-taniga-pine rounded-xl p-6 flex items-center gap-5 w-full lg:w-[400px] shrink-0 text-white relative overflow-hidden shadow-md">
                <div className="absolute top-0 right-0 opacity-10">
                  <svg width="150" height="150" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                  </svg>
                </div>
                
                <div className="relative z-10">
                  {renderAvatar("md")}
                </div>
                <div className="z-10">
                  <h1 className="text-lg font-bold text-white mb-1">{storeNameDisplay}</h1>
                  <p className="text-xs text-white/80 mb-3">Aktif {storeData?.lastActive || "baru-baru ini"}</p>
                  <div className="flex gap-2">
                    <button onClick={toggleFavorite} className="flex items-center gap-1.5 px-4 py-1.5 border border-white/40 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition-colors backdrop-blur-sm">
                      <Plus className="w-3.5 h-3.5" /> {isFavorite ? "Mengikuti" : "Ikuti"}
                    </button>
                    <button 
                      onClick={handleChatClick}
                      className="flex items-center gap-1.5 px-4 py-1.5 border border-white/40 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition-colors backdrop-blur-sm"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Store Stats */}
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-8 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28">Produk:</span>
                  <span className="font-bold text-taniga-emerald">{formatNum(stats.productsCount)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28">Pengikut:</span>
                  <span className="font-bold text-taniga-emerald">{formatNum(stats.followersCount)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28">Mengikuti:</span>
                  <span className="font-bold text-taniga-emerald">{formatNum(stats.followingCount)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28">Penilaian:</span>
                  <span className="font-bold text-taniga-emerald">{stats.rating} ({formatNum(stats.ratingCount)} Penilaian)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28">Performa Chat:</span>
                  <span className="font-bold text-taniga-emerald">{stats.chatPerformance}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28">Bergabung:</span>
                  <span className="font-bold text-taniga-emerald">{stats.joined}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28">Favorit:</span>
                  <span className="font-bold text-taniga-emerald">{formatNum(stats.favoritesCount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs Navigation */}
          <div className="bg-white border-b border-gray-100 flex overflow-x-auto hide-scrollbar md:rounded-b-xl shadow-sm">
            {(() => {
              const uniqueCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
              const tabs = ['Halaman Utama', 'Semua Produk', ...uniqueCategories];
              
              return tabs.map((tab) => (
                <button 
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-3 md:px-6 md:py-4 whitespace-nowrap text-sm font-bold border-b-2 transition-colors flex-1 text-center ${activeTab === tab ? 'text-taniga-emerald border-taniga-emerald' : 'text-gray-500 border-transparent hover:text-taniga-emerald'}`}
                >
                  {tab}
                </button>
              ));
            })()}
          </div>

          {/* Announcement Card (Mobile Only on Halaman Utama) */}
          {activeTab === 'Halaman Utama' && (
            <div className="md:hidden mx-4 mt-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 text-sm text-gray-700 leading-relaxed">
              Selamat datang di toko <span className="font-bold text-taniga-emerald">{storeNameDisplay}</span>. 
              Temukan produk segar berkualitas langsung dari petani lokal!
            </div>
          )}

          {/* Main Content Area */}
          <div className="mt-4 md:mt-6 px-4 md:px-0">
            <div className="bg-white rounded-3xl md:rounded-none md:bg-transparent shadow-sm md:shadow-none p-4 md:p-0 border border-gray-100 md:border-none">
              
              <h2 className="text-base md:text-lg font-bold text-gray-800 mb-4 capitalize md:uppercase tracking-wide">
                Produk Terlaris
              </h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
                {filteredProducts.map((product, index) => {
                  const productImg = product.images?.[0] || product.image;
                  const isBase64 = productImg?.startsWith("data:");
                  
                  return (
                    <div 
                      key={product.id} 
                      onClick={() => setSelectedProduct(product)}
                      className="bg-white border-b md:border border-gray-100 md:rounded-xl pb-4 pt-1 md:p-3 shadow-none md:shadow-sm hover:shadow-md md:hover:-translate-y-1 transition-all duration-300 relative group flex flex-row md:flex-col items-start md:items-stretch cursor-pointer gap-4 md:gap-0"
                    >
                      {/* TOP Badge (Mobile only) */}
                      <div className="md:hidden absolute top-1 left-0 bg-orange-500 text-white text-[10px] font-bold px-1.5 py-1 rounded-br-lg rounded-tl-lg z-10 flex flex-col items-center leading-tight shadow-sm">
                        <span>TOP</span>
                        <span className="text-xs">{index + 1}</span>
                      </div>

                      {product.discount && (
                        <div className="hidden md:block absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-sm z-10 uppercase">
                          {product.discount}
                        </div>
                      )}
                      
                      {/* Image */}
                      <div className="w-24 h-24 md:w-full md:aspect-square bg-gray-50 rounded-xl mb-0 md:mb-3 relative overflow-hidden shrink-0 border border-gray-100/50">
                        {isBase64 ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={productImg} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out" />
                        ) : (
                          <Image 
                            src={productImg} 
                            alt={product.name} 
                            fill
                            className="absolute inset-0 object-cover group-hover:scale-110 transition-transform duration-700 ease-out" 
                          />
                        )}
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 flex flex-col justify-between h-24 md:h-auto py-0.5 md:py-0">
                        <div>
                          <h4 className="font-medium md:font-semibold text-sm md:text-xs text-gray-800 leading-tight mb-1 md:mb-1 line-clamp-2">{product.name}</h4>
                          
                          {/* Sold tag for mobile */}
                          <div className="md:hidden mt-2 mb-1">
                            <span className="text-[10px] text-red-500 bg-red-50 px-2 py-0.5 rounded border border-red-100 font-medium">
                              Terjual/Bulan: {product.sold || 0}
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex items-end justify-between pt-0 md:pt-2 md:mt-2 md:border-t md:border-gray-100 w-full">
                          <div className="w-full flex md:flex-col items-center md:items-start justify-between">
                            <span className="block font-bold font-poppins text-sm md:text-sm text-orange-600 md:text-taniga-pine">{product.price}</span>
                            <span className="hidden md:block text-[10px] text-gray-400">{product.sold} Terjual</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                {filteredProducts.length === 0 && (
                  <div className="col-span-full py-10 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                      <Star className="w-6 h-6 text-gray-300" />
                    </div>
                    <h4 className="font-bold text-gray-800">Tidak ada produk</h4>
                    <p className="text-sm text-gray-500">Kategori ini belum memiliki produk.</p>
                  </div>
                )}
              </div>
            </div>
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
