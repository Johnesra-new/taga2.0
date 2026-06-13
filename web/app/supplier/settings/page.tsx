"use client";

import { Save, Store, User, Phone, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";

export default function SupplierSettings() {
  const { user } = useAuthStore();
  const [storeName, setStoreName] = useState("Memuat...");
  const [picName, setPicName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      if (user) {
        const docSnap = await getDoc(doc(db, "users", user.uid));
        if (docSnap.exists()) {
          const data = docSnap.data();
          setStoreName(data.storeName || "Belum Diatur");
          setPicName(data.picName || user.displayName || "");
          setPhone(data.phone || "");
          setAddress(data.address || "");
        }
      }
    };
    fetchSettings();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        picName,
        phone,
        address
      });
      alert("Pengaturan toko berhasil disimpan!");
    } catch (error) {
      alert("Gagal menyimpan pengaturan.");
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-10 max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <h2 className="text-2xl font-bold font-poppins text-gray-800">Pengaturan Toko</h2>
        <p className="text-sm text-gray-500 mt-1">Kelola informasi profil Koperasi/Supplier Anda.</p>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
          <div className="w-10 h-10 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-gray-800">Profil Bisnis</h3>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Store className="w-3.5 h-3.5" /> Nama Toko / Koperasi
              </label>
              <input 
                type="text" 
                value={storeName} 
                disabled
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-500 font-medium cursor-not-allowed" 
              />
              <p className="text-[10px] text-gray-400 mt-1">Nama telah diverifikasi oleh sistem KYC dan tidak dapat diubah.</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                <User className="w-3.5 h-3.5" /> Nama Penanggung Jawab
              </label>
              <input 
                type="text" 
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-taniga-mint focus:border-taniga-emerald outline-none transition-all" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Phone className="w-3.5 h-3.5" /> Nomor Telepon / WA
              </label>
              <input 
                type="text" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-taniga-mint focus:border-taniga-emerald outline-none transition-all" 
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5" /> Alamat Lengkap Operasional
              </label>
              <textarea 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm h-24 resize-none focus:ring-2 focus:ring-taniga-mint focus:border-taniga-emerald outline-none transition-all" 
              />
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 flex justify-end">
            <button 
              onClick={handleSave} 
              disabled={isSaving}
              className="bg-taniga-emerald text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-taniga-pine active:scale-95 transition-all shadow-md shadow-taniga-emerald/20 flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
