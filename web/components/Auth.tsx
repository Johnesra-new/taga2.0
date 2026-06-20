"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { LogOut, Mail, Lock, MapPin, Sparkles, User as UserIcon } from "lucide-react";

export default function Auth() {
  const { user } = useAuthStore();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError("");
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (err) throw err;
    } catch (err: any) {
      setError(err.message || "Gagal masuk dengan Google");
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLogin) {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name: fullName || email.split("@")[0],
              city: city,
            },
          },
        });
        if (err) throw err;
        setError("Registrasi berhasil! Silakan cek email Anda untuk konfirmasi jika diperlukan, atau langsung masuk.");
        setIsLogin(true);
      }
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan otentikasi");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setLoading(true);
      await supabase.auth.signOut();
      router.push("/");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return (
      <div className="relative overflow-hidden p-6 bg-gradient-to-br from-green-50 to-emerald-50 text-taniga-pine rounded-2xl shadow-md border border-emerald-500/20 text-center flex flex-col items-center max-w-md mx-auto">
        <div className="absolute top-0 right-0 w-24 h-24 bg-taniga-emerald/10 rounded-full blur-2xl -mr-6 -mt-6"></div>
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md mb-4 border border-emerald-100">
          <Sparkles className="w-8 h-8 text-taniga-emerald animate-pulse" />
        </div>
        <p className="font-poppins font-bold text-lg text-gray-800">Sesi Aktif Terdeteksi</p>
        <p className="text-sm text-gray-500 mt-1 mb-6 font-medium break-all">{user.email}</p>
        <button 
          onClick={handleSignOut}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-500/20 hover:opacity-95 hover:shadow-xl hover:shadow-rose-500/30 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          <LogOut className="w-4 h-4" /> {loading ? "Keluar..." : "Keluar Sesi"}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md w-full mx-auto p-8 bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-gray-100/50 border border-gray-100/80 transition-all duration-300">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-poppins font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-taniga-pine to-taniga-emerald leading-tight">
          {isLogin ? "Masuk ke Taniga" : "Daftar Akun Baru"}
        </h2>
        <p className="text-xs text-slate-500 mt-2 font-medium tracking-wide">
          B2B Smart Supply Chain & IoT Monitoring
        </p>
      </div>

      {error && (
        <div className={`mb-6 p-4 rounded-2xl text-xs font-semibold leading-relaxed border ${
          error.includes("berhasil") 
            ? "bg-green-50 border-green-200 text-green-700" 
            : "bg-red-50 border-red-100 text-red-600"
        }`}>
          {error}
        </div>
      )}

      {/* Wilayah Alert */}
      {!isLogin && city === "Lainnya" && (
        <div className="mb-6 p-4 bg-orange-50 border border-orange-200/60 text-orange-800 rounded-2xl text-xs leading-relaxed shadow-sm">
          <strong>Pemberitahuan:</strong><br />
          Layanan Taniga saat ini berfokus pada wilayah <strong>Malang dan Surabaya</strong>. Pendaftaran belum didukung untuk kota di luar wilayah operasional kami.
        </div>
      )}

      <form onSubmit={handleEmailAuth} className="space-y-5">
        {!isLogin && (
          <div className="relative">
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Nama Lengkap</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <UserIcon className="w-4 h-4" />
              </span>
              <input 
                type="text" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl outline-none focus:border-taniga-emerald focus:bg-white text-sm transition-all shadow-inner shadow-gray-50/20" 
                placeholder="Koperasi Tani Makmur"
                required
              />
            </div>
          </div>
        )}

        <div className="relative">
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Email</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
              <Mail className="w-4 h-4" />
            </span>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl outline-none focus:border-taniga-emerald focus:bg-white text-sm transition-all" 
              placeholder="nama@email.com"
              required
            />
          </div>
        </div>

        <div className="relative">
          <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Kata Sandi</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
              <Lock className="w-4 h-4" />
            </span>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl outline-none focus:border-taniga-emerald focus:bg-white text-sm transition-all" 
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        {!isLogin && (
          <div className="relative">
            <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Wilayah Operasional</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <MapPin className="w-4 h-4" />
              </span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl outline-none focus:border-taniga-emerald focus:bg-white text-sm transition-all appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:1.2em_1.2em] bg-[right_1rem_center] bg-no-repeat"
                required
              >
                <option value="" disabled>Pilih Kota/Kabupaten</option>
                <option value="Kota Malang">Kota Malang</option>
                <option value="Kabupaten Malang">Kabupaten Malang</option>
                <option value="Kota Surabaya">Kota Surabaya</option>
                <option value="Lainnya">Luar Malang & Surabaya</option>
              </select>
            </div>
          </div>
        )}

        <button 
          type="submit" 
          disabled={loading || (!isLogin && city === "Lainnya")}
          className="w-full py-4 mt-2 bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:shadow-emerald-500/30 hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Memproses..." : isLogin ? "Masuk ke Akun" : "Daftar Sekarang"}
        </button>
      </form>

      <div className="mt-8 flex items-center justify-between">
        <span className="border-b border-gray-100 flex-1"></span>
        <span className="text-[10px] text-gray-400 px-4 uppercase font-bold tracking-wider">Atau Masuk Melalui</span>
        <span className="border-b border-gray-100 flex-1"></span>
      </div>

      <button 
        onClick={handleGoogleLogin}
        disabled={loading}
        className="mt-6 w-full flex items-center justify-center gap-3 py-3 border border-gray-200 rounded-2xl font-semibold text-gray-700 hover:bg-gray-50 active:scale-[0.98] transition-all shadow-sm"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Lanjutkan dengan Google
      </button>

      <p className="mt-8 text-center text-sm text-gray-500 font-medium">
        {isLogin ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
        <button 
          onClick={() => setIsLogin(!isLogin)}
          className="text-taniga-emerald font-bold hover:underline ml-1"
        >
          {isLogin ? "Daftar sekarang" : "Masuk di sini"}
        </button>
      </p>
    </div>
  );
}
