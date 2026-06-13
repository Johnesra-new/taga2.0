"use client";

import { Check, X, FileText, Search, Eye, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Image from "next/image";

type KycStatus = "PENDING" | "APPROVED" | "REJECTED";
type FilterMode = "PENDING" | "ALL";

interface KycRow {
  id: string;         // Document ID (sama dengan uid)
  uid: string;        // User UID
  status: KycStatus;
  businessName: string;
  address: string;
  npwpNumber: string;
  lat: number;
  lng: number;
  ktpUrl: string;     // Base64 data URL
  npwpUrl: string;    // Base64 data URL
  storeUrl: string;   // Base64 data URL
  userName: string;
  userEmail: string;
  submittedAt: string;
}

export default function KYCVerification() {
  const [kycData, setKycData] = useState<KycRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterMode>("PENDING");
  const [searchQuery, setSearchQuery] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; label: string } | null>(null);

  // Fetch semua data KYC dari Firestore
  useEffect(() => {
    const fetchKyc = async () => {
      try {
        const snap = await getDocs(collection(db, "kyc_submissions"));
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as KycRow));
        // Urutkan terbaru dulu
        data.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
        setKycData(data);
      } catch (error) {
        console.error("Gagal fetch KYC:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchKyc();
  }, []);

  // Handler Setuju / Tolak
  const handleVerify = async (row: KycRow, approve: boolean) => {
    const actionLabel = approve ? "MENYETUJUI" : "MENOLAK";
    if (!confirm(`Apakah Anda yakin ingin ${actionLabel} pengajuan dari "${row.businessName}" (${row.userName})?`)) return;

    setProcessingId(row.id);
    try {
      const newStatus: KycStatus = approve ? "APPROVED" : "REJECTED";

      // 1. Update status di kyc_submissions
      await updateDoc(doc(db, "kyc_submissions", row.id), {
        status: newStatus,
        verifiedAt: new Date().toISOString(),
      });

      // 2. Jika disetujui, update role user menjadi supplier
      if (approve) {
        await updateDoc(doc(db, "users", row.id), {
          role: "supplier",
          storeName: row.businessName,
        });
      }

      // 3. Jika ditolak, kembalikan role user menjadi buyer (jaga-jaga jika sebelumnya pernah approved)
      if (!approve) {
        await updateDoc(doc(db, "users", row.id), {
          role: "buyer",
        });
      }

      // 4. Update local state
      setKycData(prev =>
        prev.map(item =>
          item.id === row.id ? { ...item, status: newStatus } : item
        )
      );

      alert(approve
        ? `✅ Pengajuan "${row.businessName}" telah DISETUJUI. Akun ${row.userName} sekarang menjadi Supplier.`
        : `❌ Pengajuan "${row.businessName}" telah DITOLAK.`
      );
    } catch (error: any) {
      console.error("Gagal memverifikasi:", error);
      alert(`Gagal memverifikasi data. Error: ${error?.message || "Unknown error"}\n\nPastikan Firestore Rules mengizinkan akses write ke koleksi "kyc_submissions" dan "users".`);
    } finally {
      setProcessingId(null);
    }
  };

  // Filter dan pencarian
  const filteredData = kycData
    .filter(row => filter === "ALL" || row.status === "PENDING")
    .filter(row => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        row.userName?.toLowerCase().includes(q) ||
        row.userEmail?.toLowerCase().includes(q) ||
        row.businessName?.toLowerCase().includes(q) ||
        row.npwpNumber?.toLowerCase().includes(q) ||
        row.uid?.toLowerCase().includes(q)
      );
    });

  const pendingCount = kycData.filter(r => r.status === "PENDING").length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold font-poppins text-taniga-pine">Verifikasi KYC Suplier</h2>
        <p className="text-sm text-gray-500">Tinjau dan setujui pengajuan pembuatan Toko Koperasi oleh Buyer.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Toolbar: Search + Filter */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gray-50">
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Cari nama, email, atau NPWP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-sm pl-9 pr-4 py-2 border border-gray-200 rounded-lg outline-none focus:border-taniga-emerald focus:ring-2 focus:ring-taniga-mint"
            />
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter("PENDING")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${filter === "PENDING"
                ? "bg-taniga-mint text-taniga-emerald border-taniga-emerald/20"
                : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50"
                }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              onClick={() => setFilter("ALL")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${filter === "ALL"
                ? "bg-taniga-mint text-taniga-emerald border-taniga-emerald/20"
                : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50"
                }`}
            >
              Semua ({kycData.length})
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-xs uppercase font-medium text-gray-500 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">ID / Tanggal</th>
                <th className="px-6 py-4">Pemohon</th>
                <th className="px-6 py-4">Usaha / Koperasi</th>
                <th className="px-6 py-4">Dokumen</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="text-center py-10">
                    <div className="flex items-center justify-center gap-2 text-gray-400">
                      <Loader2 className="w-5 h-5 animate-spin" /> Memuat data...
                    </div>
                  </td>
                </tr>
              )}
              {!loading && filteredData.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-gray-400">
                    {searchQuery ? "Tidak ada data yang cocok dengan pencarian." : "Belum ada pengajuan."}
                  </td>
                </tr>
              )}
              {filteredData.map((row) => (
                <tr key={row.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  {/* ID / Tanggal */}
                  <td className="px-6 py-4">
                    <span className="font-mono font-bold text-gray-800 block text-xs truncate max-w-[120px]" title={row.id}>
                      {row.id.slice(0, 12)}...
                    </span>
                    <span className="text-xs text-gray-400">
                      {row.submittedAt ? new Date(row.submittedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-"}
                    </span>
                  </td>

                  {/* Pemohon */}
                  <td className="px-6 py-4">
                    <span className="font-bold text-gray-700 block">{row.userName || "-"}</span>
                    <span className="text-xs text-gray-500">{row.userEmail || "-"}</span>
                  </td>

                  {/* Usaha / Koperasi */}
                  <td className="px-6 py-4">
                    <span className="font-bold text-gray-800 block">{row.businessName || "-"}</span>
                    <span className="text-xs text-gray-500">NPWP: {row.npwpNumber || "-"}</span>
                  </td>

                  {/* Dokumen (Buka di Modal preview, bukan tab baru) */}
                  <td className="px-6 py-4">
                    <div className="flex gap-2 flex-wrap">
                      {row.ktpUrl && (
                        <button
                          onClick={() => setPreviewImage({ url: row.ktpUrl, label: `KTP - ${row.userName}` })}
                          className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded hover:bg-gray-200 flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3 h-3" />KTP
                        </button>
                      )}
                      {row.npwpUrl && (
                        <button
                          onClick={() => setPreviewImage({ url: row.npwpUrl, label: `NPWP - ${row.businessName}` })}
                          className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded hover:bg-gray-200 flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3 h-3" />NPWP
                        </button>
                      )}
                      {row.storeUrl && (
                        <button
                          onClick={() => setPreviewImage({ url: row.storeUrl, label: `Foto Toko - ${row.businessName}` })}
                          className="text-xs text-taniga-emerald bg-taniga-mint px-2 py-1 rounded hover:bg-taniga-mint/80 flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3 h-3" />Toko
                        </button>
                      )}
                      {!row.ktpUrl && !row.npwpUrl && !row.storeUrl && (
                        <span className="text-xs text-gray-400 italic">Tidak ada</span>
                      )}
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="px-6 py-4">
                    {row.status === "PENDING" ? (
                      <span className="px-2.5 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-md uppercase inline-block">Menunggu Review</span>
                    ) : row.status === "REJECTED" ? (
                      <span className="px-2.5 py-1 bg-gray-100 text-gray-400 text-[10px] font-bold rounded-md uppercase inline-block">Ditolak</span>
                    ) : (
                      <span className="px-2.5 py-1 bg-taniga-mint text-taniga-pine text-[10px] font-bold rounded-md uppercase inline-block">Disetujui</span>
                    )}
                  </td>

                  {/* Aksi */}
                  <td className="px-6 py-4 text-right">
                    {row.status === "PENDING" ? (
                      <div className="flex items-center justify-end gap-2">
                        {processingId === row.id ? (
                          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                        ) : (
                          <>
                            <button
                              onClick={() => handleVerify(row, true)}
                              disabled={!!processingId}
                              className="w-9 h-9 rounded-full bg-taniga-mint text-taniga-emerald border border-taniga-emerald/20 flex items-center justify-center hover:bg-taniga-emerald hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Setujui"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleVerify(row, false)}
                              disabled={!!processingId}
                              className="w-9 h-9 rounded-full bg-gray-50 text-gray-400 border border-gray-200 flex items-center justify-center hover:bg-gray-200 hover:text-gray-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Tolak"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-gray-400">Selesai</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Preview Dokumen (untuk gambar Base64) */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h3 className="font-bold text-gray-800 text-sm">{previewImage.label}</h3>
              <button
                onClick={() => setPreviewImage(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage.url}
                alt={previewImage.label}
                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-md"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
