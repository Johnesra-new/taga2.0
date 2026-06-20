"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { ShoppingCart, Trash2, ChevronRight, ShieldCheck, MapPin, Navigation, ShoppingBag, CreditCard, ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { supabase } from "@/lib/supabase";
import Image from "next/image";
import { useToast } from "@/components/ToastProvider";
import dynamic from "next/dynamic";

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
        const { data, error } = await supabase
          .from("users")
          .select("address")
          .eq("id", user.id)
          .single();
        
        if (!error && data && data.address) {
          setAddressData(data.address as any);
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
      // Initial fetch and real-time subscription
      const fetchCartItems = async () => {
        const { data, error } = await supabase
          .from("cart_items")
          .select(`
            id,
            qty,
            added_at,
            product_id,
            products (
              id,
              name,
              price,
              image_url,
              weight,
              category,
              supplier_id,
              users:supplier_id ( name )
            )
          `)
          .eq("user_id", user.id);

        if (!error && data) {
          const items = data.map((item: any) => {
            const prod = item.products;
            const sName = prod?.users?.name || "Koperasi Tani";
            return {
              id: prod?.id,
              cartItemId: item.id,
              name: prod?.name || "Produk",
              price: prod?.price ? `Rp ${Number(prod.price).toLocaleString("id-ID")}` : "Rp 0",
              priceNum: Number(prod?.price) || 0,
              image: prod?.image_url || "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
              unit: prod?.weight || "Kg",
              qty: item.qty,
              supplierId: prod?.supplier_id,
              supplierName: sName
            };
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
        }
      };

      fetchCartItems();

      const channel = supabase
        .channel(`public:cart_items_page:user_id=eq.${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "cart_items",
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            fetchCartItems();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user, hasInitializedCart]);

  useEffect(() => {
    let total = 0;
    cartItems.forEach(item => {
      if (selectedItems.has(item.id)) {
        total += item.priceNum * (item.qty || 1);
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
    const store = item.supplierName || "Koperasi Unit Desa";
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
      const { error } = await supabase
        .from("users")
        .update({
          address: addressData
        })
        .eq("id", user.id);
      
      if (error) throw error;
      setIsAddressSaved(true);
      showToast("Alamat berhasil disimpan!");
    } catch (error) {
      console.error("Gagal menyimpan alamat:", error);
      showToast("Gagal menyimpan alamat ke database.", "error");
    }
  };

  const handleRemoveItem = async (productId: string) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);
      
      if (error) throw error;
      showToast("Produk dihapus dari keranjang", "info");
    } catch (error) {
      console.error("Gagal menghapus item:", error);
      showToast("Gagal menghapus produk", "error");
    }
  };

  const handleUpdateQty = async (productId: string, currentQty: number, delta: number) => {
    if (!user) return;
    const qty = currentQty || 1;
    const newQty = qty + delta;
    if (newQty <= 0) {
      await handleRemoveItem(productId);
    } else {
      try {
        const { error } = await supabase
          .from("cart_items")
          .update({ qty: newQty })
          .eq("user_id", user.id)
          .eq("product_id", productId);
        
        if (error) throw error;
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
        price: item.priceNum,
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
            if (user) {
              const orderId = result.order_id || `TANIGA-${Date.now()}`;
              
              // We split orders per supplier if needed, or save one order per checkout.
              // To match the database schema, we set the supplier_id to the first checkout item's supplier
              const supplierId = checkoutItems[0]?.supplierId || user.id;

              const { error } = await supabase
                .from("orders")
                .insert({
                  id: orderId,
                  buyer_id: user.id,
                  supplier_id: supplierId,
                  total_price: cartTotal + 15000 + 5000,
                  status: "TO_SHIP", // Paid successfully, shifts to TO_SHIP
                  shipping_address: `${addressData.address} (GPS: ${addressData.lat}, ${addressData.lng})`,
                  payment_method: result.payment_type || "Midtrans",
                  payment_url: result.pdf_url || "",
                  items: checkoutItems.map(item => ({
                    id: item.id,
                    name: item.name,
                    price: item.priceNum,
                    qty: item.qty,
                    image_url: item.image
                  }))
                });

              if (error) {
                console.error("Gagal menyimpan pesanan ke Supabase:", error);
              }

              // Clear checked out items from cart
              for (const item of checkoutItems) {
                await supabase
                  .from("cart_items")
                  .delete()
                  .eq("user_id", user.id)
                  .eq("product_id", item.id);
              }
            }
            showToast("Pembayaran berhasil diproses!", "success");
            router.push('/orders');
          },
          onPending: async function (result: any) {
            console.log("Pending:", result);
            if (user) {
              const orderId = result.order_id || `TANIGA-${Date.now()}`;
              const supplierId = checkoutItems[0]?.supplierId || user.id;

              const { error } = await supabase
                .from("orders")
                .insert({
                  id: orderId,
                  buyer_id: user.id,
                  supplier_id: supplierId,
                  total_price: cartTotal + 15000 + 5000,
                  status: "UNPAID",
                  shipping_address: `${addressData.address} (GPS: ${addressData.lat}, ${addressData.lng})`,
                  payment_method: result.payment_type || "Midtrans",
                  payment_url: result.pdf_url || "",
                  items: checkoutItems.map(item => ({
                    id: item.id,
                    name: item.name,
                    price: item.priceNum,
                    qty: item.qty,
                    image_url: item.image
                  }))
                });

              if (error) {
                console.error("Gagal menyimpan pending pesanan:", error);
              }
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
      {/* Premium Header */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-40 px-4 pt-6 pb-4 border-b border-gray-100/60 shadow-sm flex items-center gap-3">
        <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 active:scale-95 transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-extrabold font-poppins text-gray-800 tracking-tight">Keranjang Belanja</h1>
          <p className="text-xs text-gray-400 font-medium">Checkout aman terproteksi Escrow B2B</p>
        </div>
      </div>

      <div className="p-4 md:p-8">
        <div className="flex flex-col lg:flex-row gap-6 md:gap-8 items-start">
          
          {/* Left Column - Items */}
          <div className="w-full lg:w-2/3 space-y-5">
            {cartItems.length > 0 ? (
              <div className="space-y-4">
                {Object.entries(groupedItems).map(([storeName, value]) => {
                  const storeItems = value as any[];
                  const isAllSelected = storeItems.length > 0 && storeItems.every((i: any) => selectedItems.has(i.id));

                  return (
                    <div key={storeName} className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
                      {/* Header Koperasi */}
                      <div className="px-5 py-4 bg-gray-50/50 border-b border-gray-100/60 flex items-center justify-between">
                        <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 text-taniga-emerald rounded-md border-gray-300 focus:ring-taniga-emerald" 
                            checked={isAllSelected}
                            onChange={(e) => handleToggleStore(storeItems, e)} 
                          />
                          <span className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                            <ShoppingBag className="w-4 h-4 text-taniga-emerald" />
                            {storeName}
                          </span>
                        </div>
                        <span className="text-[9px] bg-taniga-mint text-emerald-800 font-black px-2.5 py-1 rounded-full uppercase tracking-wider">Koperasi Tani</span>
                      </div>
                      
                      {/* Items */}
                      <div className="divide-y divide-gray-100/80">
                        {storeItems.map((item: any) => (
                          <div 
                            key={item.id} 
                            onClick={() => setSelectedProduct(item)}
                            className="p-5 flex gap-4 bg-white hover:bg-gray-50/30 transition-colors cursor-pointer"
                          >
                            <div className="pt-2.5" onClick={(e) => e.stopPropagation()}>
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 text-taniga-emerald rounded-md border-gray-300 focus:ring-taniga-emerald" 
                                checked={selectedItems.has(item.id)}
                                onChange={(e) => handleToggleItem(item.id, e)} 
                              />
                            </div>
                            <div className="w-20 h-20 md:w-24 md:h-24 bg-gray-50 rounded-2xl overflow-hidden shrink-0 border border-gray-100 shadow-sm relative">
                              <Image src={item.image} alt={item.name} fill sizes="96px" className="object-cover" />
                            </div>
                            <div className="flex-1 flex flex-col justify-between">
                              <div>
                                <h4 className="font-bold text-sm md:text-base text-gray-800 line-clamp-1">{item.name}</h4>
                                <p className="text-xs text-taniga-emerald font-black font-poppins mt-1">{item.price}</p>
                              </div>
                              <div className="flex items-center justify-between mt-3" onClick={(e) => e.stopPropagation()}>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleRemoveItem(item.id); }}
                                  className="text-gray-400 hover:text-taniga-danger transition-colors flex items-center gap-1.5 text-xs font-bold"
                                >
                                  <Trash2 className="w-4 h-4" /> Hapus
                                </button>
                                <div className="flex items-center gap-3 bg-white border border-gray-200/80 rounded-xl p-1 shadow-sm">
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); handleUpdateQty(item.id, item.qty, -1); }}
                                    className="w-7 h-7 flex items-center justify-center text-gray-500 font-bold hover:bg-gray-100 rounded-lg"
                                  >-</button>
                                  <span className="text-xs font-black w-8 text-center text-gray-700">{item.qty || 1} {item.unit || "Kg"}</span>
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
              <div className="py-20 text-center text-gray-500 bg-white rounded-[32px] border border-gray-100 flex flex-col items-center justify-center shadow-sm">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 border border-gray-100 shadow-inner">
                  <ShoppingCart className="w-10 h-10 text-gray-300" />
                </div>
                <p className="font-extrabold text-gray-800 text-base mb-1">Keranjang Belanja Anda Kosong</p>
                <p className="text-xs text-gray-400 mb-6 max-w-xs leading-relaxed">Mulai telusuri komoditas segar langsung dari petani koperasi untuk kebutuhan restoran Anda.</p>
                <button 
                  onClick={() => router.push("/categories")}
                  className="bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white text-xs font-bold px-6 py-3.5 rounded-2xl hover:shadow-lg hover:shadow-emerald-500/10 active:scale-95 transition-all"
                >
                  Belanja Komoditas Segar
                </button>
              </div>
            )}
          </div>

          {/* Right Column - Summary */}
          {cartItems.length > 0 && (
            <div className="w-full lg:w-1/3 lg:sticky lg:top-24 space-y-4">
              
              {/* Address Form */}
              <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-5 border-b border-gray-50 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-taniga-emerald" />
                  <h3 className="font-extrabold text-gray-800 text-sm">Alamat Pengiriman</h3>
                </div>
                <div className="p-5 space-y-4">
                  {isLoadingAddress ? (
                    <div className="text-center py-4 text-xs text-gray-400 font-semibold animate-pulse">Memuat alamat pengiriman...</div>
                  ) : isAddressSaved ? (
                    <div className="bg-gradient-to-br from-green-50/50 to-emerald-50/50 p-4 rounded-2xl border border-emerald-500/10 relative">
                      <div className="absolute top-4 right-4 cursor-pointer" onClick={() => setIsAddressSaved(false)}>
                        <span className="text-xs font-black text-taniga-emerald hover:underline">Ubah</span>
                      </div>
                      <h4 className="font-black text-gray-800 text-sm">{addressData.name}</h4>
                      <p className="text-xs text-gray-500 font-bold mt-1">{addressData.phone}</p>
                      <p className="text-xs text-gray-500 mt-2 leading-relaxed">{addressData.address}</p>
                      <div className="mt-3.5 flex items-center gap-1.5 text-[10px] text-blue-600 bg-blue-50/70 w-max px-2.5 py-1 rounded-lg font-bold">
                        <Navigation className="w-3 h-3" /> Koordinat GPS Terkunci
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Nama Penerima</label>
                        <input 
                          type="text" 
                          value={addressData.name}
                          onChange={(e) => setAddressData({...addressData, name: e.target.value})}
                          className="w-full mt-1.5 px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all"
                          placeholder="Nama Resto / Penerima"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">No. Handphone (WA)</label>
                        <input 
                          type="text" 
                          value={addressData.phone}
                          onChange={(e) => setAddressData({...addressData, phone: e.target.value})}
                          className="w-full mt-1.5 px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all"
                          placeholder="081xxxxxxxx"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Alamat Lengkap</label>
                        <textarea 
                          value={addressData.address}
                          onChange={(e) => setAddressData({...addressData, address: e.target.value})}
                          className="w-full mt-1.5 px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all resize-none h-20"
                          placeholder="Nama jalan, nomor boks, gedung, RT/RW, kota"
                        ></textarea>
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-1 block">Tandai Peta Pengiriman (IoT Tracking)</label>
                        <LocationPickerMap 
                          initialLat={addressData.lat} 
                          initialLng={addressData.lng} 
                          onLocationSelect={(lat, lng) => setAddressData({ ...addressData, lat, lng })}
                        />
                      </div>
                      <button 
                        onClick={handleSaveAddress}
                        disabled={!addressData.name || !addressData.phone || !addressData.address}
                        className="w-full py-3.5 mt-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-2xl disabled:opacity-50 hover:shadow-lg transition-all active:scale-95"
                      >
                        Simpan Alamat ke Profil
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-5 border-b border-gray-50 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-taniga-emerald" />
                  <h3 className="font-extrabold text-gray-800 text-sm">Ringkasan Belanja</h3>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex justify-between text-xs text-gray-500 font-bold uppercase tracking-wider">
                    <span>Subtotal Barang</span>
                    <span className="text-gray-800">Rp {cartTotal.toLocaleString("id-ID")}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 font-bold uppercase tracking-wider">
                    <span>Asuransi Kargo</span>
                    <span className="text-gray-800">Rp 15.000</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 font-bold uppercase tracking-wider">
                    <span>Biaya Escrow</span>
                    <span className="text-gray-800">Rp 5.000</span>
                  </div>
                  <div className="pt-4 border-t border-dashed border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                      <span className="font-extrabold text-gray-800 text-sm">Total Pembayaran</span>
                      <span className="text-xl font-black font-poppins text-taniga-pine">Rp {(cartTotal + 15000 + 5000).toLocaleString("id-ID")}</span>
                    </div>
                    <div className="bg-emerald-50/80 text-emerald-800 text-[10px] px-3.5 py-3 rounded-2xl border border-emerald-500/10 flex items-start gap-2.5 leading-relaxed font-semibold">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-taniga-emerald animate-pulse" />
                      <p>Dana Anda diproteksi dengan aman di **Rekening Escrow**. Uang baru dicairkan ke Supplier jika kargo dipastikan terkirim.</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleCheckout}
                    disabled={isProcessing || !isAddressSaved || selectedItems.size === 0}
                    className="w-full bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:shadow-emerald-500/30 hover:brightness-105 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isProcessing ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Memproses Checkout...
                      </>
                    ) : !isAddressSaved ? (
                      "Isi Alamat Dahulu"
                    ) : selectedItems.size === 0 ? (
                      "Pilih Produk"
                    ) : (
                      "Bayar Sekarang"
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
