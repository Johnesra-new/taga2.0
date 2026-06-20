"use client";

import { useState, useEffect } from "react";
import { Package, Truck, CheckCircle2, MapPin, AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import IoTScanner from "@/components/IoTScanner";
import { useToast } from "@/components/ToastProvider";

export default function SupplierOrders() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"unpaid" | "toship" | "shipped">("toship");
  const [showScanner, setShowScanner] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          total_price,
          status,
          shipping_address,
          iot_device_id,
          items,
          created_at,
          buyer:buyer_id ( name )
        `)
        .eq("supplier_id", user.id);
      
      if (!error && data) {
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders();

      const channel = supabase
        .channel(`public:orders_supplier:${user.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `supplier_id=eq.${user.id}` }, () => {
          fetchOrders();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const handleScanSuccess = async (deviceId: string) => {
    if (!activeOrderId) return;
    
    try {
      const { error } = await supabase
        .from("orders")
        .update({
          status: "SHIPPED",
          iot_device_id: deviceId
        })
        .eq("id", activeOrderId);
      
      if (error) throw error;
      showToast("Kargo berhasil ditautkan & dikirim!", "success");

      setTimeout(() => {
        setShowScanner(false);
        setActiveOrderId(null);
        setActiveTab("shipped");
        fetchOrders();
      }, 1500);
    } catch (error) {
      console.error("Gagal mengupdate order:", error);
      showToast("Gagal memproses pengiriman. Silakan coba lagi.", "error");
    }
  };

  const getFilteredOrders = (statusCondition: (status: string) => boolean) => {
    return orders.filter(order => statusCondition(order.status || "UNPAID"));
  };

  return (
    <div className="bg-gray-50 min-h-[calc(100vh-64px)] space-y-6 pb-20 animate-in fade-in duration-300">
      
      {/* Modern Tabs */}
      <div className="bg-white border-b border-gray-100 flex sticky top-0 z-30 shadow-sm">
        <button 
          onClick={() => setActiveTab("unpaid")}
          className={`flex-1 py-4 text-xs font-black text-center border-b-2 uppercase tracking-wider transition-colors ${
            activeTab === "unpaid" ? "border-taniga-emerald text-taniga-emerald" : "border-transparent text-gray-400"
          }`}
        >
          Belum Bayar
        </button>
        <button 
          onClick={() => setActiveTab("toship")}
          className={`flex-1 py-4 text-xs font-black text-center border-b-2 uppercase tracking-wider transition-colors ${
            activeTab === "toship" ? "border-taniga-emerald text-taniga-emerald" : "border-transparent text-gray-400"
          }`}
        >
          Perlu Dikirim
        </button>
        <button 
          onClick={() => setActiveTab("shipped")}
          className={`flex-1 py-4 text-xs font-black text-center border-b-2 uppercase tracking-wider transition-colors ${
            activeTab === "shipped" ? "border-taniga-emerald text-taniga-emerald" : "border-transparent text-gray-400"
          }`}
        >
          Dikirim / Selesai
        </button>
      </div>

      {/* Content Area */}
      <div className="max-w-4xl mx-auto w-full px-4">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-taniga-emerald" />
          </div>
        ) : (
          <>
            {activeTab === "toship" && (
              <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                {getFilteredOrders(s => s === "TO_SHIP").map(order => (
                  <div key={order.id} className="bg-white p-5 rounded-[28px] border border-gray-100 shadow-sm space-y-4 hover:shadow-md transition-all">
                    <div className="flex justify-between items-start border-b border-gray-50 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 bg-taniga-mint rounded-xl flex items-center justify-center text-taniga-emerald shadow-inner">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">#{order.id.slice(0, 8)}</p>
                          <h4 className="text-sm font-extrabold text-gray-800">{(order.buyer as any)?.name || "Pembeli"}</h4>
                        </div>
                      </div>
                      <span className="text-[9px] font-black text-emerald-800 bg-taniga-mint px-2.5 py-1 rounded-full uppercase tracking-wider">Siap Kirim</span>
                    </div>
                    
                    <div className="space-y-2">
                      {(order.items || []).map((item: any, i: number) => (
                        <div key={i} className="flex justify-between text-xs font-semibold text-gray-500">
                          <span>{item.name} ({item.qty} {item.unit || "Kg"})</span>
                          <span className="font-bold text-gray-800">
                            Rp {(Number(item.price) * item.qty).toLocaleString('id-ID')}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
                      <div>
                        <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider leading-none mb-1">Total Transaksi</span>
                        <span className="block text-base font-black font-poppins text-taniga-pine">
                          Rp {Number(order.total_price).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <button 
                        onClick={() => {
                          setActiveOrderId(order.id);
                          setShowScanner(true);
                        }}
                        className="px-4 py-2.5 bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/10 hover:shadow-lg active:scale-95 transition-all flex items-center gap-2"
                      >
                        <Truck className="w-4 h-4" />
                        Kirim Kargo
                      </button>
                    </div>
                  </div>
                ))}
                {getFilteredOrders(s => s === "TO_SHIP").length === 0 && (
                  <div className="text-center py-20 bg-white rounded-[32px] border border-gray-100 flex flex-col items-center justify-center shadow-sm">
                    <AlertCircle className="w-8 h-8 text-gray-300 mb-2" />
                    <p className="text-xs font-black text-gray-400 uppercase tracking-wider">Kargo Bersih</p>
                    <p className="text-xs text-gray-400 mt-1">Saat ini tidak ada pesanan baru yang harus dikirim.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "shipped" && (
              <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                {getFilteredOrders(s => s === "SHIPPED" || s === "COMPLETED").map(order => (
                  <div key={order.id} className="bg-white p-5 rounded-[28px] border border-emerald-500/10 relative overflow-hidden shadow-sm">
                    <div className="absolute top-0 right-0 bg-taniga-emerald text-white text-[9px] font-black px-3.5 py-1.5 rounded-bl-2xl uppercase tracking-wider">
                      {order.status === "COMPLETED" ? "Selesai" : "Dipantau IoT"}
                    </div>
                    
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-taniga-mint rounded-2xl flex items-center justify-center text-taniga-emerald border border-taniga-emerald/10 shadow-inner">
                        <CheckCircle2 className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-gray-800">
                          {order.status === "COMPLETED" ? "Kargo Telah Tiba" : "Kargo Dalam Perjalanan"}
                        </h4>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">#{order.id.slice(0, 8)} - {(order.buyer as any)?.name}</p>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 mb-4 space-y-2">
                      <div className="flex justify-between items-center text-xs font-semibold">
                        <span className="text-gray-500">ID Sensor IoT:</span>
                        <span className="font-mono font-bold text-gray-700 bg-gray-200/60 px-2.5 py-0.5 rounded-lg text-[10px]">{order.iot_device_id || "ESP32_TANIGA_001"}</span>
                      </div>
                      {order.status !== "COMPLETED" && (
                        <div className="flex items-center gap-2 text-xs text-taniga-pine font-bold bg-taniga-mint px-2 py-1.5 rounded-lg border border-taniga-emerald/10">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-taniga-emerald opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-taniga-emerald"></span>
                          </span>
                          Sensor aktif mengirimkan data telemetri
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={() => router.push(`/tracking/${order.iot_device_id || 'ESP32_TANIGA_001'}`)}
                      className="w-full py-3 bg-gray-50 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-100 transition-all flex items-center justify-center gap-2 border border-gray-100"
                    >
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      Pantau Lokasi & Grafik Suhu
                    </button>
                  </div>
                ))}
                {getFilteredOrders(s => s === "SHIPPED" || s === "COMPLETED").length === 0 && (
                  <div className="text-center py-20 bg-white rounded-[32px] border border-gray-100 flex flex-col items-center justify-center shadow-sm">
                    <AlertCircle className="w-8 h-8 text-gray-300 mb-2" />
                    <p className="text-xs font-black text-gray-400 uppercase tracking-wider">Tidak Ada Pengiriman</p>
                    <p className="text-xs text-gray-400 mt-1">Saat ini belum ada armada logistik Anda yang berjalan.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "unpaid" && (
              <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                {getFilteredOrders(s => s === "UNPAID").map(order => (
                  <div key={order.id} className="bg-white p-5 rounded-[28px] border border-gray-100 shadow-sm flex justify-between items-center opacity-75">
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">#{order.id.slice(0, 8)}</p>
                      <h4 className="text-sm font-extrabold text-gray-800">{(order.buyer as any)?.name || "Pembeli"}</h4>
                    </div>
                    <span className="text-[9px] font-black text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Belum Lunas</span>
                  </div>
                ))}
                {getFilteredOrders(s => s === "UNPAID").length === 0 && (
                  <div className="text-center py-20 bg-white rounded-[32px] border border-gray-100 flex flex-col items-center justify-center shadow-sm">
                    <AlertCircle className="w-8 h-8 text-gray-300 mb-2" />
                    <p className="text-xs font-black text-gray-400 uppercase tracking-wider">Tagihan Bersih</p>
                    <p className="text-xs text-gray-400 mt-1">Semua pesanan saat ini sudah terbayar lunas.</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Camera Barcode Scanner Overlay */}
      {showScanner && (
        <IoTScanner 
          onClose={() => {
            setShowScanner(false);
            setActiveOrderId(null);
          }} 
          onScanSuccess={handleScanSuccess} 
        />
      )}
    </div>
  );
}
