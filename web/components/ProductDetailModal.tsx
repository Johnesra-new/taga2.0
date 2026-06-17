"use client";

import { X, Star, ShoppingCart, Plus, Minus, Info, Heart, Truck, ShieldCheck, ChevronRight, MessageCircle, Share2, Copy, Check } from "lucide-react";
import Image from "next/image";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useToast } from "@/components/ToastProvider";
import { doc, setDoc, deleteDoc, getDoc, collection, getDocs, limit, query, onSnapshot, increment, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getOrCreateChat } from "@/lib/chat";

interface Product {
  id: number | string;
  name: string;
  price: string;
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

  useEffect(() => {
    if (user && product?.supplierId && isOpen) {
      const checkFavorite = async () => {
        const favDoc = await getDoc(doc(db, `users/${user.uid}/favorites`, product.supplierId!));
        setIsFavorite(favDoc.exists());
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
      const unsubscribe = onSnapshot(doc(db, "users", product.supplierId), (docSnap) => {
        if (docSnap.exists()) {
          setStoreData(docSnap.data());
        }
      });
      return () => unsubscribe();
    }
  }, [isOpen, product]);

  // Fetch recommendations
  useEffect(() => {
    if (isOpen && product) {
      const fetchRecommendations = async () => {
        try {
          const q = query(collection(db, "products"), limit(6));
          const querySnapshot = await getDocs(q);
          const recs: Product[] = [];
          querySnapshot.forEach((doc) => {
            if (doc.id !== product.id.toString()) {
              recs.push({ id: doc.id, ...doc.data() } as Product);
            }
          });
          setRecommendations(recs.sort(() => 0.5 - Math.random()).slice(0, 4));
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
      const favRef = doc(db, `users/${user.uid}/favorites`, product!.supplierId!);
      const storeRef = doc(db, "users", product!.supplierId!);
      
      if (isFavorite) {
        await deleteDoc(favRef);
        // Decrement follower count
        try { await updateDoc(storeRef, { followersCount: increment(-1), favoritesCount: increment(-1) }); } catch {}
        setIsFavorite(false);
      } else {
        await setDoc(favRef, {
          supplierId: product!.supplierId!,
          supplierName: product!.supplierName || "Koperasi",
          addedAt: new Date().toISOString()
        });
        // Increment follower count
        try { await updateDoc(storeRef, { followersCount: increment(1), favoritesCount: increment(1) }); } catch {}
        setIsFavorite(true);
      }
    } catch (error) {
      console.error("Gagal update favorit:", error);
    }
  };

  if (!isOpen || !product) return null;

  // Build image array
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
        const cartRef = doc(db, `users/${user.uid}/cart`, product.id.toString());
        await setDoc(cartRef, {
          ...product,
          qty: quantity,
          addedAt: new Date().toISOString()
        }, { merge: true });
        showToast("Produk berhasil ditambahkan ke keranjang!", "success");
        onClose();
      } catch (error) {
        console.error("Gagal menambahkan ke keranjang:", error);
        showToast("Terjadi kesalahan.", "error");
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
      const chatId = await getOrCreateChat(user.uid, supplierId, storeName, user.displayName || "Pembeli");
      onClose();
      router.push(`/messages/${chatId}`);
    } catch {
      showToast("Gagal memulai chat", "error");
    }
  };

  // Share functionality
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
        // User cancelled share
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
      // Fallback for older browsers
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

  // Store profile image
  const storeProfileImage = storeData?.profileImage || "";

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-hidden animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl shadow-2xl overflow-y-auto relative flex flex-col hide-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-50 w-10 h-10 bg-white/80 backdrop-blur border border-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-all shadow-sm"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            
            {/* Left: Image Gallery */}
            <div className="space-y-4">
              <div className="w-full aspect-square relative rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
                {isBase64 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={currentImage} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <Image src={currentImage} alt={product.name} fill className="object-cover" />
                )}
                {product.discount && (
                  <div className="absolute top-4 left-4 bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm uppercase tracking-wide">
                    {product.discount}
                  </div>
                )}
              </div>

              {/* Thumbnail gallery — only show if more than 1 image */}
              {allImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto hide-scrollbar">
                  {allImages.map((img, idx) => (
                    <button 
                      key={idx} 
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`w-20 h-20 shrink-0 relative rounded-xl overflow-hidden cursor-pointer border-2 ${idx === selectedImageIndex ? 'border-taniga-emerald' : 'border-transparent hover:border-gray-200'} transition-colors bg-gray-50`}
                    >
                      {img.startsWith("data:") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                      ) : (
                        <Image src={img} alt={`Foto ${idx + 1}`} fill className="object-cover opacity-80 hover:opacity-100" />
                      )}
                    </button>
                  ))}
                </div>
              )}
              
              {/* Share & Favorite */}
              <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-gray-100 relative">
                <div className="relative">
                  <button 
                    onClick={handleNativeShare}
                    className="flex items-center gap-2 text-gray-500 hover:text-taniga-emerald transition-colors"
                  >
                    <Share2 className="w-5 h-5" />
                    <span className="text-sm font-medium">Bagikan</span>
                  </button>

                  {/* Share dropdown */}
                  {showShareMenu && (
                    <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-xl shadow-xl p-3 space-y-2 min-w-[200px] z-50 animate-in slide-in-from-bottom-2 duration-200">
                      <button onClick={handleCopyLink} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-sm">
                        {linkCopied ? <Check className="w-4 h-4 text-taniga-emerald" /> : <Copy className="w-4 h-4 text-gray-500" />}
                        {linkCopied ? "Tersalin!" : "Salin Link"}
                      </button>
                      <button onClick={shareToWhatsApp} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-sm">
                        <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center text-white text-[8px] font-bold">W</div>
                        WhatsApp
                      </button>
                      <button onClick={shareToFacebook} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-sm">
                        <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-white text-[8px] font-bold">f</div>
                        Facebook
                      </button>
                      <button onClick={shareToTwitter} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-sm">
                        <div className="w-4 h-4 rounded-full bg-black flex items-center justify-center text-white text-[8px] font-bold">𝕏</div>
                        Twitter / X
                      </button>
                    </div>
                  )}
                </div>
                <div className="w-px h-6 bg-gray-200"></div>
                <button 
                  onClick={toggleFavorite}
                  className="flex items-center gap-2 text-gray-500 hover:text-red-500 transition-colors"
                >
                  <Heart className={`w-6 h-6 ${isFavorite ? 'text-red-500 fill-red-500' : ''}`} />
                  <span className="text-sm font-medium">Favorit ({storeData?.favoritesCount || 0})</span>
                </button>
              </div>
            </div>

            {/* Right: Product Info */}
            <div className="flex flex-col">
              
              <h1 className="text-xl md:text-2xl font-bold text-gray-800 leading-snug mb-3">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm mb-6">
                <div className="flex items-center gap-1.5 pr-4 border-r border-gray-200">
                  <span className="font-bold text-taniga-warning underline underline-offset-4">{product.rating}</span>
                  <div className="flex">
                    {[1,2,3,4,5].map(i => <Star key={i} className={`w-4 h-4 ${i <= product.rating ? 'text-taniga-warning fill-taniga-warning' : 'text-gray-300 fill-gray-300'}`} />)}
                  </div>
                </div>
                <div className="text-gray-600">
                  <span className="font-bold text-gray-800">{product.sold}</span> Terjual
                </div>
              </div>

              {/* Price Block */}
              <div className="bg-gray-50 rounded-2xl p-5 mb-6 border border-gray-100">
                <div className="flex items-end gap-3">
                  <span className="text-3xl md:text-4xl font-bold font-poppins text-taniga-pine">{product.price}</span>
                  <span className="text-sm text-gray-500 mb-1.5">/ {product.unit}</span>
                </div>
                {product.discount && (
                  <div className="mt-2 flex gap-2 items-center">
                    <span className="text-gray-400 line-through text-sm">Rp {parseInt(product.price.replace(/\D/g,'')) * 2}</span>
                    <span className="text-xs bg-red-100 text-red-600 font-bold px-1.5 py-0.5 rounded uppercase">{product.discount}</span>
                  </div>
                )}
              </div>

              {/* Vouchers */}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <span className="text-sm text-gray-500 w-24">Voucher Toko</span>
                <span className="text-xs font-bold text-taniga-emerald bg-taniga-mint px-2 py-1 rounded">Diskon 10%</span>
                <span className="text-xs font-bold text-taniga-emerald bg-taniga-mint px-2 py-1 rounded">Potongan Rp5rb</span>
              </div>

              {/* Shipping */}
              <div className="flex items-start gap-2 mb-6">
                <span className="text-sm text-gray-500 w-24 shrink-0">Pengiriman</span>
                <div className="text-sm text-gray-700">
                  <div className="flex items-center gap-2 mb-1">
                    <Truck className="w-4 h-4 text-gray-500" />
                    <span>Dikirim dari <strong>{product.supplierName || "Koperasi Unit Desa Batu"}</strong></span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-500 pl-6">
                    Ongkos kirim mulai dari Rp 15.000
                  </div>
                </div>
              </div>

              {/* Quantity */}
              <div className="flex items-center gap-2 mb-8">
                <span className="text-sm text-gray-500 w-24">Kuantitas</span>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden h-9">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={!user}
                    className="w-9 h-full flex items-center justify-center bg-gray-50 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input 
                    type="number" 
                    value={quantity}
                    readOnly
                    className="w-12 h-full text-center text-sm font-bold border-x border-gray-300 outline-none"
                  />
                  <button 
                    onClick={() => setQuantity(quantity + 1)}
                    disabled={!user}
                    className="w-9 h-full flex items-center justify-center bg-gray-50 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-xs text-gray-400 ml-2">
                  {product.stock !== undefined && product.stock !== null 
                    ? `Tersedia ${product.stock} Stok` 
                    : "Stok tersedia"}
                </span>
              </div>

              {/* Warning if not logged in */}
              {!user && (
                <div className="flex items-start gap-3 bg-blue-50 text-blue-800 p-3 rounded-xl text-xs mb-4 border border-blue-100">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-500" />
                  <p>Anda harus <strong>masuk (login)</strong> terlebih dahulu untuk menambahkan produk ke keranjang atau membelinya langsung.</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 mt-auto pt-4 border-t border-gray-100">
                {user ? (
                  <>
                    <button 
                      onClick={handleBuyClick}
                      disabled={isProcessing}
                      className="flex-1 py-3 bg-taniga-mint border border-taniga-emerald text-taniga-pine rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-taniga-emerald hover:text-white transition-colors disabled:opacity-50"
                    >
                      {isProcessing ? "Menyimpan..." : <><ShoppingCart className="w-4 h-4" /> Masukkan Keranjang</>}
                    </button>
                    <button className="flex-1 py-3 bg-taniga-emerald text-white rounded-xl font-bold text-sm hover:bg-taniga-pine shadow-lg shadow-taniga-emerald/30 transition-all">
                      Beli Sekarang
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => { onClose(); router.push("/account"); }}
                    className="w-full py-3.5 bg-taniga-pine text-white rounded-xl font-bold text-sm hover:bg-gray-800 transition-colors shadow-lg shadow-gray-900/20"
                  >
                    Masuk ke Akun
                  </button>
                )}
              </div>

            </div>
          </div>

          {/* Store Profile Section */}
          <div className="mt-8 bg-gray-50 p-6 md:p-8 rounded-xl border border-gray-100 flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Left: Store Info & Buttons */}
            <div className="flex items-center gap-4 border-b md:border-b-0 md:border-r border-gray-200 pb-6 md:pb-0 md:pr-8 w-full md:w-auto shrink-0">
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm overflow-hidden">
                  {storeProfileImage ? (
                    storeProfileImage.startsWith("data:") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={storeProfileImage} alt="Profil Toko" className="w-full h-full object-cover" />
                    ) : (
                      <Image src={storeProfileImage} alt="Profil Toko" width={64} height={64} className="object-cover" />
                    )
                  ) : (
                    <span className="font-bold text-xl text-taniga-pine">{product.supplierName?.charAt(0) || "T"}</span>
                  )}
                </div>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-base">{product.supplierName || "Koperasi Tani"}</h3>
                <p className="text-xs text-gray-500 mt-1">Aktif {storeData?.lastActive || "baru-baru ini"}</p>
                <div className="flex gap-2 mt-3">
                  <button 
                    onClick={handleChatClick}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-taniga-emerald bg-taniga-mint text-taniga-pine text-xs font-bold rounded-md hover:bg-taniga-emerald hover:text-white transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Chat Sekarang
                  </button>
                  <button 
                    onClick={() => {
                      onClose();
                      router.push(`/store/${product.supplierId || '123'}`);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 bg-white text-gray-600 text-xs font-bold rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Kunjungi Toko
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Store Stats */}
            <div className="flex-1 grid grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6 w-full text-sm">
              {(() => {
                const stats = {
                  ratingCount: storeData?.ratingCount || 0,
                  chatPerformance: storeData?.chatPerformance || 0,
                  joined: storeData?.joined || storeData?.createdAt || "Baru",
                  productsCount: storeData?.productsCount || 0,
                  responseTime: storeData?.responseTime || "-",
                  followersCount: storeData?.followersCount || 0,
                  favoritesCount: storeData?.favoritesCount || 0
                };
                
                const formatNum = (num: number) => num > 1000 ? (num/1000).toFixed(1).replace('.0', '') + 'RB' : num;

                return (
                  <>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-gray-500">Penilaian</span>
                      <span className="font-bold text-taniga-emerald">{formatNum(stats.ratingCount)}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-gray-500">Persentase Chat Dibalas</span>
                      <span className="font-bold text-taniga-emerald">{stats.chatPerformance}%</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-gray-500">Bergabung</span>
                      <span className="font-bold text-taniga-emerald">{stats.joined}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-gray-500">Produk</span>
                      <span className="font-bold text-taniga-emerald">{formatNum(stats.productsCount)}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-gray-500">Waktu Chat Dibalas</span>
                      <span className="font-bold text-taniga-emerald">{stats.responseTime}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-gray-500">Pengikut</span>
                      <span className="font-bold text-taniga-emerald">{formatNum(stats.followersCount)}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-gray-500">Favorit</span>
                      <span className="font-bold text-taniga-emerald">{formatNum(stats.favoritesCount)}</span>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Description Section */}
          <div className="mt-12 bg-gray-50 p-6 md:p-8 rounded-2xl border border-gray-100">
            <h3 className="text-lg font-bold font-poppins text-gray-800 mb-4 bg-white inline-block px-4 py-1.5 rounded-lg border border-gray-200">Spesifikasi & Deskripsi</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-1 bg-white p-4 rounded-xl border border-gray-100 text-sm">
                <ul className="space-y-3">
                  <li className="flex justify-between"><span className="text-gray-500">Kategori</span> <span className="font-semibold text-gray-800 text-right">Hasil Pertanian</span></li>
                  <li className="flex justify-between"><span className="text-gray-500">Kondisi</span> <span className="font-semibold text-gray-800 text-right">Baru (Segar)</span></li>
                  <li className="flex justify-between"><span className="text-gray-500">Berat Satuan</span> <span className="font-semibold text-gray-800 text-right">1 {product.unit}</span></li>
                  <li className="flex justify-between"><span className="text-gray-500">Asal</span> <span className="font-semibold text-gray-800 text-right">Malang, Jawa Timur</span></li>
                  {product.stock !== undefined && product.stock !== null && (
                    <li className="flex justify-between"><span className="text-gray-500">Stok</span> <span className="font-semibold text-gray-800 text-right">{product.stock}</span></li>
                  )}
                </ul>
              </div>
              <div className="md:col-span-2 text-sm text-gray-600 leading-relaxed whitespace-pre-line bg-white p-4 rounded-xl border border-gray-100">
                {product.description || "Komoditas pertanian segar yang langsung dipanen dari kebun petani lokal binaan Taniga. Memiliki kualitas terbaik dengan standar mutu yang terjamin dan dikontrol menggunakan sensor IoT kami.\n\nSangat cocok untuk kebutuhan industri B2B, restoran, katering, maupun pedagang grosir.\n\nDikemas dengan aman memastikan kesegaran tetap terjaga hingga ke tangan Anda."}
              </div>
            </div>
          </div>

          {/* Guarantee Section */}
          <div className="mt-6 border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-taniga-pine">
              <ShieldCheck className="w-5 h-5 text-taniga-emerald" />
              <span className="font-bold text-sm">Garansi Taniga 100% Original</span>
            </div>
            <span className="text-xs text-gray-500">Jaminan uang kembali jika barang tidak sesuai spek IoT.</span>
          </div>

          {/* Recommendations Section */}
          {recommendations.length > 0 && (
            <div className="mt-12">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold font-poppins text-gray-800 uppercase tracking-wide">Pilihan Lainnya Untukmu</h3>
                <span className="text-sm font-semibold text-taniga-emerald hover:text-taniga-pine cursor-pointer flex items-center gap-1 transition-colors">
                  Lihat Semua <ChevronRight className="w-4 h-4" />
                </span>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {recommendations.map((rec) => {
                  const recImg = rec.images?.[0] || rec.image;
                  const recIsBase64 = recImg?.startsWith("data:");
                  return (
                    <div key={rec.id} className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => { if (onSelectProduct) onSelectProduct(rec); }}>
                      <div className="w-full aspect-square bg-gray-50 relative overflow-hidden">
                        {recIsBase64 ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={recImg} alt={rec.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <Image src={recImg} alt={rec.name} fill sizes="200px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                        )}
                        {rec.discount && (
                          <div className="absolute top-2 left-2 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                            {rec.discount}
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <h4 className="font-semibold text-xs text-gray-800 line-clamp-2 min-h-[2rem] leading-snug">{rec.name}</h4>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-bold font-poppins text-taniga-pine text-sm">{rec.price}</span>
                          <span className="text-[10px] text-gray-400">{rec.sold} Tjl</span>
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
