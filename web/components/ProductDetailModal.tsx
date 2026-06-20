"use client";

import { X, Star, ShoppingCart, Plus, Minus, Info, Heart, Truck, ShieldCheck, ChevronRight, MessageCircle, Share2, Copy, Check, Sparkles } from "lucide-react";
import Image from "next/image";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useToast } from "@/components/ToastProvider";
import { supabase } from "@/lib/supabase";
import { getOrCreateChat } from "@/lib/chat";

interface Product {
  id: number | string;
  name: string;
  price: string;
  priceNum?: number;
  unit: string;
  image: string;
  images?: string[];
  rating: number;
  sold: string;
  stock?: number;
  discount?: string;
  description?: string;
  supplierId?: string;
  supplierName?: string;
  category?: string;
}

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct?: (product: Product) => void;
}

export default function ProductDetailModal({ product, isOpen, onClose, onSelectProduct }: ProductDetailModalProps) {
  const { user } = useAuthStore();
  const router = useRouter();
  const { showToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [storeData, setStoreData] = useState<any>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Check favorites
  useEffect(() => {
    if (user && product?.supplierId && isOpen) {
      const checkFavorite = async () => {
        const { data, error } = await supabase
          .from("favorites")
          .select("user_id")
          .eq("user_id", user.id)
          .eq("supplier_id", product.supplierId)
          .maybeSingle();
        setIsFavorite(!!data && !error);
      };
      checkFavorite();
    }
    setSelectedImageIndex(0);
    setShowShareMenu(false);
    setLinkCopied(false);
  }, [user, product, isOpen]);

  // Realtime store stats
  useEffect(() => {
    if (isOpen && product?.supplierId) {
      const fetchStoreData = async () => {
        const { data } = await supabase
          .from("users")
          .select("*")
          .eq("id", product.supplierId)
          .single();
        if (data) {
          setStoreData(data);
        }
      };
      fetchStoreData();

      const channel = supabase
        .channel(`public:store_users:id=eq.${product.supplierId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "users",
            filter: `id=eq.${product.supplierId}`,
          },
          (payload) => {
            if (payload.new) {
              setStoreData(payload.new);
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [isOpen, product]);

  // Fetch recommendations
  useEffect(() => {
    if (isOpen && product) {
      const fetchRecommendations = async () => {
        try {
          const { data, error } = await supabase
            .from("products")
            .select("*")
            .limit(6);
          
          if (data && !error) {
            const recs = data
              .filter((d: any) => d.id !== product.id)
              .map((d: any) => ({
                id: d.id,
                name: d.name,
                price: `Rp ${Number(d.price).toLocaleString("id-ID")}`,
                priceNum: Number(d.price),
                unit: d.weight || d.unit || "Kg",
                image: d.image_url || d.image,
                rating: d.rating || 4.8,
                sold: d.sold || "50+",
                supplierId: d.supplier_id,
                supplierName: d.supplierName || "Koperasi"
              }));
            setRecommendations(recs.sort(() => 0.5 - Math.random()).slice(0, 4));
          }
        } catch (error) {
          console.error("Gagal memuat rekomendasi:", error);
        }
      };
      fetchRecommendations();
    }
  }, [isOpen, product]);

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
          .eq("supplier_id", product!.supplierId!);
        
        // Update store statistics in users table
        const newFollowers = Math.max(0, (storeData?.followers_count || 1) - 1);
        await supabase
          .from("users")
          .update({
            followers_count: newFollowers,
            favorites_count: newFollowers
          })
          .eq("id", product!.supplierId!);
        
        setIsFavorite(false);
        showToast("Toko dihapus dari favorit", "info");
      } else {
        await supabase
          .from("favorites")
          .insert({
            user_id: user.id,
            supplier_id: product!.supplierId!
          });
        
        const newFollowers = (storeData?.followers_count || 0) + 1;
        await supabase
          .from("users")
          .update({
            followers_count: newFollowers,
            favorites_count: newFollowers
          })
          .eq("id", product!.supplierId!);

        setIsFavorite(true);
        showToast("Toko berhasil ditambahkan ke favorit!", "success");
      }
    } catch (error) {
      console.error("Gagal update favorit:", error);
    }
  };

  if (!isOpen || !product) return null;

  const allImages: string[] = product.images && product.images.length > 0 
    ? product.images 
    : product.image ? [product.image] : [];
  
  const currentImage = allImages[selectedImageIndex] || product.image;
  const isBase64 = currentImage?.startsWith("data:");

  const handleBuyClick = async () => {
    if (!user) {
      router.push("/account");
      onClose();
    } else {
      setIsProcessing(true);
      try {
        const { error } = await supabase
          .from("cart_items")
          .upsert({
            user_id: user.id,
            product_id: product.id,
            qty: quantity,
            added_at: new Date().toISOString()
          }, {
            onConflict: "user_id,product_id"
          });
        
        if (error) throw error;
        showToast("Produk berhasil ditambahkan ke keranjang!", "success");
        onClose();
      } catch (error) {
        console.error("Gagal menambahkan ke keranjang:", error);
        showToast("Terjadi kesalahan saat menambahkan ke keranjang.", "error");
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleChatClick = async () => {
    if (!user) {
      showToast("Silakan login untuk chat.", "error");
      return;
    }
    try {
      const supplierId = product.supplierId || '123';
      const storeName = product.supplierName || "Koperasi Tani Makmur";
      const chatId = await getOrCreateChat(user.id, supplierId, storeName, user.email || "Pembeli");
      onClose();
      router.push(`/messages/${chatId}`);
    } catch (error) {
      console.error(error);
      showToast("Gagal memulai chat", "error");
    }
  };

  const productUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/store/${product.supplierId || ''}?product=${product.id}`
    : '';

  const shareText = `${product.name} - ${product.price}/${product.unit} di Taniga`;

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: shareText,
          url: productUrl,
        });
      } catch {
        // User cancelled
      }
    } else {
      setShowShareMenu(!showShareMenu);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(productUrl);
      setLinkCopied(true);
      showToast("Link produk berhasil disalin!", "success");
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Fallback
      const textArea = document.createElement("textarea");
      textArea.value = productUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setLinkCopied(true);
      showToast("Link produk berhasil disalin!", "success");
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const shareToWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(shareText + " " + productUrl)}`, '_blank');
  const shareToFacebook = () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`, '_blank');
  const shareToTwitter = () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(productUrl)}`, '_blank');

  const storeProfileImage = storeData?.profileImage || "";

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-hidden animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-5xl max-h-[90vh] rounded-[32px] shadow-2xl overflow-y-auto relative flex flex-col hide-scrollbar border border-gray-100 animate-in zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 z-50 w-11 h-11 bg-white/90 backdrop-blur border border-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-all shadow-sm active:scale-95"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 md:p-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            
            {/* Left: Image Gallery */}
            <div className="space-y-4">
              <div className="w-full aspect-square relative rounded-[28px] overflow-hidden bg-gray-50 border border-gray-100 shadow-inner">
                {isBase64 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={currentImage} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <Image src={currentImage} alt={product.name} fill className="object-cover" />
                )}
                {product.discount && (
                  <div className="absolute top-4 left-4 bg-red-500 text-white text-[9px] font-black px-2.5 py-1 rounded-full shadow-md uppercase tracking-wider">
                    {product.discount}
                  </div>
                )}
              </div>

              {/* Thumbnails */}
              {allImages.length > 1 && (
                <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
                  {allImages.map((img, idx) => (
                    <button 
                      key={idx} 
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`w-20 h-20 shrink-0 relative rounded-2xl overflow-hidden cursor-pointer border-2 ${idx === selectedImageIndex ? 'border-taniga-emerald' : 'border-gray-100 hover:border-gray-300'} transition-all bg-gray-50`}
                    >
                      {img.startsWith("data:") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                      ) : (
                        <Image src={img} alt={`Foto ${idx + 1}`} fill className="object-cover opacity-90 hover:opacity-100" />
                      )}
                    </button>
                  ))}
                </div>
              )}
              
              {/* Share & Favorite */}
              <div className="flex items-center justify-center gap-6 mt-6 pt-5 border-t border-gray-100 relative">
                <div className="relative">
                  <button 
                    onClick={handleNativeShare}
                    className="flex items-center gap-2 text-gray-500 hover:text-taniga-emerald transition-colors font-bold text-xs uppercase tracking-wider"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Bagikan</span>
                  </button>

                  {/* Share Menu */}
                  {showShareMenu && (
                    <div className="absolute bottom-full left-0 mb-3 bg-white border border-gray-200 rounded-2xl shadow-xl p-3 space-y-2 min-w-[200px] z-50 animate-in slide-in-from-bottom-2 duration-200">
                      <button onClick={handleCopyLink} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl transition-colors text-sm font-semibold">
                        {linkCopied ? <Check className="w-4 h-4 text-taniga-emerald" /> : <Copy className="w-4 h-4 text-gray-500" />}
                        {linkCopied ? "Tersalin!" : "Salin Link"}
                      </button>
                      <button onClick={shareToWhatsApp} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl transition-colors text-sm font-semibold">
                        <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center text-white text-[8px] font-black">W</div>
                        WhatsApp
                      </button>
                      <button onClick={shareToFacebook} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-xl transition-colors text-sm font-semibold">
                        <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-[8px] font-black">F</div>
                        Facebook
                      </button>
                    </div>
                  )}
                </div>
                <div className="w-px h-6 bg-gray-200"></div>
                <button 
                  onClick={toggleFavorite}
                  className="flex items-center gap-2 text-gray-500 hover:text-red-500 transition-colors font-bold text-xs uppercase tracking-wider"
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'text-red-500 fill-red-500' : ''}`} />
                  <span>Favorit ({storeData?.followers_count || storeData?.followersCount || 0})</span>
                </button>
              </div>
            </div>

            {/* Right: Product Info */}
            <div className="flex flex-col justify-between">
              <div>
                <h1 className="text-xl md:text-3xl font-extrabold text-gray-800 leading-snug mb-3 tracking-tight">
                  {product.name}
                </h1>

                <div className="flex items-center gap-4 text-xs font-bold mb-6">
                  <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{product.rating || "4.8"}</span>
                  </div>
                  <span className="text-gray-400">|</span>
                  <div className="text-gray-500">
                    Terjual <span className="text-gray-800 font-extrabold">{product.sold || "50+"}</span>
                  </div>
                </div>

                {/* Price Block */}
                <div className="bg-gradient-to-br from-green-50/20 to-emerald-50/20 rounded-[22px] p-5 mb-6 border border-emerald-500/5">
                  <div className="flex items-end gap-2">
                    <span className="text-3xl md:text-4xl font-black font-poppins text-taniga-pine">
                      Rp {product.priceNum ? product.priceNum.toLocaleString("id-ID") : Number(product.price.replace(/\D/g, "")).toLocaleString("id-ID")}
                    </span>
                    <span className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-2">/ {product.unit}</span>
                  </div>
                </div>

                {/* Shipping info */}
                <div className="flex items-start gap-3 mb-6 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <Truck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-gray-600 leading-relaxed font-semibold">
                    <div>Pengiriman aman langsung dari mitra koperasi tani.</div>
                    <div className="text-gray-400 mt-0.5">Ongkos kirim flat B2B disesuaikan jarak logistik.</div>
                  </div>
                </div>

                {/* Quantity Selection */}
                <div className="flex items-center gap-4 mb-6">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kuantitas</span>
                  <div className="flex items-center border border-gray-200 bg-gray-50 rounded-xl overflow-hidden h-10 shadow-sm">
                    <button 
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={!user}
                      className="w-10 h-full flex items-center justify-center hover:bg-gray-200 transition-colors disabled:opacity-30"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input 
                      type="number" 
                      value={quantity}
                      readOnly
                      className="w-12 h-full text-center text-sm font-extrabold bg-white border-x border-gray-200 outline-none text-gray-700"
                    />
                    <button 
                      onClick={() => setQuantity(quantity + 1)}
                      disabled={!user}
                      className="w-10 h-full flex items-center justify-center hover:bg-gray-200 transition-colors disabled:opacity-30"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    {product.stock !== undefined && product.stock !== null 
                      ? `Stok Tersisa: ${product.stock} ${product.unit}` 
                      : "Stok Tersedia"}
                  </span>
                </div>

                {!user && (
                  <div className="flex items-start gap-2.5 bg-blue-50 text-blue-800 p-4 rounded-2xl text-xs mb-6 border border-blue-100 leading-relaxed font-semibold">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-500" />
                    <p>Silakan **login / masuk** terlebih dahulu untuk melakukan transaksi belanja B2B.</p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-5 border-t border-gray-100 mt-4">
                {user ? (
                  <>
                    <button 
                      onClick={handleBuyClick}
                      disabled={isProcessing}
                      className="flex-1 py-4 bg-taniga-mint border border-taniga-emerald/20 text-taniga-pine rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-taniga-emerald hover:text-white transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      {isProcessing ? "Menambahkan..." : <><ShoppingCart className="w-4 h-4" /> Keranjang</>}
                    </button>
                    <button 
                      onClick={handleBuyClick}
                      className="flex-1 py-4 bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white rounded-2xl font-bold text-sm shadow-md shadow-emerald-500/10 hover:shadow-lg active:scale-[0.98] transition-all"
                    >
                      Beli Langsung
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => { onClose(); router.push("/account"); }}
                    className="w-full py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold text-sm transition-all active:scale-[0.98]"
                  >
                    Masuk ke Akun Anda
                  </button>
                )}
              </div>

            </div>
          </div>

          {/* Store Profile Section */}
          <div className="mt-10 bg-gray-50/50 p-6 md:p-8 rounded-[28px] border border-gray-100 flex flex-col md:flex-row items-center md:items-start gap-8 shadow-sm">
            <div className="flex items-center gap-4 border-b md:border-b-0 md:border-r border-gray-200/80 pb-6 md:pb-0 md:pr-8 w-full md:w-auto shrink-0">
              <div className="w-16 h-16 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-md overflow-hidden relative">
                {storeProfileImage ? (
                  storeProfileImage.startsWith("data:") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={storeProfileImage} alt="Profil Toko" className="w-full h-full object-cover" />
                  ) : (
                    <Image src={storeProfileImage} alt="Profil Toko" width={64} height={64} className="object-cover" />
                  )
                ) : (
                  <span className="font-extrabold text-xl text-taniga-pine">{product.supplierName?.charAt(0) || "T"}</span>
                )}
              </div>
              <div>
                <h3 className="font-extrabold text-gray-800 text-base flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  {product.supplierName || "Koperasi Tani Mitra"}
                </h3>
                <p className="text-xs text-gray-400 font-bold mt-0.5">Petani Binaan Terverifikasi</p>
                <div className="flex gap-2 mt-3.5">
                  <button 
                    onClick={handleChatClick}
                    className="flex items-center gap-1.5 px-3.5 py-2 border border-taniga-emerald/10 bg-taniga-mint text-taniga-pine text-xs font-black rounded-xl hover:bg-taniga-emerald hover:text-white transition-all active:scale-95"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Chat
                  </button>
                  <button 
                    onClick={() => {
                      onClose();
                      router.push(`/store/${product.supplierId || '123'}`);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 bg-white text-gray-600 text-xs font-black rounded-xl hover:bg-gray-50 transition-all active:scale-95"
                  >
                    Kunjungi Toko
                  </button>
                </div>
              </div>
            </div>

            {/* Store Stats */}
            <div className="flex-1 grid grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6 w-full text-xs font-bold">
              <div className="flex justify-between items-center gap-2">
                <span className="text-gray-400 uppercase tracking-wider">Produk</span>
                <span className="font-black text-gray-800">{storeData?.productsCount || storeData?.products_count || "10+"}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-gray-400 uppercase tracking-wider">Pengikut</span>
                <span className="font-black text-gray-800">{storeData?.followers_count || storeData?.followersCount || "0"}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-gray-400 uppercase tracking-wider">Favorit</span>
                <span className="font-black text-gray-800">{storeData?.favorites_count || storeData?.favoritesCount || "0"}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-gray-400 uppercase tracking-wider">Waktu Balas</span>
                <span className="font-black text-gray-800">Cepat (Hitungan Menit)</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-gray-400 uppercase tracking-wider">Performa Chat</span>
                <span className="font-black text-gray-800">100%</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-gray-400 uppercase tracking-wider">Kota</span>
                <span className="font-black text-gray-800">{storeData?.city || "Malang"}</span>
              </div>
            </div>
          </div>

          {/* Description Section */}
          <div className="mt-10 bg-gray-50/50 p-6 md:p-8 rounded-[28px] border border-gray-100">
            <h3 className="text-sm font-extrabold font-poppins text-gray-400 uppercase tracking-widest mb-4">Spesifikasi & Deskripsi Komoditas</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-1 bg-white p-5 rounded-2xl border border-gray-100 text-xs font-bold text-gray-700">
                <ul className="space-y-3.5">
                  <li className="flex justify-between"><span className="text-gray-400">Kategori</span> <span className="text-gray-800">{product.category || "Sayuran Segar"}</span></li>
                  <li className="flex justify-between"><span className="text-gray-400">Kondisi</span> <span className="text-gray-800">Baru (Panen Baru)</span></li>
                  <li className="flex justify-between"><span className="text-gray-400">Berat Satuan</span> <span className="text-gray-800">1 {product.unit}</span></li>
                  <li className="flex justify-between"><span className="text-gray-400">Asal Pertanian</span> <span className="text-gray-800">{storeData?.city || "Malang, Jatim"}</span></li>
                </ul>
              </div>
              <div className="md:col-span-2 text-xs font-semibold text-gray-500 leading-relaxed bg-white p-5 rounded-2xl border border-gray-100 whitespace-pre-line">
                {product.description || "Komoditas segar berkualitas premium yang dipanen langsung dari kebun koperasi tani mitra binaan Taniga. Kargo kami didukung oleh box pengiriman ber-telemetri IoT pintar untuk memastikan kesegaran kualitas suhu box tetap terjaga hingga sampai di lokasi Anda.\n\nSangat direkomendasikan untuk kebutuhan pasokan Horeka (Hotel, Restoran, Kafe) skala kecil, menengah, hingga besar."}
              </div>
            </div>
          </div>

          {/* Guarantee Section */}
          <div className="mt-6 border border-emerald-500/10 bg-emerald-50/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 font-bold">
            <div className="flex items-center gap-2 text-taniga-pine">
              <ShieldCheck className="w-5 h-5 text-taniga-emerald" />
              <span className="text-xs">Garansi Kargo Taniga 100% Segar</span>
            </div>
            <span className="text-[10px] text-gray-400 uppercase tracking-wider">Garansi uang kembali penuh jika terjadi anomali suhu kargo logistik.</span>
          </div>

          {/* Recommendations Section */}
          {recommendations.length > 0 && (
            <div className="mt-12">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-extrabold font-poppins text-gray-400 uppercase tracking-widest">Pilihan Lainnya Dari Kami</h3>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {recommendations.map((rec) => {
                  return (
                    <div 
                      key={rec.id} 
                      className="bg-white rounded-3xl border border-gray-100 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer group p-3 flex flex-col justify-between" 
                      onClick={() => { if (onSelectProduct) onSelectProduct(rec); }}
                    >
                      <div className="w-full aspect-square bg-gray-50 relative rounded-2xl overflow-hidden mb-3">
                        <Image src={rec.image} alt={rec.name} fill sizes="200px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                        {rec.discount && (
                          <div className="absolute top-2 left-2 bg-red-500 text-white text-[8px] font-black px-2 py-0.5 rounded shadow-sm">
                            {rec.discount}
                          </div>
                        )}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-xs text-gray-800 line-clamp-2 leading-snug min-h-[2rem] group-hover:text-taniga-emerald transition-colors">{rec.name}</h4>
                        <div className="mt-2 flex items-center justify-between pt-2 border-t border-gray-50">
                          <span className="font-black font-poppins text-taniga-pine text-xs">Rp {Number(rec.priceNum || 0).toLocaleString("id-ID")}</span>
                          <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">{rec.sold}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
