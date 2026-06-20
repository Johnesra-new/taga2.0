"use client";

import { Package, Plus, Loader2, X, Trash2, Edit3, ImagePlus, Eye, EyeOff, Sparkles, DollarSign, Archive, MessageSquare } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { compressImageToBase64 } from "@/lib/resilience";
import Image from "next/image";
import { useToast } from "@/components/ToastProvider";

interface ProductForm {
  name: string;
  price: string;
  unit: string;
  image: string;
  images: string[];
  rating: number;
  sold: string;
  stock: string;
  description: string;
  category: string;
}

const emptyForm: ProductForm = {
  name: "", price: "", unit: "Kg", image: "", images: [], rating: 4.8, sold: "0", stock: "", description: "", category: "Sayuran",
};

export default function SupplierProducts() {
  const { user } = useAuthStore();
  const { showToast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [storeName, setStoreName] = useState("Koperasi Anda");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<ProductForm>({ ...emptyForm });
  const [uploadingImages, setUploadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProducts = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("supplier_id", user.id);
      
      if (!error && data) {
        setProducts(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      const fetchStoreName = async () => {
        const { data } = await supabase
          .from("users")
          .select("name")
          .eq("id", user.id)
          .single();
        if (data) {
          setStoreName(data.name || "Koperasi Anda");
        }
      };
      fetchStoreName();
      fetchProducts();
    }
  }, [user]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowModal(true);
  };

  const openEditModal = (product: any) => {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      price: product.price?.toString() || "",
      unit: product.weight || "Kg",
      image: product.image_url || "",
      images: product.images || [],
      rating: product.rating || 4.8,
      sold: product.sold || "0",
      stock: product.stock?.toString() || "",
      description: product.description || "",
      category: product.category || "Sayuran",
    });
    setShowModal(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const currentCount = form.images.length;
    const maxNew = 4 - currentCount;
    if (maxNew <= 0) {
      showToast("Maksimal 4 foto per produk.", "error");
      return;
    }

    setUploadingImages(true);
    try {
      const filesToProcess = Array.from(files).slice(0, maxNew);
      const compressed: string[] = [];

      for (const file of filesToProcess) {
        const base64 = await compressImageToBase64(file);
        compressed.push(base64);
      }

      if (!form.image && compressed.length > 0) {
        setForm(prev => ({
          ...prev,
          image: compressed[0],
          images: [...prev.images, ...compressed],
        }));
      } else {
        setForm(prev => ({
          ...prev,
          images: [...prev.images, ...compressed],
        }));
      }
      showToast("Gambar berhasil diproses!");
    } catch (error) {
      showToast("Gagal memproses gambar.", "error");
      console.error(error);
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImage = (index: number) => {
    setForm(prev => {
      const newImages = prev.images.filter((_, i) => i !== index);
      return {
        ...prev,
        images: newImages,
        image: newImages[0] || "",
      };
    });
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.price.trim()) {
      showToast("Nama dan harga produk wajib diisi.", "error");
      return;
    }
    setIsSubmitting(true);
    try {
      const productPayload = {
        name: form.name.trim(),
        price: Number(form.price),
        weight: form.unit,
        image_url: form.images[0] || form.image || "",
        images: form.images,
        stock: form.stock ? parseInt(form.stock) : 0,
        description: form.description.trim(),
        category: form.category
      };

      if (editingId) {
        const { error } = await supabase
          .from("products")
          .update(productPayload)
          .eq("id", editingId);
        
        if (error) throw error;
        showToast("Produk berhasil diperbarui!", "success");
      } else {
        const { error } = await supabase
          .from("products")
          .insert({
            ...productPayload,
            supplier_id: user?.id,
          });
        
        if (error) throw error;
        showToast("Produk baru berhasil ditambahkan!", "success");
      }

      setForm({ ...emptyForm });
      setEditingId(null);
      setShowModal(false);
      fetchProducts();
    } catch (error: any) {
      showToast("Gagal menyimpan produk: " + error.message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus produk ini secara permanen dari katalog?")) return;
    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      showToast("Produk berhasil dihapus", "info");
      fetchProducts();
    } catch {
      showToast("Gagal menghapus produk.", "error");
    }
  };

  return (
    <div className="p-4 md:p-10 max-w-6xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
      <div className="flex items-center justify-between border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-2xl font-extrabold font-poppins text-gray-800 tracking-tight">Katalog Produk</h2>
          <p className="text-xs md:text-sm text-gray-400 font-semibold mt-1">Kelola daftar komoditas segar di koperasi {storeName}.</p>
        </div>
        <button 
          onClick={openAddModal} 
          className="bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white px-5 py-3 rounded-2xl text-xs font-bold hover:shadow-lg hover:shadow-emerald-500/20 active:scale-95 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Tambah Produk
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-taniga-emerald mb-2" />
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Memuat katalog...</p>
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {products.map((p) => (
            <div 
              key={p.id} 
              className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden group relative flex flex-col justify-between hover:shadow-xl hover:shadow-emerald-950/[0.02] hover:-translate-y-1.5 transition-all duration-300"
            >
              <div>
                <div className="w-full aspect-[4/3] bg-gray-50 relative overflow-hidden">
                  {p.image_url ? (
                    <Image src={p.image_url} alt={p.name} fill className="object-cover group-hover:scale-102 transition-transform duration-500" sizes="300px" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-300"><Package className="w-10 h-10" /></div>
                  )}
                  {p.category && (
                    <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-[8px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                      {p.category}
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <h4 className="font-extrabold text-gray-800 text-sm leading-snug line-clamp-2">{p.name}</h4>
                  <p className="text-taniga-pine font-black font-poppins text-sm md:text-base leading-none">
                    Rp {Number(p.price).toLocaleString("id-ID")}{" "}
                    <span className="text-gray-400 font-bold text-[10px] uppercase tracking-wider">/ {p.weight || "Kg"}</span>
                  </p>
                  <div className="flex items-center gap-3 text-[10px] text-gray-400 font-bold uppercase tracking-wider pt-1">
                    <span>Terjual {p.sold || "0"}</span>
                    <span>•</span>
                    <span>Stok {p.stock ?? "0"}</span>
                  </div>
                </div>
              </div>
              <div className="px-4 pb-4 pt-3 border-t border-gray-50 flex items-center justify-between gap-3">
                <button 
                  onClick={() => openEditModal(p)} 
                  className="text-xs text-taniga-emerald font-black hover:text-taniga-pine transition-all active:scale-95 flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button 
                  onClick={() => handleDelete(p.id)} 
                  className="text-xs text-gray-400 hover:text-red-500 transition-all active:scale-95 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-[32px] border border-gray-100 flex flex-col items-center justify-center shadow-sm">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100 shadow-inner mb-4">
            <Package className="w-8 h-8 text-gray-300" />
          </div>
          <p className="font-extrabold text-gray-800 text-base mb-1">Belum Ada Produk</p>
          <p className="text-xs text-gray-400 max-w-xs leading-relaxed">Katalog Anda masih kosong. Tekan tombol di kanan atas untuk mulai memasukkan komoditas baru.</p>
        </div>
      )}

      {/* Modern Pop-up Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-[32px] shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-gray-100 animate-in zoom-in-95 duration-300" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-[32px] z-10">
              <h3 className="font-extrabold text-gray-800 text-base font-poppins flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-taniga-emerald animate-pulse" />
                {editingId ? "Edit Detail Produk" : "Tambah Komoditas Baru"}
              </h3>
              <button onClick={() => setShowModal(false)} className="w-9 h-9 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full flex items-center justify-center active:scale-95 transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Product Name */}
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Nama Komoditas</label>
                <input 
                  type="text" 
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Misal: Kentang Granola Super Malang"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all"
                />
              </div>

              {/* Price & Unit */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Harga Grosir (Rp)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 font-bold text-sm">Rp</span>
                    <input 
                      type="number" 
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="15000"
                      className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Satuan Ukuran</label>
                  <select 
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:1.2em_1.2em] bg-[right_1rem_center] bg-no-repeat font-bold text-gray-700"
                  >
                    <option value="Kg">Kiloan (Kg)</option>
                    <option value="Karung">Karung</option>
                    <option value="Ton">Ton</option>
                    <option value="Ikat">Ikat</option>
                  </select>
                </div>
              </div>

              {/* Category & Stock */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Stok Tersedia</label>
                  <input 
                    type="number" 
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    placeholder="100"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Kategori Komoditas</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:1.2em_1.2em] bg-[right_1rem_center] bg-no-repeat font-bold text-gray-700"
                  >
                    <option value="Sayuran">🥬 Sayuran</option>
                    <option value="Buah">🍎 Buah</option>
                    <option value="Beras">🍚 Beras</option>
                    <option value="Bumbu">🧄 Bumbu</option>
                    <option value="Daging">🥩 Daging</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Deskripsi Produk & Kualitas</label>
                <textarea 
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Informasikan kualitas panen, masa simpan, dan opsi kargo logistik."
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all resize-none h-24 text-gray-600 font-medium leading-relaxed"
                ></textarea>
              </div>

              {/* Photos Upload */}
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-2">Foto Produk (Maksimal 4)</label>
                <div className="flex flex-wrap gap-3">
                  {form.images.map((img, idx) => (
                    <div key={idx} className="w-20 h-20 relative rounded-2xl border border-gray-100 overflow-hidden shadow-inner group">
                      <Image src={img} alt="Preview" fill className="object-cover" />
                      <button 
                        type="button" 
                        onClick={() => removeImage(idx)}
                        className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {form.images.length < 4 && (
                    <button 
                      type="button" 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImages}
                      className="w-20 h-20 rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-taniga-emerald hover:text-taniga-emerald transition-colors active:scale-95"
                    >
                      {uploadingImages ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <ImagePlus className="w-5 h-5 mb-1" />
                          <span className="text-[8px] font-black uppercase tracking-wider">Unggah</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  multiple
                  className="hidden" 
                />
              </div>

              {/* Action */}
              <div className="pt-4 border-t border-gray-50 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3.5 bg-gray-50 hover:bg-gray-100 text-gray-600 font-bold rounded-2xl text-xs transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="button" 
                  onClick={handleSubmit}
                  disabled={isSubmitting || uploadingImages}
                  className="flex-1 py-3.5 bg-gradient-to-r from-taniga-emerald to-emerald-600 hover:brightness-105 text-white font-bold rounded-2xl text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                >
                  {isSubmitting ? "Menyimpan..." : editingId ? "Perbarui Detail" : "Daftarkan Produk"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
