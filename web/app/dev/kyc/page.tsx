"use client";

import { Check, X, Search, Eye, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ToastProvider";

type KycStatus = "PENDING" | "APPROVED" | "REJECTED";
type FilterMode = "PENDING" | "ALL";

interface KycRow {
  id: string;
  uid: string;
  status: KycStatus;
  businessName: string;
  ktpUrl: string;
  npwpUrl: string;
  userName: string;
  userEmail: string;
  submittedAt: string;
}

export default function KYCVerification() {
  const { showToast } = useToast();
  const [kycData, setKycData] = useState<KycRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterMode>("PENDING");
  const [searchQuery, setSearchQuery] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; label: string } | null>(null);

  const fetchKyc = async () => {
    try {
      const { data, error } = await supabase
        .from("kyc_documents")
        .select(`
          id,
          business_name,
          id_card_url,
          npwp_url,
          status,
          submitted_at,
          users:id (
            name,
            email
          )
        `);
      
      if (error) throw error;
      
      if (data) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          uid: d.id,
          status: d.status as KycStatus,
          businessName: d.business_name,
          ktpUrl: d.id_card_url,
          npwpUrl: d.npwp_url || "",
          userName: d.users?.name || "Pengguna",
          userEmail: d.users?.email || "",
          submittedAt: d.submitted_at
        }));
        
        // Sort descending by date
        mapped.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
        setKycData(mapped);
      }
    } catch (error) {
      console.error("Gagal memuat KYC:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKyc();
  }, []);

  const handleVerify = async (row: KycRow, approve: boolean) => {
    const actionLabel = approve ? "MENYETUJUI" : "MENOLAK";
    if (!confirm(`Apakah Anda yakin ingin ${actionLabel} pengajuan toko Koperasi dari "${row.businessName}"?`)) return;

    setProcessingId(row.id);
    try {
      const newStatus: KycStatus = approve ? "APPROVED" : "REJECTED";

      // 1. Update status in kyc_documents
      const { error: kycErr } = await supabase
        .from("kyc_documents")
        .update({ status: newStatus })
        .eq("id", row.id);
      
      if (kycErr) throw kycErr;

      // 2. Update role in users profile
      const { error: userErr } = await supabase
        .from("users")
        .update({
          role: approve ? "supplier" : "buyer",
          store_name: approve ? row.businessName : null
        })
        .eq("id", row.id);
      
      if (userErr) throw userErr;

      // Update local state
      setKycData(prev =>
        prev.map(item =>
          item.id === row.id ? { ...item, status: newStatus } : item
        )
      );

      showToast(approve ? "Pengajuan KYC berhasil disetujui!" : "Pengajuan KYC ditolak.", "success");
      fetchKyc();
    } catch (error: any) {
      console.error("Gagal verifikasi KYC:", error);
      showToast("Gagal memverifikasi dokumen.", "error");
    } finally {
      setProcessingId(null);
    }
  };

  const filteredData = kycData
    .filter(row => filter === "ALL" || row.status === "PENDING")
    .filter(row => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        row.userName?.toLowerCase().includes(q) ||
        row.userEmail?.toLowerCase().includes(q) ||
        row.businessName?.toLowerCase().includes(q)
      );
    });

  const pendingCount = kycData.filter(r => r.status === "PENDING").length;

  return (
    <div className="space-y-8 max-w-6xl mx-auto w-full p-4 md:p-10 animate-in fade-in duration-300">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-2xl md:text-3xl font-extrabold font-poppins text-gray-800 tracking-tight">Verifikasi KYC Koperasi</h2>
        <p className="text-xs md:text-sm text-gray-400 font-semibold mt-1">Tinjau berkas pendaftaran Toko Koperasi dari pengguna.</p>
      </div>

      <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
        {/* Toolbar */}
        <div className="p-5 border-b border-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gray-50/50">
          <div className="relative w-full sm:w-72 group">
            <input
              type="text"
              placeholder="Cari nama, koperasi, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-10 pr-4 py-3 bg-white border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald transition-all"
            />
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400 group-focus-within:text-taniga-emerald" />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={() => setFilter("PENDING")}
              className={`flex-1 sm:flex-none px-4 py-2.5 text-xs font-black rounded-xl border transition-all uppercase tracking-wider ${
                filter === "PENDING"
                  ? "bg-taniga-mint text-emerald-800 border-emerald-500/10 shadow-sm"
                  : "bg-white text-gray-400 border-gray-100 hover:bg-gray-50"
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              onClick={() => setFilter("ALL")}
              className={`flex-1 sm:flex-none px-4 py-2.5 text-xs font-black rounded-xl border transition-all uppercase tracking-wider ${
                filter === "ALL"
                  ? "bg-taniga-mint text-emerald-800 border-emerald-500/10 shadow-sm"
                  : "bg-white text-gray-400 border-gray-100 hover:bg-gray-50"
              }`}
            >
              Semua ({kycData.length})
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-700">
            <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-400 tracking-wider border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">ID & Tanggal</th>
                <th className="px-6 py-4">Pemohon</th>
                <th className="px-6 py-4">Nama Koperasi / Usaha</th>
                <th className="px-6 py-4">Dokumen Berkas</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 font-semibold text-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10">
                    <Loader2 className="w-6 h-6 animate-spin text-taniga-emerald mx-auto" />
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {searchQuery ? "Hasil pencarian kosong." : "Tidak ada berkas masuk."}
                  </td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50/20 transition-colors">
                    {/* ID / Tanggal */}
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-gray-800 block text-xs">
                        {row.id.slice(0, 8)}...
                      </span>
                      <span className="text-[10px] text-gray-400 block mt-0.5">
                        {row.submittedAt ? new Date(row.submittedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-"}
                      </span>
                    </td>

                    {/* Pemohon */}
                    <td className="px-6 py-4">
                      <span className="block text-gray-800">{row.userName}</span>
                      <span className="text-[10px] text-gray-400 block mt-0.5">{row.userEmail}</span>
                    </td>

                    {/* Usaha */}
                    <td className="px-6 py-4">
                      <span className="block text-gray-800">{row.businessName}</span>
                    </td>

                    {/* Dokumen */}
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        {row.ktpUrl && (
                          <button
                            onClick={() => setPreviewImage({ url: row.ktpUrl, label: `KTP - ${row.userName}` })}
                            className="text-[10px] text-gray-500 bg-gray-50 border border-gray-100 hover:bg-gray-100 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
                          >
                            <Eye className="w-3.5 h-3.5 text-gray-400" />KTP
                          </button>
                        )}
                        {row.npwpUrl && (
                          <button
                            onClick={() => setPreviewImage({ url: row.npwpUrl, label: `NPWP - ${row.businessName}` })}
                            className="text-[10px] text-gray-500 bg-gray-50 border border-gray-100 hover:bg-gray-100 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
                          >
                            <Eye className="w-3.5 h-3.5 text-gray-400" />NPWP
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                        row.status === "PENDING" ? "bg-gray-100 text-gray-500" :
                        row.status === "APPROVED" ? "bg-taniga-mint text-emerald-800" :
                        "bg-red-50 text-red-600 border border-red-50"
                      }`}>
                        {row.status === "PENDING" ? "Review" : row.status}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4 text-right">
                      {row.status === "PENDING" ? (
                        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                          {processingId === row.id ? (
                            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                          ) : (
                            <>
                              <button
                                onClick={() => handleVerify(row, true)}
                                className="w-9 h-9 rounded-xl bg-taniga-mint text-taniga-emerald border border-taniga-emerald/10 flex items-center justify-center hover:bg-taniga-emerald hover:text-white transition-all active:scale-95"
                                title="Setujui"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleVerify(row, false)}
                                className="w-9 h-9 rounded-xl bg-red-50 text-red-500 border border-red-100/40 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all active:scale-95"
                                title="Tolak"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Arsip</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[200] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-white rounded-[32px] overflow-hidden shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col border border-gray-100 animate-in zoom-in-95 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
              <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                {previewImage.label}
              </h3>
              <button
                onClick={() => setPreviewImage(null)}
                className="w-9 h-9 rounded-full bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-500 transition-all active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-gray-50/50 min-h-[300px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage.url}
                alt={previewImage.label}
                className="max-w-full max-h-[60vh] object-contain rounded-2xl shadow-lg border border-gray-100 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
