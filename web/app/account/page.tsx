"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import Auth from "@/components/Auth";
import { useAuthStore } from "@/store/authStore";
import { UserCircle, Store, FileText, Settings, ChevronRight, CheckCircle2, ShieldCheck, ShoppingCart, Star } from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ToastProvider";
import ProductDetailModal from "@/components/ProductDetailModal";

const LocationPickerMap = dynamic(() => import("@/components/LocationPickerMap"), { ssr: false });

export default function Account() {
  const { user, role, isLoading } = useAuthStore();
  const { showToast } = useToast();
  const [showKycForm, setShowKycForm] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  
  const [kycLocation, setKycLocation] = useState({ lat: -6.200000, lng: 106.816666 });
  const [kycBusinessName, setKycBusinessName] = useState("");
  const [kycAddress, setKycAddress] = useState("");
  const [kycNpwp, setKycNpwp] = useState("");
  
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [npwpFile, setNpwpFile] = useState<File | null>(null);
  const [storeFile, setStoreFile] = useState<File | null>(null);

  const [profileData, setProfileData] = useState({ name: "", address: "" });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [favoriteStores, setFavoriteStores] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      const fetchUserData = async () => {
        const { data, error } = await supabase
          .from("users")
          .select("*")
          .eq("id", user.id)
          .single();
        if (!error && data) {
          const addrText = (data.address && typeof data.address === 'object' && 'text' in data.address) 
            ? (data.address as any).text 
            : (data.address || "");
          setProfileData({
            name: data.name || user.email || "Pengguna Taniga",
            address: addrText
          });
        }
      };
      fetchUserData();

      // Fetch favorites
      const fetchFavorites = async () => {
        const { data, error } = await supabase
          .from("favorites")
          .select(`
            supplier_id,
            added_at,
            users:supplier_id (
              name,
              profile_image
            )
          `)
          .eq("user_id", user.id);
        
        if (!error && data) {
          const stores = data.map((fav: any) => ({
            id: fav.supplier_id,
            supplierId: fav.supplier_id,
            supplierName: fav.users?.name || "Koperasi Tani Makmur",
            profileImage: fav.users?.profile_image || "",
            addedAt: fav.added_at,
          }));
          setFavoriteStores(stores);
        }
      };
      fetchFavorites();

      // Subscribe to favorites changes
      const channelFavorites = supabase
        .channel(`public:favorites:user_id=eq.${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "favorites",
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            fetchFavorites();
          }
        )
        .subscribe();

      // Fetch products recommendations
      const fetchProducts = async () => {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .limit(20);
        
        if (!error && data) {
          const mapped = data.map((p: any) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            stock: p.stock,
            images: p.images,
            image: p.images?.[0] || "",
            category: p.category,
            weight: p.weight,
            supplierId: p.supplier_id,
          }));
          const shuffled = mapped.sort(() => 0.5 - Math.random()).slice(0, 4);
          setRecommendedProducts(shuffled);
        }
      };
      fetchProducts();

      // Subscribe to products changes
      const channelProducts = supabase
        .channel(`public:products_rec`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "products",
          },
          () => {
            fetchProducts();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channelFavorites);
        supabase.removeChannel(channelProducts);
      };
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSavingProfile(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          name: profileData.name,
          address: { text: profileData.address }
        })
        .eq("id", user.id);
      
      if (error) throw error;
      showToast("Profil berhasil diperbarui!", "success");
      setShowEditProfile(false);
    } catch (error) {
      console.error("Gagal update profil:", error);
      showToast("Terjadi kesalahan saat menyimpan profil.", "error");
    } finally {
      setIsSavingProfile(false);
    }
  };

  if (isLoading) {
    return (
      <ResponsiveLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <div className="w-10 h-10 border-4 border-taniga-emerald border-t-transparent rounded-full animate-spin"></div>
        </div>
      </ResponsiveLayout>
    );
  }

  if (!user) {
    return (
      <ResponsiveLayout>
        <div className="p-4 md:p-10 max-w-md mx-auto w-full">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold font-poppins text-gray-800">Selamat Datang</h2>
            <p className="text-sm text-gray-500 mt-2">Masuk untuk mengelola pesanan B2B Anda.</p>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100">
            <Auth />
          </div>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      {/* Profile Header (Premium) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-taniga-pine to-taniga-emerald rounded-b-[2.5rem] md:rounded-[2.5rem] md:m-4 shadow-lg">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        
        <div className="px-6 pt-12 pb-8 md:p-12 relative z-10">
          {role === "supplier" && (
            <Link href="/supplier" className="absolute top-6 right-6 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full text-xs font-bold text-white flex items-center gap-1 hover:bg-white/30 transition-all shadow-sm border border-white/20">
              Buka Dasbor Toko <ChevronRight className="w-3 h-3" />
            </Link>
          )}
          
          <div className="flex flex-col md:flex-row items-center gap-5">
            <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-md border-2 border-white/20 shadow-xl">
              <UserCircle className="w-16 h-16 text-white" />
            </div>
            <div className="text-center md:text-left">
              <h2 className="text-2xl md:text-3xl font-bold font-poppins text-white tracking-tight">{profileData.name || user.user_metadata?.full_name || user.email || "Pengguna Taniga"}</h2>
              <p className="text-sm text-white/80 mt-1">{user.email}</p>
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-taniga-mint text-taniga-pine text-[10px] md:text-xs font-bold rounded-full uppercase tracking-wider shadow-sm">
                <ShieldCheck className="w-3 h-3" /> Akun Terverifikasi ({role})
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6 md:space-y-8 -mt-4 relative z-20">
        
        {/* KYC Section */}
        {role === "buyer" && !showKycForm && (
          <div className="bg-white p-5 rounded-3xl shadow-lg shadow-gray-200/50 border border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-500 shrink-0">
                <Store className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-800">Buka Toko Koperasi</h3>
                <p className="text-xs text-gray-500 mt-1">Jadilah suplier dan jual komoditas Anda ke seluruh negeri.</p>
              </div>
            </div>
            <button 
              onClick={() => setShowKycForm(true)}
              className="w-full sm:w-auto px-6 py-2.5 bg-taniga-warning text-white text-sm font-bold rounded-xl hover:bg-orange-700 transition-colors shadow-md shadow-orange-600/20"
            >
              Ajukan KYC
            </button>
          </div>
        )}

        {/* KYC Form */}
        {showKycForm && (
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold font-poppins text-gray-800">Verifikasi Dokumen (KYC)</h3>
                <p className="text-xs text-gray-500 mt-1">Pastikan data sesuai dengan dokumen legal.</p>
              </div>
              <button onClick={() => setShowKycForm(false)} className="text-sm font-semibold text-gray-400 hover:text-gray-800 transition-colors">Batal</button>
            </div>
            
            <form 
              className="space-y-5"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!ktpFile || !npwpFile || !storeFile) {
                  showToast("Foto KTP, Foto NPWP, dan Foto Toko wajib diunggah.", "error");
                  return;
                }

                const btn = e.currentTarget.querySelector('button[type="submit"]') as HTMLButtonElement;
                const originalText = btn.innerHTML;
                btn.innerHTML = '<div class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Menyimpan...';
                btn.disabled = true;
                
                try {
                  if (user) {
                    // Helper untuk compress image menjadi Base64 string (agar cukup di Firestore 1MB limit dan 100% Free)
                    const compressImageToBase64 = (file: File): Promise<string> => {
                      return new Promise((resolve, reject) => {
                        const reader = new FileReader();
                        reader.readAsDataURL(file);
                        reader.onload = (event) => {
                          const img = new window.Image();
                          img.src = event.target?.result as string;
                          img.onload = () => {
                            const canvas = document.createElement("canvas");
                            const MAX_WIDTH = 800;
                            const scaleSize = MAX_WIDTH / img.width;
                            canvas.width = MAX_WIDTH;
                            canvas.height = img.height * scaleSize;
                            const ctx = canvas.getContext("2d");
                            ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
                            // Kualitas 0.6 untuk mengurangi ukuran Base64 string drastis
                            const dataUrl = canvas.toDataURL("image/jpeg", 0.6);
                            resolve(dataUrl);
                          };
                          img.onerror = (err) => reject(err);
                        };
                        reader.onerror = (err) => reject(err);
                      });
                    };

                    const ktpUrl = await compressImageToBase64(ktpFile);
                    const npwpUrl = await compressImageToBase64(npwpFile);
                    const storeUrl = await compressImageToBase64(storeFile);

                    const { error: kycError } = await supabase
                      .from("kyc_documents")
                      .insert({
                        id: user.id,
                        business_name: kycBusinessName,
                        id_card_url: ktpUrl,
                        npwp_url: npwpUrl,
                        status: "PENDING",
                      });
                    if (kycError) throw kycError;

                    const { error: userError } = await supabase
                      .from("users")
                      .update({
                        store_name: kycBusinessName,
                        profile_image: storeUrl,
                        address: {
                          text: kycAddress,
                          lat: kycLocation.lat,
                          lng: kycLocation.lng,
                        }
                      })
                      .eq("id", user.id);
                    if (userError) throw userError;
                    showToast("Pengajuan berhasil dikirim. Tunggu 3x24 jam untuk diverifikasi dan bisa diakses.", "success");
                    setShowKycForm(false);
                  }
                } catch (error) {
                  showToast("Gagal mengirim KYC.", "error");
                  console.error("KYC Submit Error:", error);
                } finally {
                  btn.innerHTML = originalText;
                  btn.disabled = false;
                }
              }}
            >
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Nama Usaha / Toko</label>
                <input 
                  type="text" 
                  value={kycBusinessName}
                  onChange={(e) => setKycBusinessName(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-4 focus:ring-taniga-mint focus:border-taniga-emerald" 
                  placeholder="Misal: Koperasi Tani Makmur" 
                  required 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Alamat Lengkap Sesuai KTP</label>
                <textarea 
                  value={kycAddress}
                  onChange={(e) => setKycAddress(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-4 focus:ring-taniga-mint focus:border-taniga-emerald resize-none h-20" 
                  placeholder="Jl. Merdeka No 12..." 
                  required 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Nomor NPWP</label>
                <input 
                  type="text" 
                  value={kycNpwp}
                  onChange={(e) => setKycNpwp(e.target.value)}
                  className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-4 focus:ring-taniga-mint focus:border-taniga-emerald" 
                  placeholder="12.345.678.9-012.000" 
                  required 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Lokasi Toko / Lahan (Penjemputan)</label>
                <p className="text-[10px] text-gray-500 mb-2">Tandai lokasi presisi agar tim logistik mudah melakukan penjemputan kargo IoT.</p>
                <LocationPickerMap 
                  initialLat={kycLocation.lat} 
                  initialLng={kycLocation.lng} 
                  onLocationSelect={(lat, lng) => setKycLocation({ lat, lng })}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Upload KTP</label>
                  <label className="w-full h-32 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center text-gray-500 hover:bg-taniga-mint/30 hover:border-taniga-emerald hover:text-taniga-emerald transition-colors cursor-pointer group relative overflow-hidden">
                    <input type="file" accept="image/*" onChange={(e) => setKtpFile(e.target.files?.[0] || null)} className="hidden" />
                    {ktpFile ? (
                      <span className="text-xs font-medium text-taniga-emerald text-center px-2">{ktpFile.name}</span>
                    ) : (
                      <>
                        <FileText className="w-8 h-8 mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-medium">Pilih File Foto</span>
                      </>
                    )}
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Upload NPWP</label>
                  <label className="w-full h-32 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center text-gray-500 hover:bg-taniga-mint/30 hover:border-taniga-emerald hover:text-taniga-emerald transition-colors cursor-pointer group relative overflow-hidden">
                    <input type="file" accept="image/*" onChange={(e) => setNpwpFile(e.target.files?.[0] || null)} className="hidden" />
                    {npwpFile ? (
                      <span className="text-xs font-medium text-taniga-emerald text-center px-2">{npwpFile.name}</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-8 h-8 mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-medium">Pilih File Foto</span>
                      </>
                    )}
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Upload Toko</label>
                  <label className="w-full h-32 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center text-gray-500 hover:bg-taniga-mint/30 hover:border-taniga-emerald hover:text-taniga-emerald transition-colors cursor-pointer group relative overflow-hidden">
                    <input type="file" accept="image/*" onChange={(e) => setStoreFile(e.target.files?.[0] || null)} className="hidden" />
                    {storeFile ? (
                      <span className="text-xs font-medium text-taniga-emerald text-center px-2">{storeFile.name}</span>
                    ) : (
                      <>
                        <Store className="w-8 h-8 mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-medium">Pilih File Foto</span>
                      </>
                    )}
                  </label>
                </div>
              </div>
              
              <div className="pt-2">
                <button type="submit" className="w-full py-3.5 bg-taniga-emerald text-white rounded-xl font-bold text-sm hover:bg-taniga-pine active:scale-95 transition-all shadow-md shadow-taniga-emerald/20 flex items-center justify-center gap-2">
                  Kirim Pengajuan KYC
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Menu List */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div 
            onClick={() => setShowEditProfile(!showEditProfile)}
            className="flex items-center justify-between p-5 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-50 group-hover:bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100 transition-colors">
                <Settings className="w-6 h-6 text-gray-500 group-hover:text-taniga-emerald transition-colors" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800">Edit Profil</h4>
                <p className="text-xs text-gray-500 mt-0.5">Ubah nama penerima dan alamat</p>
              </div>
            </div>
            <ChevronRight className={`w-5 h-5 text-gray-300 group-hover:text-taniga-emerald transition-transform ${showEditProfile ? 'rotate-90' : ''}`} />
          </div>

          {/* Form Edit Profil */}
          {showEditProfile && (
            <div className="p-5 bg-gray-50/50 border-b border-gray-100">
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Nama Penerima</label>
                  <input 
                    type="text" 
                    value={profileData.name}
                    onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                    className="w-full text-sm px-4 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-taniga-mint" 
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Alamat Pengiriman</label>
                  <textarea 
                    value={profileData.address}
                    onChange={(e) => setProfileData({...profileData, address: e.target.value})}
                    className="w-full text-sm px-4 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-taniga-mint h-24 resize-none" 
                    placeholder="Contoh: Jl. Semeru No. 12, Malang..."
                    required 
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <button 
                    type="submit" 
                    disabled={isSavingProfile}
                    className="px-6 py-2 bg-taniga-emerald text-white rounded-lg text-sm font-bold hover:bg-taniga-pine transition-all disabled:opacity-50"
                  >
                    {isSavingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="flex items-center justify-between p-5 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-50 group-hover:bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100 transition-colors">
                <FileText className="w-6 h-6 text-gray-500 group-hover:text-taniga-emerald transition-colors" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800">Pesanan Saya</h4>
                <p className="text-xs text-gray-500 mt-0.5">Lacak status dan riwayat</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-taniga-emerald transition-colors transform group-hover:translate-x-1" />
          </div>

          <div 
            onClick={() => setShowFavorites(!showFavorites)}
            className="flex items-center justify-between p-5 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-50 group-hover:bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100 transition-colors">
                <Store className="w-6 h-6 text-gray-500 group-hover:text-taniga-emerald transition-colors" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800">Toko Favorit</h4>
                <p className="text-xs text-gray-500 mt-0.5">Lihat daftar supplier langganan</p>
              </div>
            </div>
            <div className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-taniga-emerald focus:ring-offset-2 bg-gray-200">
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showFavorites ? 'translate-x-6 bg-taniga-emerald' : 'translate-x-1'}`} />
            </div>
          </div>
        </div>
        
        {/* Toko Favorit Section */}
        {showFavorites && (
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 animate-in fade-in duration-300">
            <h3 className="text-lg font-bold font-poppins text-gray-800 mb-4">Daftar Toko Favorit</h3>
            <div className="space-y-4">
              {favoriteStores.length > 0 ? (
                favoriteStores.map((store) => (
                  <div key={store.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-2xl hover:border-taniga-emerald/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-gray-100 rounded-full overflow-hidden relative flex items-center justify-center">
                        <Store className="w-6 h-6 text-gray-400" />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-800">{store.supplierName}</h4>
                        <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <Star className="w-3 h-3 text-orange-400 fill-orange-400" /> Suplier Terverifikasi
                        </p>
                      </div>
                    </div>
                    <Link href={`/store/${store.supplierId}`} className="px-4 py-2 bg-taniga-mint text-taniga-pine text-xs font-bold rounded-lg hover:bg-taniga-emerald hover:text-white transition-colors">
                      Kunjungi
                    </Link>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500 text-sm">
                  <Store className="w-12 h-12 mx-auto mb-2 opacity-20" />
                  Belum ada toko yang difavoritkan.
                </div>
              )}
            </div>
          </div>
        )}

        <button 
          onClick={() => {
            useAuthStore.getState().logout();
          }}
          className="w-full py-4 bg-white text-taniga-danger rounded-2xl font-bold text-sm border border-red-100 hover:bg-red-50 hover:border-red-200 transition-colors shadow-sm mb-12"
        >
          Keluar dari Akun
        </button>

        {/* Rekomendasi Produk */}
        <div className="pt-6 border-t border-gray-200/60">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold font-poppins text-gray-800">Rekomendasi untuk Anda</h3>
            <Link href="/" className="text-xs font-bold text-taniga-emerald flex items-center hover:text-taniga-pine">
              Lihat Semua <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {recommendedProducts.map((product) => {
              const productImg = product.images?.[0] || product.image;
              const isBase64 = productImg?.startsWith("data:");
              return (
                <div onClick={() => setSelectedProduct(product)} key={product.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow group cursor-pointer">
                  <div className="h-32 bg-gray-100 relative overflow-hidden">
                    {isBase64 ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={productImg} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <Image src={productImg} alt={product.name} fill sizes="400px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    )}
                  </div>
                  <div className="p-3">
                    <h4 className="font-semibold text-xs md:text-sm text-gray-800 line-clamp-2 min-h-[2rem]">{product.name}</h4>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-bold font-poppins text-taniga-pine text-xs md:text-sm">{product.price}</span>
                      <button className="w-7 h-7 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center hover:bg-taniga-emerald hover:text-white transition-colors">
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Modal Detail Produk */}
      <ProductDetailModal 
        product={selectedProduct} 
        isOpen={!!selectedProduct} 
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={(product) => setSelectedProduct(product)}
      />
    </ResponsiveLayout>
  );
}
