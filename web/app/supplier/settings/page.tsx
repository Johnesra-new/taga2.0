"use client";

import { Save, Store, User, Phone, MapPin, Camera, Loader2, X, Sparkles } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { compressImageToBase64 } from "@/lib/resilience";
import { useToast } from "@/components/ToastProvider";

export default function SupplierSettings() {
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const [storeName, setStoreName] = useState("Koperasi Anda");
  const [picName, setPicName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      if (user) {
        const { data, error } = await supabase
          .from("users")
          .select("*")
          .eq("id", user.id)
          .single();
        
        if (!error && data) {
          setStoreName(data.store_name || "Koperasi Anda");
          setPicName(data.pic_name || data.name || "");
          setPhone(data.phone || "");
          setAddress(data.address?.address || data.address || "");
          setProfileImage(data.profile_image || "");
        }
      }
    };
    fetchSettings();
  }, [user]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    try {
      const base64 = await compressImageToBase64(file, 400, 0.7);
      setProfileImage(base64);
      
      if (user) {
        const { error } = await supabase
          .from("users")
          .update({ profile_image: base64 })
          .eq("id", user.id);
        
        if (error) throw error;
        showToast("Foto profil berhasil diperbarui!", "success");
      }
    } catch (error) {
      console.error("Gagal upload foto:", error);
      showToast("Gagal memproses foto.", "error");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const removePhoto = async () => {
    setProfileImage("");
    if (user) {
      const { error } = await supabase
        .from("users")
        .update({ profile_image: "" })
        .eq("id", user.id);
      
      if (error) throw error;
      showToast("Foto profil berhasil dihapus.", "success");
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          store_name: storeName,
          pic_name: picName,
          phone: phone,
          address: address, // update simple text or JSON
        })
        .eq("id", user.id);
      
      if (error) throw error;
      showToast("Pengaturan toko berhasil disimpan!", "success");
    } catch (error) {
      showToast("Gagal menyimpan pengaturan.", "error");
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-10 max-w-4xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-2xl font-extrabold font-poppins text-gray-800 tracking-tight">Pengaturan Toko</h2>
        <p className="text-xs md:text-sm text-gray-400 font-semibold mt-1">Kelola identitas profil Koperasi/Supplier B2B Anda.</p>
      </div>

      {/* Profile Photo Section */}
      <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/50 flex items-center gap-3">
          <div className="w-10 h-10 bg-taniga-mint text-taniga-emerald rounded-2xl flex items-center justify-center">
            <Camera className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-gray-800 text-sm">Foto Profil Toko</h3>
        </div>
        
        <div className="p-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative group">
            <div className="w-28 h-28 rounded-full overflow-hidden bg-gray-50 border-4 border-white shadow-md flex items-center justify-center relative">
              {profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profileImage} alt="Foto Profil" className="w-full h-full object-cover" />
              ) : (
                <Store className="w-10 h-10 text-gray-300" />
              )}
            </div>
            <label className="absolute bottom-0 right-0 w-9 h-9 bg-taniga-emerald text-white rounded-full flex items-center justify-center cursor-pointer hover:bg-taniga-pine transition-all shadow-md border-2 border-white active:scale-90">
              <input 
                ref={fileInputRef}
                type="file" 
                accept="image/jpeg,image/png,image/webp" 
                onChange={handlePhotoUpload} 
                className="hidden" 
              />
              {isUploadingPhoto ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
            </label>
          </div>
          <div className="text-center sm:text-left space-y-1">
            <h4 className="font-extrabold text-gray-800 text-base flex items-center gap-1.5 justify-center sm:justify-start">
              <Sparkles className="w-4 h-4 text-taniga-emerald animate-pulse" />
              {storeName}
            </h4>
            <p className="text-xs text-gray-400 font-semibold max-w-sm">Ukuran foto disarankan 400x400 piksel. Foto ini akan muncul di etalase toko Koperasi Anda di layar Buyer.</p>
            <div className="flex gap-2 mt-4 justify-center sm:justify-start pt-1">
              <label className="px-4 py-2 bg-taniga-mint text-taniga-pine text-xs font-black rounded-xl hover:bg-taniga-emerald hover:text-white transition-all cursor-pointer">
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="hidden" />
                Unggah Foto
              </label>
              {profileImage && (
                <button onClick={removePhoto} className="px-4 py-2 bg-gray-50 text-gray-500 text-xs font-black rounded-xl hover:bg-red-50 hover:text-red-500 transition-all flex items-center gap-1">
                  <X className="w-3.5 h-3.5" /> Hapus
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Store Info Form */}
      <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/50 flex items-center gap-3">
          <div className="w-10 h-10 bg-taniga-mint text-taniga-emerald rounded-2xl flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-gray-800 text-sm">Informasi Koperasi & Toko</h3>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Nama Koperasi / Usaha</label>
              <input 
                type="text" 
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Misal: Koperasi Tani Makmur Sejahtera"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Nama Penanggung Jawab (PIC)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                  <User className="w-4 h-4" />
                </span>
                <input 
                  type="text" 
                  value={picName}
                  onChange={(e) => setPicName(e.target.value)}
                  placeholder="Nama Lengkap"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">No. Handphone Koperasi</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                  <Phone className="w-4 h-4" />
                </span>
                <input 
                  type="text" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08123456789"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Alamat Koperasi (Gudang/Kantor)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                  <MapPin className="w-4 h-4" />
                </span>
                <input 
                  type="text" 
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nama jalan, RT/RW, Kecamatan, Kota"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-50 flex justify-end">
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white px-6 py-3.5 rounded-2xl text-xs font-bold shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:shadow-emerald-500/30 hover:brightness-105 active:scale-95 transition-all flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Simpan Perubahan
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
