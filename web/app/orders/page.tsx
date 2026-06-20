"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { MessageCircle, MapPin, Truck, AlertCircle, Thermometer, Box, ShieldCheck, CheckCircle2 } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import TelemetryChart from "@/components/TelemetryChart";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { getOrCreateChat } from "@/lib/chat";
import { useToast } from "@/components/ToastProvider";

const LocationPickerMap = dynamic(() => import("@/components/LocationPickerMap"), { ssr: false });

export default function Orders() {
  const { user } = useAuthStore();
  const router = useRouter();
  const { showToast } = useToast();
  const [temperatureData, setTemperatureData] = useState<number[]>([18, 17, 19, 21, 20, 18, 16]);
  const [timeLabels, setTimeLabels] = useState<string[]>(["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00"]);
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      const fetchOrders = async () => {
        const { data, error } = await supabase
          .from("orders")
          .select(`
            *,
            users:supplier_id (
              name
            )
          `)
          .eq("buyer_id", user.id)
          .order("created_at", { ascending: false });
        
        if (!error && data) {
          const mapped = data.map((d: any) => ({
            id: d.id,
            buyerId: d.buyer_id,
            supplierId: d.supplier_id,
            supplierName: d.users?.name || "Koperasi Tani Makmur",
            total: d.total_price,
            status: d.status,
            shippingAddress: d.shipping_address,
            iotDeviceId: d.iot_device_id,
            paymentMethod: d.payment_method,
            paymentUrl: d.payment_url,
            items: d.items,
            createdAt: d.created_at,
          }));
          setOrders(mapped);
        }
        setIsLoading(false);
      };

      fetchOrders();

      const channel = supabase
        .channel(`public:orders:buyer_id=eq.${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "orders",
            filter: `buyer_id=eq.${user.id}`,
          },
          () => {
            fetchOrders();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setOrders([]);
      setIsLoading(false);
    }
  }, [user]);

  // Simulasi real-time update telemetri
  useEffect(() => {
    const interval = setInterval(() => {
      setTemperatureData(prev => {
        const newData = [...prev.slice(1)];
        const lastTemp = newData[newData.length - 1];
        const newTemp = Number((lastTemp + (Math.random() * 3 - 1.5)).toFixed(1));
        return [...newData, newTemp];
      });
      
      setTimeLabels(prev => {
        const lastTime = prev[prev.length - 1];
        const [hours, minutes] = lastTime.split(":").map(Number);
        let newHours = hours + 1;
        if (newHours >= 24) newHours = 0;
        return [...prev.slice(1), `${newHours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`];
      });
    }, 5000); 

    return () => clearInterval(interval);
  }, []);

  const handleChatClick = async (supplierId: string, supplierName: string) => {
    if (!user) return;
    if (!supplierId) {
      showToast("Suplier tidak dapat dihubungi (ID tidak valid)", "error");
      return;
    }
    try {
      const chatId = await getOrCreateChat(user.id, supplierId, supplierName, user.user_metadata?.full_name || "Pembeli");
      router.push(`/messages/${chatId}`);
    } catch (error) {
      console.error("Gagal memulai chat", error);
      showToast("Gagal memulai chat", "error");
    }
  };

  const handleVerifyReceipt = async (orderId: string, supplierId: string, total: number) => {
    try {
      const { error: orderErr } = await supabase
        .from("orders")
        .update({
          status: "COMPLETED"
        })
        .eq("id", orderId);
      if (orderErr) throw orderErr;

      const { data: supplier, error: getErr } = await supabase
        .from("users")
        .select("wallet_balance")
        .eq("id", supplierId)
        .single();
      if (getErr) throw getErr;

      const currentBalance = Number(supplier?.wallet_balance || 0);

      const { error: walletErr } = await supabase
        .from("users")
        .update({
          wallet_balance: currentBalance + Number(total)
        })
        .eq("id", supplierId);
      if (walletErr) throw walletErr;

      showToast("Pesanan selesai! Dana telah diteruskan ke Suplier.", "success");
    } catch (error) {
      console.error("Gagal verifikasi:", error);
      showToast("Terjadi kesalahan sistem.", "error");
    }
  };

  return (
    <ResponsiveLayout>
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-30 px-4 pt-6 pb-4 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.05)] border-b border-gray-100 flex items-center justify-between">
        <h1 className="text-xl font-bold font-poppins text-gray-800">Pelacakan Pesanan</h1>
        {orders.length > 0 && orders.some(o => o.status === "SHIPPED") && (
          <div className="bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse"></div>
            Sedang Dikirim
          </div>
        )}
      </div>

      <div className="p-4 md:p-8 space-y-6 bg-gray-50/50 min-h-screen pb-24">
        
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-taniga-emerald"></div>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-gray-100">
            <Box className="w-16 h-16 text-gray-300 mb-4" />
            <h2 className="text-xl font-bold text-gray-800 mb-2">Belum ada pesanan</h2>
            <p className="text-gray-500 text-sm">Anda belum melakukan pesanan apapun.</p>
          </div>
        ) : (
          orders.map((order) => (
            <div key={order.id} className="space-y-6 mb-12">
              {/* Order Info & B2B Chat */}
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-gray-500 mb-1 flex items-center gap-2">
                    <span className="font-mono">#{order.id.slice(0, 8)}</span>
                    <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                    <span>{new Date(order.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <h2 className="text-lg font-bold text-gray-800 font-poppins">{order.supplierName || "Koperasi Tani Makmur"}</h2>
                  <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-1">
                    <Truck className="w-4 h-4" /> Pengiriman Reguler (Pick-up Truk Pendingin)
                  </p>
                </div>
                
                <div className="flex flex-col gap-2 w-full md:w-auto">
                  {order.status === "SHIPPED" && (
                    <button 
                      onClick={() => handleVerifyReceipt(order.id, order.supplierId, order.total || 0)}
                      className="px-6 py-2.5 bg-taniga-emerald text-white rounded-xl font-bold text-sm shadow-lg shadow-taniga-emerald/20 hover:bg-taniga-pine transition-colors flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-5 h-5" /> Terima & Verifikasi
                    </button>
                  )}
                  <button 
                    onClick={() => handleChatClick(order.supplierId, order.supplierName || "Koperasi Tani Makmur")}
                    className="px-6 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-5 h-5" /> Chat Suplier
                  </button>
                </div>
              </div>

              {/* Escrow Status Timeline */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 md:p-6 overflow-hidden">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-gray-800 text-sm">Status Keamanan Dana (Escrow)</h3>
                </div>
                
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-100 hidden md:block"></div>
                  
                  <div className="flex flex-col md:flex-row justify-between gap-4 relative z-10">
                    <div className="flex flex-col items-center flex-1 text-center group">
                      <div className="w-8 h-8 rounded-full bg-taniga-emerald text-white flex items-center justify-center shadow-md mb-2 z-10 border-4 border-white">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-bold text-gray-800">Dana Di-hold</h4>
                      <p className="text-[10px] text-gray-500 mt-1 max-w-[120px]">Sistem mengamankan pembayaran</p>
                    </div>
                    
                    <div className="hidden md:block flex-1 border-t-2 border-taniga-emerald mt-4 -mx-10 z-0"></div>

                    <div className="flex flex-col items-center flex-1 text-center group">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md mb-2 z-10 border-4 border-white ${order.status === 'SHIPPED' || order.status === 'COMPLETED' ? 'bg-taniga-emerald text-white' : 'bg-gray-200 text-gray-400'}`}>
                        <Truck className="w-4 h-4" />
                      </div>
                      <h4 className={`text-xs font-bold ${order.status === 'SHIPPED' || order.status === 'COMPLETED' ? 'text-gray-800' : 'text-gray-400'}`}>Barang Dikirim</h4>
                      <p className="text-[10px] text-gray-500 mt-1 max-w-[120px]">Suplier mengirimkan pesanan</p>
                    </div>

                    <div className={`hidden md:block flex-1 border-t-2 mt-4 -mx-10 z-0 ${order.status === 'SHIPPED' || order.status === 'COMPLETED' ? 'border-taniga-emerald' : 'border-gray-100'}`}></div>

                    <div className="flex flex-col items-center flex-1 text-center group">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md mb-2 z-10 border-4 border-white ${order.status === 'COMPLETED' ? 'bg-taniga-emerald text-white' : 'bg-gray-200 text-gray-400'}`}>
                        <Box className="w-4 h-4" />
                      </div>
                      <h4 className={`text-xs font-bold ${order.status === 'COMPLETED' ? 'text-gray-800' : 'text-gray-400'}`}>IoT Verifikasi</h4>
                      <p className="text-[10px] text-gray-500 mt-1 max-w-[120px]">Barang tiba di lokasi tujuan</p>
                    </div>

                    <div className={`hidden md:block flex-1 border-t-2 mt-4 -mx-10 z-0 ${order.status === 'COMPLETED' ? 'border-taniga-emerald' : 'border-gray-100'}`}></div>

                    <div className="flex flex-col items-center flex-1 text-center group">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md mb-2 z-10 border-4 border-white ${order.status === 'COMPLETED' ? 'bg-taniga-emerald text-white' : 'bg-gray-200 text-gray-400'}`}>
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <h4 className={`text-xs font-bold ${order.status === 'COMPLETED' ? 'text-gray-800' : 'text-gray-400'}`}>Dana Cair</h4>
                      <p className="text-[10px] text-gray-500 mt-1 max-w-[120px]">Dana dilepas ke suplier</p>
                    </div>
                  </div>
                </div>
              </div>

              {order.status === "SHIPPED" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Live GPS Map */}
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-4 border-b border-gray-50 flex items-center gap-2">
                      <div className="w-8 h-8 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800 text-sm">Live GPS Tracking</h3>
                        <p className="text-[10px] text-gray-500">Akurasi tinggi via IoT GPS</p>
                      </div>
                    </div>
                    <div className="h-48 md:h-64 w-full bg-gray-100 relative pointer-events-none opacity-80">
                      <LocationPickerMap initialLat={-6.2088} initialLng={106.8456} onLocationSelect={() => {}} />
                      <div className="absolute inset-0 bg-gradient-to-t from-white/60 to-transparent z-[400]"></div>
                      <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm p-3 rounded-xl border border-gray-100 shadow-lg z-[401] flex items-center gap-3">
                        <div className="w-10 h-10 bg-taniga-emerald/10 text-taniga-emerald rounded-full flex items-center justify-center shrink-0">
                          <Truck className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-800">Truk ID: {order.espDeviceId || "B-1234-XYZ"}</p>
                          <p className="text-[10px] text-gray-500">Berjarak 2.4 km dari lokasi Anda</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Telemetry IoT */}
                  <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-red-50 text-red-500 rounded-full flex items-center justify-center">
                          <Thermometer className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-800 text-sm">Suhu Kargo IoT</h3>
                          <p className="text-[10px] text-gray-500">Pembaruan real-time</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Suhu Saat Ini</p>
                        <p className={`font-bold font-poppins text-lg ${temperatureData[temperatureData.length - 1] > 18 ? "text-red-500" : "text-taniga-emerald"}`}>
                          {temperatureData[temperatureData.length - 1]}°C
                        </p>
                      </div>
                    </div>
                    <div className="p-4 h-48 md:h-64">
                      <TelemetryChart temperatureData={temperatureData} timeLabels={timeLabels} />
                    </div>
                    <div className="px-4 pb-4">
                      <div className="bg-orange-50 border border-orange-100 p-3 rounded-xl flex items-start gap-3">
                        <AlertCircle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                        <p className="text-xs text-orange-700 leading-relaxed">
                          Sensor suhu aktif. Pastikan suhu stabil di bawah 18°C untuk menjaga kualitas produk.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-purple-50 text-purple-500 rounded-full flex items-center justify-center">
                      <Box className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-gray-800 text-sm">Isi Muatan ({order.items?.length || 0} Item)</h3>
                  </div>
                  <span className="font-bold text-taniga-pine">Rp {order.total?.toLocaleString('id-ID') || 0}</span>
                </div>
                <div className="p-4 space-y-4">
                  {order.items?.map((item: any, i: number) => (
                    <div key={i} className="flex gap-3">
                      <div className="w-12 h-12 rounded-xl border border-gray-100 overflow-hidden relative shrink-0">
                        {item.image?.startsWith("data:") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <Image src={item.image || "https://images.unsplash.com/photo-1557844352-761f2565b576?auto=format&fit=crop&w=150&q=80"} alt={item.name} fill sizes="48px" className="object-cover" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-gray-800">{item.name}</h4>
                        <p className="text-[10px] text-gray-500 mt-1">Jumlah: <span className="font-bold text-gray-700">{item.qty || 1} {item.unit || "kg"}</span></p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}

      </div>
    </ResponsiveLayout>
  );
}
