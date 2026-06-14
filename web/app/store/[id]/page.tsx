"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { Star, MessageCircle, Plus } from "lucide-react";
import Image from "next/image";
import { useState, useEffect, use } from "react";
import { collection, doc, query, where, onSnapshot, getDocs, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/components/ToastProvider";
import { getOrCreateChat } from "@/lib/chat";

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

  useEffect(() => {
    if (user && params.id) {
      const checkFav = async () => {
        const favDoc = await getDocs(query(collection(db, `users/${user.uid}/favorites`), where("supplierId", "==", params.id)));
        setIsFavorite(!favDoc.empty);
      };
      checkFav();
    }
    // Realtime listener untuk produk toko ini
    const q = query(collection(db, "products"), where("supplierId", "==", params.id));
    const unsubscribeProducts = onSnapshot(q, (snapshot) => {
      const fetchedProducts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setProducts(fetchedProducts);
    }, (error) => {
      console.error("Gagal mengambil produk:", error);
    });

    // Realtime listener untuk data toko/user
    const unsubscribeStore = onSnapshot(doc(db, "users", params.id), (docSnap) => {
      if (docSnap.exists()) {
        setStoreData(docSnap.data());
      }
    }, (error) => {
      console.error("Gagal mengambil data toko:", error);
    });

    return () => {
      unsubscribeProducts();
      unsubscribeStore();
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
      const favRef = doc(db, `users/${user.uid}/favorites`, params.id);
      if (isFavorite) {
        await setDoc(favRef, { deleted: true }, { merge: true });
        setIsFavorite(false);
      } else {
        await setDoc(favRef, {
          supplierId: params.id,
          supplierName: storeData?.displayName || storeData?.supplierName || storeData?.name || "Koperasi Tani Makmur",
          addedAt: new Date().toISOString()
        });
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
      const storeName = storeData?.displayName || storeData?.supplierName || storeData?.name || "Koperasi Tani Makmur";
      const chatId = await getOrCreateChat(user.uid, params.id, storeName, user.displayName || "Pembeli");
      router.push(`/messages/${chatId}`);
    } catch {
      showToast("Gagal memulai chat", "error");
    }
  };

  return (
    <ResponsiveLayout>
      <div className="bg-gray-50 min-h-screen pb-12">
        <div className="max-w-7xl mx-auto">
          {/* Store Header Container */}
          <div className="bg-white md:mt-4 md:rounded-xl border-b md:border border-gray-200 overflow-hidden shadow-sm">
            
            {/* Top Info Section */}
            <div className="p-6 md:p-8 flex flex-col lg:flex-row gap-8 items-start lg:items-center">
              
              {/* Left: Card Background (Taniga Pine) */}
              <div className="bg-taniga-pine rounded-xl p-6 flex items-center gap-5 w-full lg:w-[400px] shrink-0 text-white relative overflow-hidden shadow-md">
                {/* Background Pattern */}
                <div className="absolute top-0 right-0 opacity-10">
                  <svg width="150" height="150" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                  </svg>
                </div>
                
                <div className="relative z-10">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center border-2 border-white overflow-hidden shrink-0 shadow-sm">
                    <span className="text-2xl font-bold text-taniga-pine">
                      {(storeData?.displayName || storeData?.supplierName || storeData?.name || "Koperasi Tani Makmur").charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="absolute -bottom-2 -left-1 bg-taniga-emerald text-white text-[10px] font-bold px-2 py-0.5 rounded-sm">
                    Star+
                  </div>
                </div>
                <div className="z-10">
                  <h1 className="text-lg font-bold text-white mb-1">{storeData?.displayName || storeData?.supplierName || storeData?.name || "Koperasi Tani Makmur"}</h1>
                  <p className="text-xs text-white/80 mb-3">Aktif {storeData?.lastActive || "5 jam lalu"}</p>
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
                {(() => {
                  const stats = {
                    productsCount: products.length || 0,
                    followersCount: storeData?.followersCount || 0,
                    followingCount: storeData?.followingCount || 0,
                    rating: storeData?.rating || 0,
                    ratingCount: storeData?.ratingCount || 0,
                    chatPerformance: storeData?.chatPerformance || 0,
                    joined: storeData?.joined || "Baru",
                    favoritesCount: storeData?.favoritesCount || 0 
                  };

                  const formatNum = (num: number) => num > 1000 ? (num/1000).toFixed(1).replace('.0', '') + 'RB' : num;

                  return (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg> Produk:</span>
                        <span className="font-bold text-taniga-emerald">{formatNum(stats.productsCount)}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg> Pengikut:</span>
                        <span className="font-bold text-taniga-emerald">{formatNum(stats.followersCount)}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg> Mengikuti:</span>
                        <span className="font-bold text-taniga-emerald">{formatNum(stats.followingCount)}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 w-28 flex items-center gap-2"><Star className="w-4 h-4" /> Penilaian:</span>
                        <span className="font-bold text-taniga-emerald">{stats.rating} ({formatNum(stats.ratingCount)} Penilaian)</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 w-28 flex items-center gap-2"><MessageCircle className="w-4 h-4" /> Performa Chat:</span>
                        <span className="font-bold text-taniga-emerald">{stats.chatPerformance}%</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Bergabung:</span>
                        <span className="font-bold text-taniga-emerald">{stats.joined}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 w-28 flex items-center gap-2"><Star className="w-4 h-4" /> Favorit:</span>
                        <span className="font-bold text-taniga-emerald">{formatNum(stats.favoritesCount)}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex overflow-x-auto hide-scrollbar border-t border-gray-100 bg-white">
              {(() => {
                const uniqueCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
                const tabs = ['Halaman Utama', 'Semua Produk', ...uniqueCategories];
                
                return tabs.map((tab) => (
                  <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-6 py-4 whitespace-nowrap text-sm font-bold border-b-2 transition-colors ${activeTab === tab ? 'text-taniga-emerald border-taniga-emerald' : 'text-gray-600 border-transparent hover:text-taniga-emerald'}`}
                  >
                    {tab}
                  </button>
                ));
              })()}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="mt-6 p-4 md:p-0">
            <h2 className="text-lg font-bold text-gray-800 mb-4 uppercase tracking-wide">PILIHAN PRODUK</h2>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredProducts.map((product) => (
                <div 
                  key={product.id} 
                  className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 relative group flex flex-col cursor-pointer"
                >
                  {product.discount && (
                    <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-sm z-10 uppercase">
                      {product.discount}
                    </div>
                  )}
                  
                  <div className="w-full aspect-square bg-gray-50 rounded-lg mb-3 relative overflow-hidden">
                    <Image 
                      src={product.image} 
                      alt={product.name} 
                      fill
                      className="absolute inset-0 object-cover group-hover:scale-110 transition-transform duration-700 ease-out" 
                    />
                  </div>
                  
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-semibold text-xs text-gray-800 leading-snug mb-1 line-clamp-2">{product.name}</h4>
                    </div>
                    
                    <div className="flex items-end justify-between pt-2 mt-2 border-t border-gray-100">
                      <div>
                        <span className="block font-bold font-poppins text-sm text-taniga-pine">{product.price}</span>
                        <span className="block text-[10px] text-gray-400 text-right">{product.sold} Terjual</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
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
    </ResponsiveLayout>
  );
}
