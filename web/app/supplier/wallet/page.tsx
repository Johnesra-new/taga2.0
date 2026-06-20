"use client";

import { Wallet, History, CreditCard, CheckCircle2, Info, Building2, TrendingUp, Download, ArrowUpRight, ShieldCheck, HelpCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/components/ToastProvider";

export default function SupplierWallet() {
  const { user } = useAuthStore();
  const { showToast } = useToast();
  
  const [balance, setBalance] = useState(0);
  const [escrowBalance, setEscrowBalance] = useState(0);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  
  // Bank Account Form
  const [bankName, setBankName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [accountName, setAccountName] = useState("");
  const [isSavingBank, setIsSavingBank] = useState(false);
  
  // Withdrawal Form
  const [withdrawAmount, setWithdrawAmount] = useState<number | "">("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const fetchWalletData = async () => {
    if (!user) return;
    try {
      // 1. Fetch User Wallet & Bank Details
      const { data: userData } = await supabase
        .from("users")
        .select("wallet_balance, bank_details")
        .eq("id", user.id)
        .single();
      
      if (userData) {
        setBalance(Number(userData.wallet_balance) || 0);
        if (userData.bank_details) {
          const bd = userData.bank_details as any;
          setBankName(bd.bankName || "");
          setBankAccount(bd.accountNumber || "");
          setAccountName(bd.accountName || "");
        }
      }

      // 2. Fetch Orders for Escrow Balance calculation
      const { data: ordersData } = await supabase
        .from("orders")
        .select("total_price, status")
        .eq("supplier_id", user.id);
      
      if (ordersData) {
        let escrow = 0;
        ordersData.forEach((o) => {
          if (["TO_SHIP", "SHIPPED"].includes(o.status)) {
            escrow += Number(o.total_price) || 0;
          }
        });
        setEscrowBalance(escrow);
      }

      // 3. Fetch Withdrawal History
      const { data: withdrawalsData } = await supabase
        .from("withdrawals")
        .select("*")
        .eq("supplier_id", user.id)
        .order("created_at", { ascending: false });
      
      if (withdrawalsData) {
        setWithdrawals(withdrawalsData);
      }

    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchWalletData();

      // Realtime listener for wallet balance changes
      const channel = supabase
        .channel(`public:wallet_users:${user.id}`)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "users", filter: `id=eq.${user.id}` }, () => {
          fetchWalletData();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSavingBank(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          bank_details: {
            bankName,
            accountNumber: bankAccount,
            accountName
          }
        })
        .eq("id", user.id);
      
      if (error) throw error;
      showToast("Rekening bank berhasil disimpan!", "success");
      fetchWalletData();
    } catch (error) {
      console.error("Save bank error:", error);
      showToast("Gagal menyimpan rekening bank.", "error");
    } finally {
      setIsSavingBank(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    const amount = Number(withdrawAmount);
    if (amount < 10000) {
      showToast("Minimal penarikan adalah Rp 10.000", "error");
      return;
    }
    if (amount > balance) {
      showToast("Saldo tidak mencukupi untuk penarikan ini.", "error");
      return;
    }
    if (!bankName || !bankAccount || !accountName) {
      showToast("Silakan atur rekening bank terlebih dahulu.", "error");
      return;
    }

    setIsWithdrawing(true);
    try {
      // 1. Create Withdrawal Record in Supabase
      const { error: withdrawError } = await supabase
        .from("withdrawals")
        .insert({
          supplier_id: user.id,
          amount: amount,
          status: "COMPLETED", // simulated instant transfer
          bank_details: { bankName, accountNumber: bankAccount, accountName }
        });
      
      if (withdrawError) throw withdrawError;

      // 2. Deduct Balance from User table
      const { error: balanceError } = await supabase
        .from("users")
        .update({
          wallet_balance: balance - amount
        })
        .eq("id", user.id);
      
      if (balanceError) throw balanceError;

      setWithdrawAmount("");
      showToast("Penarikan berhasil diproses! Dana segera ditransfer.", "success");
      fetchWalletData();
    } catch (error) {
      console.error("Withdraw error:", error);
      showToast("Gagal memproses penarikan dana.", "error");
    } finally {
      setIsWithdrawing(false);
    }
  };

  return (
    <div className="p-4 md:p-10 max-w-5xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-2xl font-extrabold font-poppins text-gray-800 tracking-tight">Dompet Koperasi</h2>
        <p className="text-xs md:text-sm text-gray-400 font-semibold mt-1">Kelola pencairan dana penjualan B2B dan integrasi rekening bank.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        {/* Balance Display (Glowing Cards) */}
        <div className="lg:col-span-2 flex flex-col sm:flex-row gap-4 md:gap-6">
          {/* Main Balance Card */}
          <div className="flex-1 bg-gradient-to-br from-taniga-pine to-emerald-950 text-white rounded-[32px] p-6 shadow-xl shadow-emerald-950/10 relative overflow-hidden flex flex-col justify-between min-h-[160px]">
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full blur-2xl"></div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Saldo Tersedia</span>
              <Wallet className="w-5 h-5 text-emerald-300 animate-pulse" />
            </div>
            <div className="mt-4">
              <span className="block text-2xl md:text-3xl font-black font-poppins">Rp {balance.toLocaleString("id-ID")}</span>
              <span className="text-[9px] font-bold text-white/60 tracking-wider uppercase mt-1 block">Bisa langsung dicairkan</span>
            </div>
          </div>

          {/* Escrow Balance Card */}
          <div className="flex-1 bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-[32px] p-6 shadow-xl shadow-slate-950/10 relative overflow-hidden flex flex-col justify-between min-h-[160px]">
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/5 rounded-full blur-2xl"></div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Dana Escrow (Pending)</span>
              <ShieldCheck className="w-5 h-5 text-blue-400" />
            </div>
            <div className="mt-4">
              <span className="block text-2xl md:text-3xl font-black font-poppins text-blue-100">Rp {escrowBalance.toLocaleString("id-ID")}</span>
              <span className="text-[9px] font-bold text-white/60 tracking-wider uppercase mt-1 block">Tertahan di truk logistik IoT</span>
            </div>
          </div>
        </div>

        {/* Info Column */}
        <div className="bg-emerald-50/40 border border-emerald-500/10 rounded-[32px] p-5 flex flex-col justify-center gap-3">
          <div className="flex items-center gap-2 text-taniga-pine">
            <Info className="w-5 h-5 text-taniga-emerald" />
            <h4 className="font-extrabold text-xs uppercase tracking-wider">Ketentuan Escrow</h4>
          </div>
          <p className="text-xs text-gray-500 font-semibold leading-relaxed">
            Dana escrow berasal dari pesanan aktif yang saat ini sedang diproses atau dikirim. Dana otomatis berpindah ke **Saldo Tersedia** setelah kargo IoT dideteksi tiba di koordinat GPS Buyer.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        {/* Withdraw Panel */}
        <div className="bg-white rounded-[32px] border border-gray-100 p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-gray-50 pb-3">
            <CreditCard className="w-5 h-5 text-taniga-emerald" />
            <h3 className="font-extrabold text-gray-800 text-sm">Pencairan Dana (Withdraw)</h3>
          </div>
          
          <form onSubmit={handleWithdraw} className="space-y-4">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Nominal Penarikan (Rp)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 font-bold text-sm">Rp</span>
                <input 
                  type="number" 
                  value={withdrawAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="Minimal 10.000"
                  disabled={balance < 10000}
                  className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
                />
              </div>
            </div>
            
            <button 
              type="submit" 
              disabled={isWithdrawing || balance < 10000 || !withdrawAmount || !bankAccount}
              className="w-full py-4 bg-gradient-to-r from-taniga-emerald to-emerald-600 hover:brightness-105 text-white font-bold rounded-2xl text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isWithdrawing ? "Memproses Penarikan..." : balance < 10000 ? "Saldo Tersedia Kurang" : "Cairkan Sekarang ke Rekening"}
            </button>
          </form>
        </div>

        {/* Bank Account Settings */}
        <div className="bg-white rounded-[32px] border border-gray-100 p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-gray-50 pb-3">
            <Building2 className="w-5 h-5 text-taniga-emerald" />
            <h3 className="font-extrabold text-gray-800 text-sm">Rekening Bank Koperasi</h3>
          </div>
          
          <form onSubmit={handleSaveBank} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Bank Penerima</label>
                <select 
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:1.2em_1.2em] bg-[right_1rem_center] bg-no-repeat font-bold text-gray-700"
                >
                  <option value="" disabled>Pilih Bank</option>
                  <option value="BRI">Bank Rakyat Indonesia (BRI)</option>
                  <option value="Mandiri">Bank Mandiri</option>
                  <option value="BCA">Bank Central Asia (BCA)</option>
                  <option value="BNI">Bank Negara Indonesia (BNI)</option>
                  <option value="Jatim">Bank Jatim</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">No. Rekening</label>
                <input 
                  type="text" 
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  placeholder="1234567890"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
                />
              </div>
            </div>
            
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">Nama Pemilik Rekening</label>
              <input 
                type="text" 
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="KUD TANI MAKMUR"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-taniga-emerald/20 focus:border-taniga-emerald focus:bg-white transition-all font-bold text-gray-700"
              />
            </div>
            
            <button 
              type="submit" 
              disabled={isSavingBank || !bankName || !bankAccount || !accountName}
              className="w-full py-4 bg-slate-900 hover:bg-black text-white font-bold rounded-2xl text-xs active:scale-95 transition-all disabled:opacity-50"
            >
              {isSavingBank ? "Menyimpan Rekening..." : "Simpan Rekening Bank"}
            </button>
          </form>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-[32px] border border-gray-100 p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-3 border-b border-gray-50 pb-3">
          <History className="w-5 h-5 text-taniga-emerald" />
          <h3 className="font-extrabold text-gray-800 text-sm">Riwayat Pencairan Dana</h3>
        </div>

        {withdrawals.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                  <th className="pb-3">Tanggal</th>
                  <th className="pb-3">Bank Penerima</th>
                  <th className="pb-3 text-right">Jumlah</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 font-semibold text-gray-700">
                {withdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-gray-50/30 transition-colors">
                    <td className="py-4 text-xs font-bold text-gray-500">
                      {new Date(w.created_at || w.createdAt).toLocaleDateString("id-ID", {
                        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
                      })}
                    </td>
                    <td className="py-4">
                      <div className="text-xs">{(w.bank_details as any)?.bankName}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">{(w.bank_details as any)?.accountNumber}</div>
                    </td>
                    <td className="py-4 text-right font-black text-taniga-pine">
                      Rp {Number(w.amount).toLocaleString("id-ID")}
                    </td>
                    <td className="py-4 text-right">
                      <span className={`inline-flex items-center gap-1 text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                        w.status === "COMPLETED" ? "bg-green-100 text-green-700" :
                        w.status === "PENDING" ? "bg-amber-100 text-amber-700" :
                        "bg-red-100 text-red-700"
                      }`}>
                        {w.status === "COMPLETED" ? "Sukses" : w.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 flex flex-col items-center justify-center text-gray-400">
            <span className="text-3xl mb-2">📋</span>
            <p className="text-xs font-semibold">Belum ada riwayat penarikan dana</p>
          </div>
        )}
      </div>
    </div>
  );

  function setFormAmount(val: string) {
    if (val === "") {
      setWithdrawAmount("");
    } else {
      setWithdrawAmount(Number(val));
    }
  }
}
