"use client";

import { Package, Plus, Loader2, X, Trash2, Edit3, ImagePlus, Eye, EyeOff } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { collection, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";
import { compressImageToBase64 } from "@/lib/resilience";
import Image from "next/image";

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
  isActive: boolean;
}

const emptyForm: ProductForm = {
  name: "", price: "", unit: "kg", image: "", images: [], rating: 4.8, sold: "0", stock: "", description: "", isActive: true,
};

export default function SupplierProducts() {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [storeName, setStoreName] = useState("Koperasi Anda");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<ProductForm>({ ...emptyForm });
  const [uploadingImages, setUploadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      const fetchStoreName = async () => {
        const docSnap = await getDoc(doc(db, "users", user.uid));
        if (docSnap.exists()) {
          setStoreName(docSnap.data().storeName || "Koperasi Anda");
        }
      };
      fetchStoreName();
    }

    const unsub = onSnapshot(collection(db, "products"), (snap) => {
      const items: any[] = [];
      snap.forEach((d) => {
        const data = d.data();
        if (data.supplierId === user?.uid) items.push({ id: d.id, ...data });
      });
      setProducts(items);
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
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
      price: product.price || "",
      unit: product.unit || "kg",
      image: product.image || "",
      images: product.images || [],
      rating: product.rating || 4.8,
      sold: product.sold || "0",
      stock: product.stock?.toString() || "",
      description: product.description || "",
      isActive: product.isActive !== false,
    });
    setShowModal(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const currentCount = form.images.length + (form.image ? 1 : 0);
    const maxNew = 4 - currentCount;
    if (maxNew <= 0) {
      alert("Maksimal 4 foto per produk.");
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
        // Set first image as main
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
    } catch (error) {
      alert("Gagal memproses gambar.");
      console.error(error);
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleUrlAdd = () => {
    const url = form.image.trim();
    if (!url) return;
    
    const currentCount = form.images.length;
    if (currentCount >= 4) {
      alert("Maksimal 4 foto per produk.");
      return;
    }

    if (!form.images.includes(url)) {
      setForm(prev => ({
        ...prev,
        images: [...prev.images, url],
        image: prev.images.length === 0 ? url : prev.image,
      }));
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
      alert("Nama dan harga produk wajib diisi.");
      return;
    }
    setIsSubmitting(true);
    try {
      const productData = {
        name: form.name.trim(),
        price: form.price.trim(),
        unit: form.unit,
        image: form.images[0] || form.image || "",
        images: form.images,
        rating: form.rating,
        sold: form.sold,
        stock: form.stock ? parseInt(form.stock) : 0,
        description: form.description.trim(),
        isActive: form.isActive,
        supplierId: user?.uid,
        supplierName: storeName,
      };

      if (editingId) {
        // Update existing product
        await updateDoc(doc(db, "products", editingId), {
          ...productData,
          updatedAt: serverTimestamp(),
        });
      } else {
        // Add new product
        await addDoc(collection(db, "products"), {
          ...productData,
          createdAt: serverTimestamp(),
        });
      }

      setForm({ ...emptyForm });
      setEditingId(null);
      setShowModal(false);
    } catch (error: any) {
      alert("Gagal menyimpan produk: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus produk ini?")) return;
    try { await deleteDoc(doc(db, "products", id)); } catch { alert("Gagal menghapus."); }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, "products", id), { isActive: !currentStatus });
    } catch { alert("Gagal mengubah status."); }
  };

  return (
    <div className="p-4 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold font-poppins text-gray-800">Katalog Produk</h2>
          <p className="text-sm text-gray-500 mt-1">Kelola komoditas yang dijual di toko Anda.</p>
        </div>
        <button onClick={openAddModal} className="bg-taniga-emerald text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-taniga-pine transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" /> Tambah Produk
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-300" /></div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <div key={p.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden group relative ${!p.isActive ? 'opacity-60 border-gray-200' : 'border-gray-100'}`}>
              {!p.isActive && (
                <div className="absolute top-3 right-3 z-10 bg-gray-800 text-white text-[10px] font-bold px-2 py-1 rounded-full">
                  Non-aktif
                </div>
              )}
              <div className="h-40 bg-gray-100 relative">
                {p.image ? (
                  p.image.startsWith("data:") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <Image src={p.image} alt={p.name} fill className="object-cover" sizes="400px" />
                  )
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-300"><Package className="w-12 h-12" /></div>
                )}
                {(p.images?.length || 0) > 1 && (
                  <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded-lg backdrop-blur-sm">
                    {p.images.length} foto
                  </div>
                )}
              </div>
              <div className="p-4">
                <h4 className="font-bold text-gray-800 text-sm mb-1">{p.name}</h4>
                <p className="text-taniga-emerald font-bold font-poppins text-sm">{p.price} <span className="text-gray-400 font-normal text-xs">/ {p.unit}</span></p>
                <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                  <span>Terjual {p.sold}</span>
                  <span>•</span>
                  <span>Stok {p.stock ?? "-"}</span>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 gap-2">
                  <button 
                    onClick={() => toggleActive(p.id, p.isActive !== false)} 
                    className="text-xs text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1"
                  >
                    {p.isActive !== false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {p.isActive !== false ? "Non-aktifkan" : "Aktifkan"}
                  </button>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEditModal(p)} className="text-xs text-taniga-emerald hover:text-taniga-pine transition-colors flex items-center gap-1 font-semibold">
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1">
                      <Trash2 className="w-3 h-3" /> Hapus
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <Package className="w-16 h-16 mx-auto mb-3 text-gray-200" />
          <p className="font-semibold text-gray-700 mb-1">Belum ada produk</p>
          <p className="text-xs text-gray-500">Mulai tambahkan komoditas untuk dijual.</p>
        </div>
      )}

      {/* Modal Tambah / Edit Produk */}
      {showModal && (
        <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <h3 className="font-bold text-gray-800 text-lg font-poppins">
                {editingId ? "Edit Produk" : "Tambah Produk Baru"}
              </h3>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* Nama Produk */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Nama Produk</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint focus:border-taniga-emerald" placeholder="Misal: Bawang Merah Super" />
              </div>

              {/* Harga & Satuan */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Harga</label>
                  <input type="text" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint" placeholder="Rp 25.000" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Satuan</label>
                  <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint">
                    <option value="kg">kg</option><option value="ikat">ikat</option><option value="buah">buah</option><option value="ton">ton</option><option value="liter">liter</option>
                  </select>
                </div>
              </div>

              {/* Stok */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Stok (opsional)</label>
                <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint" placeholder="Kosongkan jika tidak ingin tampilkan stok" />
              </div>

              {/* Foto Produk — Multi Image Upload */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">
                  Foto Produk <span className="text-gray-400 font-normal normal-case">(opsional, maks. 4 foto)</span>
                </label>

                {/* Preview Grid */}
                {form.images.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    {form.images.map((img, i) => (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200 group/img">
                        {img.startsWith("data:") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={img} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={img} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                        )}
                        <button 
                          onClick={() => removeImage(i)}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        {i === 0 && (
                          <div className="absolute bottom-1 left-1 bg-taniga-emerald text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
                            UTAMA
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Buttons */}
                {form.images.length < 4 && (
                  <div className="flex gap-2">
                    <label className="flex-1 h-24 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center text-gray-500 hover:bg-taniga-mint/30 hover:border-taniga-emerald hover:text-taniga-emerald transition-colors cursor-pointer group">
                      <input 
                        ref={fileInputRef}
                        type="file" 
                        accept="image/jpeg,image/png,image/webp" 
                        multiple 
                        onChange={handleFileUpload} 
                        className="hidden" 
                      />
                      {uploadingImages ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <>
                          <ImagePlus className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                          <span className="text-[10px] font-medium">Upload JPG/PNG</span>
                        </>
                      )}
                    </label>
                  </div>
                )}

                {/* URL Input (alternative) */}
                <div className="mt-3">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={form.image === form.images[0] ? "" : form.image}
                      onChange={(e) => setForm({ ...form, image: e.target.value })} 
                      className="flex-1 text-sm px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint" 
                      placeholder="Atau paste URL gambar dari mana saja..." 
                    />
                    <button 
                      type="button"
                      onClick={handleUrlAdd}
                      disabled={!form.image || form.images.includes(form.image)}
                      className="px-3 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors disabled:opacity-30"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">Bisa dari Unsplash, Google, atau link gambar lainnya</p>
                </div>
              </div>

              {/* Deskripsi */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Deskripsi</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint resize-none h-24" placeholder="Deskripsi singkat komoditas..." />
              </div>

              {/* Status Aktif (only visible on edit) */}
              {editingId && (
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <div>
                    <p className="text-sm font-bold text-gray-700">Status Produk</p>
                    <p className="text-[10px] text-gray-500">Non-aktifkan jika stok habis tanpa hapus produk</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, isActive: !form.isActive })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isActive ? 'bg-taniga-emerald' : 'bg-gray-300'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${form.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <button onClick={handleSubmit} disabled={isSubmitting} className="w-full py-3.5 bg-taniga-emerald text-white rounded-xl font-bold text-sm hover:bg-taniga-pine transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                {isSubmitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Menyimpan...</> : editingId ? <><Edit3 className="w-5 h-5" /> Simpan Perubahan</> : <><Plus className="w-5 h-5" /> Tambahkan Produk</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
