"use client";

import { Package, Plus, Loader2, X, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { collection, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";
import Image from "next/image";

export default function SupplierProducts() {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [storeName, setStoreName] = useState("Koperasi Anda");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({
    name: "", price: "", unit: "kg", image: "", rating: 4.8, sold: "0", description: "",
  });

  useEffect(() => {
    // Fetch storeName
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

  const handleAdd = async () => {
    if (!form.name.trim() || !form.price.trim()) {
      alert("Nama dan harga produk wajib diisi.");
      return;
    }
    setIsAdding(true);
    try {
      await addDoc(collection(db, "products"), {
        ...form,
        supplierId: user?.uid,
        supplierName: storeName,
        createdAt: serverTimestamp(),
      });
      setForm({ name: "", price: "", unit: "kg", image: "", rating: 4.8, sold: "0", description: "" });
      setShowAdd(false);
    } catch (error: any) {
      alert("Gagal menambahkan produk: " + error.message);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus produk ini?")) return;
    try { await deleteDoc(doc(db, "products", id)); } catch (e) { alert("Gagal menghapus."); }
  };

  return (
    <div className="p-4 md:p-10 max-w-6xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold font-poppins text-gray-800">Katalog Produk</h2>
          <p className="text-sm text-gray-500 mt-1">Kelola komoditas yang dijual di toko Anda.</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="bg-taniga-emerald text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-taniga-pine transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" /> Tambah Produk
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-300" /></div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group">
              <div className="h-40 bg-gray-100 relative">
                {p.image ? <Image src={p.image} alt={p.name} fill className="object-cover" sizes="400px" /> : <div className="flex items-center justify-center h-full text-gray-300"><Package className="w-12 h-12" /></div>}
              </div>
              <div className="p-4">
                <h4 className="font-bold text-gray-800 text-sm mb-1">{p.name}</h4>
                <p className="text-taniga-emerald font-bold font-poppins text-sm">{p.price} <span className="text-gray-400 font-normal text-xs">/ {p.unit}</span></p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <span className="text-xs text-gray-400">Terjual {p.sold}</span>
                  <button onClick={() => handleDelete(p.id)} className="text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1"><Trash2 className="w-3 h-3" /> Hapus</button>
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

      {/* Modal Tambah Produk */}
      {showAdd && (
        <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-lg font-poppins">Tambah Produk Baru</h3>
              <button onClick={() => setShowAdd(false)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Nama Produk</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint focus:border-taniga-emerald" placeholder="Misal: Bawang Merah Super" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Harga</label>
                  <input type="text" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint" placeholder="Rp 25.000" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Satuan</label>
                  <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint">
                    <option value="kg">kg</option><option value="ikat">ikat</option><option value="buah">buah</option><option value="ton">ton</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">URL Gambar</label>
                <input type="text" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint" placeholder="https://images.unsplash.com/..." />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1 uppercase tracking-wider">Deskripsi</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full text-sm px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-taniga-mint resize-none h-20" placeholder="Deskripsi singkat komoditas..." />
              </div>
              <button onClick={handleAdd} disabled={isAdding} className="w-full py-3.5 bg-taniga-emerald text-white rounded-xl font-bold text-sm hover:bg-taniga-pine transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                {isAdding ? <><Loader2 className="w-5 h-5 animate-spin" /> Menyimpan...</> : <><Plus className="w-5 h-5" /> Tambahkan Produk</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
