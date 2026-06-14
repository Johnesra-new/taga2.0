"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { Star, MessageCircle, Plus } from "lucide-react";
import Image from "next/image";
import { useState, useEffect } from "react";
import { collection, getDocs, doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/components/ToastProvider";

export default function StoreProfilePage({ params }: { params: { id: string } }) {
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("Halaman Utama");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "products"));
        if (!querySnapshot.empty) {
          const fetchedProducts = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setProducts(fetchedProducts as any);
        }
      } catch (error) {
        console.error("Gagal mengambil produk:", error);
      }
    };
    fetchProducts();
  }, []);

  const handleUpdateCart = async (e: React.MouseEvent, product: any) => {
    e.stopPropagation();
    if (!user) {
      showToast("Silakan masuk (login) terlebih dahulu", "error");
      return;
    }
    try {
      await setDoc(doc(db, `users/${user.uid}/cart`, product.id.toString()), {
        ...product,
        qty: 1,
        addedAt: new Date().toISOString()
      }, { merge: true });
      showToast("Produk ditambahkan ke keranjang", "success");
    } catch (error) {
      console.error("Gagal update keranjang:", error);
      showToast("Gagal update keranjang", "error");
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
                    <span className="text-2xl font-bold text-taniga-pine">G</span>
                  </div>
                  <div className="absolute -bottom-2 -left-1 bg-taniga-emerald text-white text-[10px] font-bold px-2 py-0.5 rounded-sm">
                    Star+
                  </div>
                </div>
                <div className="z-10">
                  <h1 className="text-lg font-bold text-white mb-1">Gallery Rajutku</h1>
                  <p className="text-xs text-white/80 mb-3">Aktif 5 jam lalu</p>
                  <div className="flex gap-2">
                    <button className="flex items-center gap-1.5 px-4 py-1.5 border border-white/40 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition-colors backdrop-blur-sm">
                      <Plus className="w-3.5 h-3.5" /> Ikuti
                    </button>
                    <button className="flex items-center gap-1.5 px-4 py-1.5 border border-white/40 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition-colors backdrop-blur-sm">
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Store Stats */}
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-8 text-sm">
                {(() => {
                  const stats = {
                    productsCount: products.length || 26,
                    followersCount: 4900,
                    followingCount: 3,
                    rating: 4.5,
                    ratingCount: 34300,
                    chatPerformance: 87,
                    joined: "25 Bulan Lalu",
                    favoritesCount: 0 // Misal 0, tidak ditampilkan
                  };

                  const formatNum = (num: number) => num > 1000 ? (num/1000).toFixed(1).replace('.0', '') + 'RB' : num;

                  return (
                    <>
                      {stats.productsCount > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg> Produk:</span>
                          <span className="font-bold text-taniga-emerald">{formatNum(stats.productsCount)}</span>
                        </div>
                      )}
                      {stats.followersCount > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg> Pengikut:</span>
                          <span className="font-bold text-taniga-emerald">{formatNum(stats.followersCount)}</span>
                        </div>
                      )}
                      {stats.followingCount > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg> Mengikuti:</span>
                          <span className="font-bold text-taniga-emerald">{formatNum(stats.followingCount)}</span>
                        </div>
                      )}
                      {stats.ratingCount > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 w-28 flex items-center gap-2"><Star className="w-4 h-4" /> Penilaian:</span>
                          <span className="font-bold text-taniga-emerald">{stats.rating} ({formatNum(stats.ratingCount)} Penilaian)</span>
                        </div>
                      )}
                      {stats.chatPerformance > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 w-28 flex items-center gap-2"><MessageCircle className="w-4 h-4" /> Performa Chat:</span>
                          <span className="font-bold text-taniga-emerald">{stats.chatPerformance}% (Hitungan Jam)</span>
                        </div>
                      )}
                      {stats.joined && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 w-28 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Bergabung:</span>
                          <span className="font-bold text-taniga-emerald">{stats.joined}</span>
                        </div>
                      )}
                      {stats.favoritesCount > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500 w-28 flex items-center gap-2"><Star className="w-4 h-4" /> Favorit:</span>
                          <span className="font-bold text-taniga-emerald">{formatNum(stats.favoritesCount)}</span>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex overflow-x-auto hide-scrollbar border-t border-gray-100 bg-white">
              {['Halaman Utama', 'Semua Produk', 'Sayuran', 'Buah-buahan', 'Biji-bijian', 'Daging'].map((tab) => (
                <button 
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-4 whitespace-nowrap text-sm font-bold border-b-2 transition-colors ${activeTab === tab ? 'text-taniga-emerald border-taniga-emerald' : 'text-gray-600 border-transparent hover:text-taniga-emerald'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="mt-6 p-4 md:p-0">
            <h2 className="text-lg font-bold text-gray-800 mb-4 uppercase tracking-wide">PILIHAN PRODUK</h2>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {products.map((product) => (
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
            </div>
          </div>
          
        </div>
      </div>
    </ResponsiveLayout>
  );
}
