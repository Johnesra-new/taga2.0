"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { MessageSquare, ChevronLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";

export default function Messages() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchChats = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("chat_rooms")
        .select("*")
        .contains("participants", [user.id]);
      
      if (!error && data) {
        const sortedChats = data.sort(
          (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );
        setChats(sortedChats);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchChats();

      const channel = supabase
        .channel(`public:chat_rooms_list:${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "chat_rooms",
          },
          () => {
            fetchChats();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setLoading(false);
    }
  }, [user]);

  return (
    <ResponsiveLayout>
      {/* Premium Header */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-30 px-4 pt-6 pb-4 border-b border-gray-100 shadow-[0_4px_30px_rgba(0,0,0,0.02)] flex items-center gap-4">
        <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 active:scale-95 transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-extrabold font-poppins text-gray-800 tracking-tight">Kotak Masuk Chat</h1>
          <p className="text-xs text-gray-400 font-semibold">Hubungi langsung suplier pertanian Anda</p>
        </div>
      </div>

      {!user ? (
        <div className="p-8 flex flex-col items-center mt-10 text-center space-y-4">
          <p className="text-sm text-gray-400 font-semibold">Silakan masuk (login) terlebih dahulu untuk membuka pesan.</p>
          <Link href="/account" className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-xs font-bold hover:bg-black transition-colors active:scale-95">Masuk Akun</Link>
        </div>
      ) : loading ? (
        <div className="p-8 text-center text-xs text-gray-400 font-bold uppercase tracking-wider animate-pulse">Memuat percakapan...</div>
      ) : chats.length === 0 ? (
        <div className="p-4 md:p-8 flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
          <div className="w-20 h-20 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center shadow-inner border border-emerald-500/10">
            <MessageSquare className="w-9 h-9 text-taniga-emerald animate-pulse" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h2 className="text-lg font-extrabold font-poppins text-gray-800">Belum Ada Chat</h2>
            <p className="text-xs text-gray-400 font-semibold leading-relaxed">
              Anda belum memulai percakapan dengan Koperasi Tani. Pilih produk yang diminati dan tekan &quot;Chat Sekarang&quot; untuk memulai komunikasi.
            </p>
          </div>
          <Link href="/categories" className="bg-gradient-to-r from-taniga-emerald to-emerald-600 text-white px-6 py-3.5 rounded-2xl text-xs font-bold shadow-lg shadow-emerald-500/10 hover:shadow-xl active:scale-95 transition-all">
            Mulai Cari Komoditas
          </Link>
        </div>
      ) : (
        <div className="p-4 space-y-3">
          {chats.map(chat => {
            const isSupplier = chat.supplier_id === user.id;
            const otherName = isSupplier ? chat.buyer_name : chat.supplier_name;
            
            return (
              <div 
                key={chat.id} 
                onClick={() => router.push(`/messages/${chat.id}`)}
                className="flex items-center gap-4 p-4 bg-white border border-gray-100/80 rounded-[22px] hover:shadow-lg hover:shadow-emerald-950/[0.01] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-2xl bg-taniga-pine text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                  {otherName?.charAt(0) || "U"}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-extrabold text-sm text-gray-800 flex items-center gap-1.5">
                    {otherName}
                    {isSupplier && <span className="text-[8px] bg-blue-100 text-blue-800 font-black px-1.5 py-0.5 rounded-full uppercase">Buyer</span>}
                  </h3>
                  <p className="text-xs text-gray-400 font-medium truncate mt-0.5">{chat.last_message || "Memulai percakapan..."}</p>
                </div>
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider shrink-0 self-start pt-1">
                  {chat.updated_at ? new Date(chat.updated_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ResponsiveLayout>
  );
}
