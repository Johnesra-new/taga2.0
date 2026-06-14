"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { ShoppingCart, Trash2, ChevronRight, ShieldCheck, MapPin, Navigation } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import dynamic from "next/dynamic";
import { doc, getDoc, setDoc, collection, onSnapshot, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Image from "next/image";
import { useToast } from "@/components/ToastProvider";

const LocationPickerMap = dynamic(() => import("@/components/LocationPickerMap"), { ssr: false });
import ProductDetailModal from "@/components/ProductDetailModal";

export default function Cart() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [addressData, setAddressData] = useState({ name: "", phone: "", address: "", lat: -6.200000, lng: 106.816666 });
  const [isAddressSaved, setIsAddressSaved] = useState(false);
  const [isLoadingAddress, setIsLoadingAddress] = useState(true);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [hasInitializedCart, setHasInitializedCart] = useState(false);


  useEffect(() => {
    async function loadAddress() {
      if (!user) {
        setIsLoadingAddress(false);
        return;
      }
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().address) {
          setAddressData(userDoc.data().address);
          setIsAddressSaved(true);
        }
      } catch (error) {
        console.error("Gagal memuat alamat:", error);
      } finally {
        setIsLoadingAddress(false);
      }
    }
    loadAddress();

    if (user) {
      const unsubscribe = onSnapshot(collection(db, `users/${user.uid}/cart`), (snapshot) => {
        const items: any[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          items.push({ id: doc.id, ...data });
        });
        setCartItems(items);
        
        setSelectedItems(prev => {
          const next = new Set(prev);
          if (!hasInitializedCart && items.length > 0) {
            items.forEach(i => next.add(i.id));
            setHasInitializedCart(true);
          }
          const currentIds = new Set(items.map(i => i.id));
          for (const id of next) {
            if (!currentIds.has(id)) next.delete(id);
          }
          return next;
        });
      });
      return () => unsubscribe();
    }
  }, [user, hasInitializedCart]);

  useEffect(() => {
    let total = 0;
    cartItems.forEach(item => {
      if (selectedItems.has(item.id)) {
        const priceNum = parseInt(item.price.replace(/\D/g, ''), 10) || 0;
        total += priceNum * (item.qty || 1);
      }
    });
    setCartTotal(total);
  }, [cartItems, selectedItems]);

  const handleToggleItem = (itemId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const next = new Set(selectedItems);
    if (next.has(itemId)) next.delete(itemId);
    else next.add(itemId);
    setSelectedItems(next);
  };

  const handleToggleStore = (storeItems: any[], e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const next = new Set(selectedItems);
    const isAllSelected = storeItems.length > 0 && storeItems.every(i => next.has(i.id));
    if (isAllSelected) {
      storeItems.forEach(i => next.delete(i.id));
    } else {
      storeItems.forEach(i => next.add(i.id));
    }
    setSelectedItems(next);
  };

  const groupedItems = cartItems.reduce((acc, item) => {
    const store = item.supplierName || "Koperasi Unit Desa Batu (KUD Batu)";
    if (!acc[store]) acc[store] = [];
    acc[store].push(item);
    return acc;
  }, {} as Record<string, any[]>);

  const handleSaveAddress = async () => {
    if (!user) {
      showToast("Anda harus login untuk menyimpan alamat.", "error");
      return;
    }
    try {
      await setDoc(doc(db, "users", user.uid), {
        address: addressData
      }, { merge: true });
      setIsAddressSaved(true);
      showToast("Alamat berhasil disimpan");
    } catch (error) {
      console.error("Gagal menyimpan alamat:", error);
      showToast("Gagal menyimpan alamat ke database.", "error");
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/cart`, String(itemId)));
      showToast("Produk dihapus dari keranjang", "info");
    } catch (error) {
      console.error("Gagal menghapus item:", error);
      showToast("Gagal menghapus produk", "error");
    }
  };

  const handleUpdateQty = async (itemId: string, currentQty: number, delta: number) => {
    if (!user) return;
    const qty = currentQty || 1;
    const newQty = qty + delta;
    if (newQty <= 0) {
      await handleRemoveItem(itemId);
    } else {
      try {
        await setDoc(doc(db, `users/${user.uid}/cart`, String(itemId)), { qty: newQty }, { merge: true });
      } catch (error) {
        console.error("Gagal update qty:", error);
      }
    }
  };

  const handleCheckout = async () => {
    setIsProcessing(true);
    try {
      const checkoutItems = cartItems.filter(item => selectedItems.has(item.id));
      if (checkoutItems.length === 0) {
        showToast("Pilih minimal satu produk untuk di-checkout.", "error");
        setIsProcessing(false);
        return;
      }

      const items = checkoutItems.map(item => ({
        id: item.id.toString(),
        price: parseInt(item.price.replace(/\\D/g, ''), 10) || 0,
        quantity: item.qty || 1,
        name: item.name.substring(0, 50),
      }));
      
      // Add fees
      items.push({ id: 'insurance', price: 15000, quantity: 1, name: 'Asuransi Kargo' });
      items.push({ id: 'escrow', price: 5000, quantity: 1, name: 'Biaya Escrow' });

      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totalAmount: cartTotal + 15000 + 5000,
          customerName: addressData.name,
          customerPhone: addressData.phone,
          items: items,
        }),
      });

      const data = await response.json();

      if (data.token) {
        // @ts-expect-error - window.snap is injected dynamically by Midtrans
        window.snap.pay(data.token, {
          onSuccess: async function (result: any) {
            console.log("Success:", result);
            // Save order to Firestore
            if (user) {
              const orderId = result.order_id || `TANIGA-${Date.now()}`;
              await setDoc(doc(db, "orders", orderId), {
                userId: user.uid,
                customerName: addressData.name,
                customerPhone: addressData.phone,
                address: addressData,
                items: cartItems,
                totalAmount: cartTotal + 15000 + 5000,
                status: "processing",
                createdAt: new Date().toISOString(),
              });
              // Clear ONLY checked out items from cart
              for (const item of checkoutItems) {
                await deleteDoc(doc(db, `users/${user.uid}/cart`, item.id.toString()));
              }
            }
            showToast("Pembayaran berhasil diproses!", "success");
            router.push('/orders');
          },
          onPending: async function (result: any) {
            console.log("Pending:", result);
            if (user) {
              const orderId = result.order_id || `TANIGA-${Date.now()}`;
              await setDoc(doc(db, "orders", orderId), {
                userId: user.uid,
                customerName: addressData.name,
                customerPhone: addressData.phone,
                address: addressData,
                items: checkoutItems,
                totalAmount: cartTotal + 15000 + 5000,
                status: "pending",
                createdAt: new Date().toISOString(),
              });
            }
            showToast("Menunggu pembayaran Anda...", "info");
            router.push('/orders');
          },
          onError: function (result: any) {
            console.error("Error:", result);
            showToast("Pembayaran gagal!", "error");
            setIsProcessing(false);
          },
          onClose: function () {
            setIsProcessing(false);
          }
        });
      } else {
        showToast("Gagal mendapatkan token transaksi.", "error");
        setIsProcessing(false);
      }
    } catch (error) {
      console.error("Checkout error:", error);
      showToast("Terjadi kesalahan saat memproses pembayaran.", "error");
      setIsProcessing(false);
    }
  };

  return (
    <ResponsiveLayout>
      {/* Mobile Header */}
      <div className="md:hidden bg-white/90 backdrop-blur-md px-4 pt-4 pb-3 shadow-sm sticky top-0 z-40 border-b border-gray-100">
        <h2 className="text-xl font-bold font-poppins text-taniga-pine">Keranjang Belanja</h2>
      </div>

      <div className="p-4 md:p-8">
        <div className="hidden md:flex items-center gap-2 mb-8 text-sm text-gray-500">
          <span>Beranda</span> <ChevronRight className="w-4 h-4" /> <span className="font-bold text-gray-800">Keranjang</span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 md:gap-8 items-start">
          
          {/* Left Column - Items */}
          <div className="w-full lg:w-2/3 space-y-4">
            <h1 className="hidden md:block text-2xl font-bold font-poppins text-gray-800 mb-6">Keranjang Belanja</h1>
            
            {cartItems.length > 0 ? (
              <div className="space-y-4">
                {Object.entries(groupedItems).map(([storeName, value]) => {
                  const storeItems = value as any[];
                  const isAllSelected = storeItems.length > 0 && storeItems.every((i: any) => selectedItems.has(i.id));

                  return (
                    <div key={storeName} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                      {/* Header Koperasi */}
                      <div className="px-5 py-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 text-taniga-emerald rounded border-gray-300 focus:ring-taniga-emerald" 
                            checked={isAllSelected}
                            onChange={(e) => handleToggleStore(storeItems, e)} 
                          />
                          <span className="font-bold text-gray-800 text-sm">{storeName}</span>
                        </div>
                        <span className="text-[10px] bg-taniga-mint text-taniga-pine font-bold px-2 py-1 rounded uppercase tracking-wider">Suplier B2B</span>
                      </div>
                      
                      {/* Items */}
                      <div className="divide-y divide-gray-100">
                        {storeItems.map((item: any) => (
                          <div 
                            key={item.id} 
                            onClick={() => setSelectedProduct(item)}
                            className="p-5 flex gap-4 bg-white hover:bg-gray-50/50 transition-colors cursor-pointer"
                          >
                            <div className="pt-2" onClick={(e) => e.stopPropagation()}>
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 text-taniga-emerald rounded border-gray-300 focus:ring-taniga-emerald" 
                                checked={selectedItems.has(item.id)}
                                onChange={(e) => handleToggleItem(item.id, e)} 
                              />
                            </div>
                            <div className="w-20 h-20 md:w-24 md:h-24 bg-gray-100 rounded-2xl overflow-hidden shrink-0 border border-gray-100 shadow-sm relative">
                              <Image src={item.image} alt={item.name} fill sizes="96px" className="object-cover" />
                            </div>
                            <div className="flex-1 flex flex-col justify-between">
                              <div>
                                <h4 className="font-semibold text-sm md:text-base text-gray-800">{item.name}</h4>
                                <p className="text-xs text-taniga-emerald font-bold font-poppins mt-1">{item.price}</p>
                              </div>
                              <div className="flex items-center justify-between mt-3" onClick={(e) => e.stopPropagation()}>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleRemoveItem(item.id); }}
                                  className="text-gray-400 hover:text-taniga-danger transition-colors flex items-center gap-1 text-xs"
                                >
                                  <Trash2 className="w-4 h-4" /> <span className="hidden md:inline">Hapus</span>
                                </button>
                                <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); handleUpdateQty(item.id, item.qty, -1); }}
                                    className="w-7 h-7 flex items-center justify-center text-gray-500 font-bold hover:bg-gray-100 rounded-lg"
                                  >-</button>
                                  <span className="text-sm font-semibold w-8 text-center">{item.qty || 1} {item.unit || "kg"}</span>
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); handleUpdateQty(item.id, item.qty, 1); }}
                                    className="w-7 h-7 flex items-center justify-center text-taniga-emerald font-bold hover:bg-taniga-mint rounded-lg"
                                  >+</button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center text-gray-500 bg-white rounded-3xl border border-gray-100 flex flex-col items-center justify-center">
                <ShoppingCart className="w-16 h-16 mb-4 opacity-20" />
                <p className="font-semibold text-gray-800 mb-1">Keranjang belanja kosong</p>
                <p className="text-xs text-gray-500 mb-6 max-w-xs">Yuk, mulai belanja komoditas segar dari suplier terdekat di Malang dan Surabaya!</p>
                <button 
                  onClick={() => router.push("/categories")}
                  className="bg-taniga-emerald text-white text-sm font-bold px-6 py-3 rounded-xl hover:bg-taniga-pine transition-colors shadow-md shadow-taniga-emerald/20"
                >
                  Belanja Sekarang
                </button>
              </div>
            )}
          </div>

          {/* Right Column - Summary */}
          {cartItems.length > 0 && (
            <div className="w-full lg:w-1/3 lg:sticky lg:top-28 space-y-4">
              
              {/* Buyer Verification Form */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-5 border-b border-gray-100 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-taniga-emerald" />
                  <h3 className="font-bold text-gray-800">Alamat & Kontak Pengiriman</h3>
                </div>
                <div className="p-5 space-y-4">
                  {isLoadingAddress ? (
                    <div className="text-center py-4 text-xs text-gray-500">Memuat data alamat...</div>
                  ) : isAddressSaved ? (
                    <div className="bg-taniga-mint/30 p-4 rounded-xl border border-taniga-emerald/20 relative">
                      <div className="absolute top-4 right-4 cursor-pointer" onClick={() => setIsAddressSaved(false)}>
                        <span className="text-xs font-bold text-taniga-emerald hover:text-taniga-pine">Ubah</span>
                      </div>
                      <h4 className="font-bold text-gray-800 text-sm">{addressData.name}</h4>
                      <p className="text-xs text-gray-600 mt-1">{addressData.phone}</p>
                      <p className="text-xs text-gray-500 mt-2">{addressData.address}</p>
                      <div className="mt-3 flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 w-max px-2 py-1 rounded-md">
                        <Navigation className="w-3 h-3" /> GPS Tersimpan: {addressData.lat?.toFixed(4) || "-"}, {addressData.lng?.toFixed(4) || "-"}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Nama Penerima</label>
                        <input 
                          type="text" 
                          value={addressData.name}
                          onChange={(e) => setAddressData({...addressData, name: e.target.value})}
                          className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-taniga-emerald"
                          placeholder="Misal: Budi / Resto Budi"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Nomor Handphone (Aktif)</label>
                        <input 
                          type="text" 
                          value={addressData.phone}
                          onChange={(e) => setAddressData({...addressData, phone: e.target.value})}
                          className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-taniga-emerald"
                          placeholder="081234567890"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Alamat Lengkap</label>
                        <textarea 
                          value={addressData.address}
                          onChange={(e) => setAddressData({...addressData, address: e.target.value})}
                          className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-taniga-emerald resize-none h-20"
                          placeholder="Nama Jalan, Gedung, RT/RW, Kota"
                        ></textarea>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Tandai Peta Pengiriman</label>
                        <LocationPickerMap 
                          initialLat={addressData.lat} 
                          initialLng={addressData.lng} 
                          onLocationSelect={(lat, lng) => setAddressData({ ...addressData, lat, lng })}
                        />
                      </div>
                      <button 
                        onClick={handleSaveAddress}
                        disabled={!addressData.name || !addressData.phone || !addressData.address}
                        className="w-full py-3 bg-gray-900 text-white text-xs font-bold rounded-lg disabled:opacity-50 hover:bg-black transition-colors"
                      >
                        Simpan Alamat ke Profil
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-5 border-b border-gray-100">
                  <h3 className="font-bold text-gray-800">Ringkasan Belanja</h3>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Total Harga Barang</span>
                    <span className="font-medium">Rp {cartTotal.toLocaleString("id-ID")}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Asuransi Kargo</span>
                    <span className="font-medium">Rp 15.000</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Biaya Escrow</span>
                    <span className="font-medium">Rp 5.000</span>
                  </div>
                  <div className="pt-4 border-t border-dashed border-gray-200">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-bold text-gray-800">Total Pembayaran</span>
                      <span className="text-xl font-bold font-poppins text-taniga-pine">Rp {(cartTotal + 15000 + 5000).toLocaleString("id-ID")}</span>
                    </div>
                    <div className="bg-blue-50 text-blue-700 text-[10px] px-3 py-2 rounded-lg flex items-start gap-2 mb-4">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <p>Dana Anda aman di <strong>Escrow Taniga</strong>. Dana baru diteruskan ke Suplier setelah IoT mengonfirmasi kedatangan barang.</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleCheckout}
                    disabled={isProcessing || !isAddressSaved || selectedItems.size === 0}
                    className="w-full bg-taniga-emerald text-white py-3.5 rounded-xl font-bold hover:bg-taniga-pine active:scale-95 transition-all shadow-md shadow-taniga-emerald/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:hover:bg-taniga-emerald disabled:active:scale-100"
                  >
                    {isProcessing ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Memproses...
                      </>
                    ) : !isAddressSaved ? (
                      "Isi Alamat Dahulu"
                    ) : selectedItems.size === 0 ? (
                      "Pilih Produk"
                    ) : (
                      "Checkout Pembayaran"
                    )}
                  </button>
                </div>
              </div>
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
