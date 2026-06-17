"use client";

import { Wallet, History, CreditCard, CheckCircle2, Info, Building2, TrendingUp, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc, collection, onSnapshot, query, where, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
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

  useEffect(() => {
    if (!user) return;

    // 1. Fetch User Wallet Balance & Bank Details
    const unsubUser = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setBalance(data.walletBalance || 0);
        if (data.bankDetails) {
          setBankName(data.bankDetails.bankName || "");
          setBankAccount(data.bankDetails.accountNumber || "");
          setAccountName(data.bankDetails.accountName || "");
        }
      }
    });

    // 2. Calculate Escrow Balance (Active/Processing/Shipped Orders)
    const ordersQuery = query(collection(db, "orders"), where("supplierId", "==", user.uid));
    const unsubOrders = onSnapshot(ordersQuery, (snap) => {
      let escrow = 0;
      snap.forEach((doc) => {
        const data = doc.data();
        if (["ACTIVE", "PAID", "PROCESSING", "SHIPPED"].includes(data.status)) {
          escrow += data.totalAmount || data.total || 0;
        }
      });
      setEscrowBalance(escrow);
    });

    // 3. Fetch Withdrawal History
    const withdrawalsQuery = query(collection(db, "withdrawals"), where("supplierId", "==", user.uid));
    const unsubWithdrawals = onSnapshot(withdrawalsQuery, (snap) => {
      const history: any[] = [];
      snap.forEach(doc => history.push({ id: doc.id, ...doc.data() }));
      // Sort descending by date
      history.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setWithdrawals(history);
    });

    return () => {
      unsubUser();
      unsubOrders();
      unsubWithdrawals();
    };
  }, [user]);

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSavingBank(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        bankDetails: {
          bankName,
          accountNumber: bankAccount,
          accountName
        }
      });
      showToast("Rekening bank berhasil disimpan!", "success");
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
      // Create Withdrawal Document
      await addDoc(collection(db, "withdrawals"), {
        supplierId: user.uid,
        amount: amount,
        status: "COMPLETED", // Simulasi langsung sukses masuk ke rekening
        bankDetails: { bankName, accountNumber: bankAccount, accountName },
        createdAt: new Date().toISOString()
      });

      // Deduct Balance
      const currentDoc = await getDoc(doc(db, "users", user.uid));
      const currentBalance = currentDoc.data()?.walletBalance || 0;
      await updateDoc(doc(db, "users", user.uid), {
        walletBalance: currentBalance - amount
      });

      setWithdrawAmount("");
      showToast("Penarikan berhasil diproses! Dana segera masuk ke rekening Anda.", "success");
    } catch (error) {
      console.error("Withdraw error:", error);
      showToast("Gagal memproses penarikan dana.", "error");
    } finally {
      setIsWithdrawing(false);
    }
  };

  return (
    <div className="p-4 md:p-10 max-w-5xl mx-auto w-full">
      <div className="mb-8 hidden md:block">
        <h2 className="text-2xl md:text-3xl font-bold font-poppins text-gray-800">Dompet & Pencairan</h2>
        <p className="text-sm text-gray-500 mt-1">Kelola saldo penjualan dan tarik dana langsung ke rekening Anda.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 mb-8">
        {/* Balance Cards */}
        <div className="lg:col-span-2 flex flex-col sm:flex-row gap-4 md:gap-6">
          {/* Active Balance */}
          <div className="flex-1 bg-gradient-to-br from-taniga-pine to-taniga-emerald rounded-3xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
            <div className="flex items-center gap-2 mb-4 relative z-10">
              <Wallet className="w-5 h-5 text-taniga-mint" />
              <h3 className="font-bold text-sm tracking-wide text-white/90 uppercase">Saldo Aktif</h3>
            </div>
            <p className="text-3xl md:text-4xl font-bold font-poppins relative z-10">
              Rp {balance.toLocaleString("id-ID")}
            </p>
            <p className="text-xs text-white/80 mt-3 flex items-center gap-1.5 relative z-10">
              <CheckCircle2 className="w-3.5 h-3.5 text-taniga-mint" /> Siap ditarik kapan saja
            </p>
          </div>

          {/* Escrow Balance */}
          <div className="flex-1 bg-white border border-gray-200 rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <Info className="w-4 h-4 text-blue-500" />
              </div>
              <h3 className="font-bold text-sm tracking-wide text-gray-500 uppercase">Saldo Escrow (Ditahan)</h3>
            </div>
            <p className="text-2xl md:text-3xl font-bold font-poppins text-gray-800">
              Rp {escrowBalance.toLocaleString("id-ID")}
            </p>
            <p className="text-[10px] md:text-xs text-gray-500 mt-3 leading-relaxed">
              Dana dari pesanan aktif yang belum diverifikasi oleh pembeli/IoT. Akan masuk ke saldo aktif setelah barang diterima.
            </p>
          </div>
        </div>

        {/* Withdraw Action */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
              <Download className="w-5 h-5 text-taniga-emerald" /> Tarik Saldo
            </h3>
            <form onSubmit={handleWithdraw}>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Nominal Penarikan</label>
              <div className="relative mb-4">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">Rp</span>
                <input 
                  type="number" 
                  min="10000"
                  max={balance}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value ? Number(e.target.value) : "")}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-10 pr-4 outline-none focus:ring-2 focus:ring-taniga-emerald font-bold"
                  placeholder="0"
                />
              </div>
              <button 
                type="submit" 
                disabled={isWithdrawing || balance < 10000}
                className="w-full bg-taniga-emerald text-white font-bold py-3.5 rounded-xl shadow-md shadow-taniga-emerald/20 hover:bg-taniga-pine active:scale-95 transition-all disabled:opacity-50"
              >
                {isWithdrawing ? "Memproses..." : "Tarik Sekarang"}
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        {/* Bank Details Form */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm h-max">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <h3 className="font-bold text-gray-800">Rekening Tujuan</h3>
              <p className="text-xs text-gray-500">Rekening untuk pencairan dana</p>
            </div>
          </div>

          <form onSubmit={handleSaveBank} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Nama Bank</label>
              <select 
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-taniga-emerald outline-none appearance-none"
                required
              >
                <option value="">Pilih Bank</option>
                <option value="BCA">Bank BCA</option>
                <option value="Mandiri">Bank Mandiri</option>
                <option value="BNI">Bank BNI</option>
                <option value="BRI">Bank BRI</option>
                <option value="BSI">Bank Syariah Indonesia (BSI)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Nomor Rekening</label>
              <input 
                type="text" 
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-taniga-emerald outline-none"
                placeholder="Misal: 1234567890"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Nama Pemilik Rekening</label>
              <input 
                type="text" 
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-taniga-emerald outline-none"
                placeholder="Sesuai buku tabungan"
                required
              />
            </div>
            <button 
              type="submit"
              disabled={isSavingBank}
              className="w-full bg-gray-900 text-white font-bold py-3 rounded-xl hover:bg-black transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4" /> {isSavingBank ? "Menyimpan..." : "Simpan Rekening"}
            </button>
          </form>
        </div>

        {/* Withdrawal History */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6 border-b border-gray-50 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                <History className="w-5 h-5 text-blue-500" />
              </div>
              <h3 className="font-bold text-gray-800">Riwayat Penarikan</h3>
            </div>
          </div>

          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 hide-scrollbar">
            {withdrawals.length > 0 ? (
              withdrawals.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-400">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 text-sm">Rp {item.amount.toLocaleString("id-ID")}</p>
                      <p className="text-[10px] text-gray-500">{new Date(item.createdAt).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wide ${
                      item.status === 'COMPLETED' ? 'bg-taniga-mint text-taniga-pine' : 
                      item.status === 'PENDING' ? 'bg-orange-100 text-orange-600' : 'bg-red-100 text-red-600'
                    }`}>
                      {item.status === 'COMPLETED' ? 'BERHASIL' : item.status}
                    </span>
                    <p className="text-[10px] text-gray-500 mt-1">{item.bankDetails?.bankName} - {item.bankDetails?.accountNumber?.slice(-4)}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10">
                <History className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-sm font-bold text-gray-500">Belum ada riwayat penarikan</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
