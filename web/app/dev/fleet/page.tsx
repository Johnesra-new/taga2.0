"use client";

import { Truck, MapPin, Plus, X, Loader2, Wifi, WifiOff, Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const TelemetryMap = dynamic(() => import("@/components/TelemetryMap"), { ssr: false });
const LocationPickerMap = dynamic(() => import("@/components/LocationPickerMap"), { ssr: false });

interface EspDevice {
  id: string;
  deviceName: string;
  deviceId: string;
  location: string;
  lat: number;
  lng: number;
  status: "online" | "offline" | "maintenance";
  createdAt: any;
}

export default function DevFleet() {
  const [espDevices, setEspDevices] = useState<EspDevice[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddDevice, setShowAddDevice] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newDevice, setNewDevice] = useState({
    deviceName: "",
    deviceId: "",
    location: "",
    lat: -7.9778,
    lng: 112.6349,
  });

  useEffect(() => {
    const fetchDevices = async () => {
      const { data, error } = await supabase
        .from("esp_devices")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Gagal memuat perangkat:", error.message);
      } else if (data) {
        const devices: EspDevice[] = data.map((d: any) => ({
          id: d.id,
          deviceName: d.device_name,
          deviceId: d.device_id,
          location: d.location,
          lat: Number(d.lat),
          lng: Number(d.lng),
          status: d.status,
          createdAt: d.created_at,
        }));
        setEspDevices(devices);
      }
    };

    fetchDevices();

    const channel = supabase
      .channel("public:esp_devices_fleet")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "esp_devices",
        },
        () => {
          fetchDevices();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleAddDevice = async () => {
    if (!newDevice.deviceName.trim() || !newDevice.deviceId.trim()) {
      alert("Nama perangkat dan Device ID wajib diisi.");
      return;
    }
    setIsAdding(true);
    try {
      const { error } = await supabase
        .from("esp_devices")
        .insert({
          device_name: newDevice.deviceName.trim(),
          device_id: newDevice.deviceId.trim(),
          location: newDevice.location.trim(),
          lat: newDevice.lat,
          lng: newDevice.lng,
          status: "offline",
        });
      if (error) throw error;
      setNewDevice({ deviceName: "", deviceId: "", location: "", lat: -7.9778, lng: 112.6349 });
      setShowAddDevice(false);
    } catch (error: any) {
      alert(`Gagal mendaftarkan perangkat. Error: ${error?.message || "Unknown"}`);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteDevice = async (deviceDocId: string) => {
    if (!confirm("Hapus perangkat ini?")) return;
    try {
      const { error } = await supabase
        .from("esp_devices")
        .delete()
        .eq("id", deviceDocId);
      if (error) throw error;
    } catch {
      alert("Gagal menghapus.");
    }
  };

  const onlineCount = espDevices.filter(d => d.status === "online").length;

  const filteredDevices = espDevices.filter(d => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.deviceName.toLowerCase().includes(q) ||
      d.deviceId.toLowerCase().includes(q) ||
      d.location.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold font-poppins text-gray-800">IoT Fleet Management</h2>
          <p className="text-sm text-gray-500">Pemantauan dan registrasi perangkat keras pelacakan.</p>
        </div>
        <button onClick={() => setShowAddDevice(true)} className="bg-taniga-emerald text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-taniga-pine transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" /> Daftarkan IoT Baru
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-500">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Total Alat ESP32</p>
            <p className="text-2xl font-bold font-poppins text-gray-800">{espDevices.length}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-taniga-mint rounded-full flex items-center justify-center text-taniga-emerald">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Sedang Beroperasi (Live)</p>
            <p className="text-2xl font-bold font-poppins text-gray-800">{onlineCount}</p>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gray-50">
          <h3 className="font-bold text-gray-800">Daftar Perangkat</h3>
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Cari perangkat, ID, atau lokasi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-sm pl-9 pr-4 py-2 border border-gray-200 rounded-lg outline-none focus:border-taniga-emerald focus:ring-2 focus:ring-taniga-mint"
            />
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          </div>
        </div>
        {filteredDevices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50 text-xs uppercase font-medium text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3">Nama Perangkat</th>
                  <th className="px-6 py-3">Device ID</th>
                  <th className="px-6 py-3">Lokasi</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredDevices.map((device) => (
                  <tr key={device.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-4 font-bold text-gray-800">{device.deviceName}</td>
                    <td className="px-6 py-4 font-mono text-xs">{device.deviceId}</td>
                    <td className="px-6 py-4 text-xs">{device.location || "-"}</td>
                    <td className="px-6 py-4">
                      {device.status === "online" ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-taniga-emerald"><Wifi className="w-3 h-3" /> Online</span>
                      ) : device.status === "maintenance" ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-gray-500"><WifiOff className="w-3 h-3" /> Maint</span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-gray-400"><WifiOff className="w-3 h-3" /> Offline</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => handleDeleteDevice(device.id)} className="text-xs text-gray-400 hover:text-gray-800 font-semibold">Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-400">
            <MapPin className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="font-semibold text-gray-600">Tidak ada perangkat ditemukan</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-gray-800">Peta Sebaran</h3>
          <span className="text-xs px-2 py-1 bg-taniga-mint text-taniga-emerald rounded-md font-bold">{onlineCount} Live</span>
        </div>
        <div className="h-[400px] w-full bg-gray-200 relative flex items-center justify-center">
          {onlineCount === 0 && (
            <div className="absolute z-10 bg-white/80 backdrop-blur-sm px-6 py-4 rounded-2xl text-center">
              <h4 className="font-bold text-gray-800">Menunggu Koneksi IoT</h4>
            </div>
          )}
          <TelemetryMap lat={-7.9778} lng={112.6349} />
        </div>
      </div>

      {showAddDevice && (
        <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowAddDevice(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-800">Daftarkan Perangkat ESP32</h3>
              <button onClick={() => setShowAddDevice(false)} className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200 transition-colors"><X className="w-4 h-4" /></button>
            </div>
            
            <div className="flex-1 overflow-auto p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
                {/* Form Side */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Nama Perangkat</label>
                    <input type="text" value={newDevice.deviceName} onChange={e => setNewDevice({...newDevice, deviceName: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint" placeholder="Misal: ESP32-Gudang-1" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Device ID (MAC Address)</label>
                    <input type="text" value={newDevice.deviceId} onChange={e => setNewDevice({...newDevice, deviceId: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint font-mono" placeholder="AA:BB:CC:DD:EE:FF" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Lokasi Detail</label>
                    <input type="text" value={newDevice.location} onChange={e => setNewDevice({...newDevice, location: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint" placeholder="Misal: KUD Batu Malang" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Latitude</label>
                      <input type="number" step="0.0001" value={newDevice.lat} onChange={e => setNewDevice({...newDevice, lat: parseFloat(e.target.value) || 0})} className="w-full px-4 py-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint font-mono text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Longitude</label>
                      <input type="number" step="0.0001" value={newDevice.lng} onChange={e => setNewDevice({...newDevice, lng: parseFloat(e.target.value) || 0})} className="w-full px-4 py-3 bg-gray-50 border rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint font-mono text-sm" />
                    </div>
                  </div>

                  <div className="pt-4">
                    <button onClick={handleAddDevice} disabled={isAdding} className="w-full py-3.5 bg-taniga-emerald text-white rounded-xl font-bold text-sm hover:bg-taniga-pine shadow-md shadow-taniga-emerald/20 transition-all flex items-center justify-center gap-2">
                      {isAdding ? <><Loader2 className="w-4 h-4 animate-spin"/> Mendaftarkan...</> : <><Plus className="w-4 h-4"/> Daftarkan Perangkat</>}
                    </button>
                  </div>
                </div>

                {/* Map Side */}
                <div className="h-64 md:h-full min-h-[300px] bg-gray-100 rounded-2xl overflow-hidden relative border border-gray-200">
                  <LocationPickerMap 
                    initialLat={newDevice.lat} 
                    initialLng={newDevice.lng} 
                    onLocationSelect={(lat, lng) => setNewDevice({...newDevice, lat, lng})} 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
