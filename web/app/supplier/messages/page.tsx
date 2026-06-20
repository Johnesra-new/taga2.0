"use client";

import { MessageSquare, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";

export default function SupplierMessages() {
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
        .eq("supplier_id", user.id);
      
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
        .channel(`public:supplier_chats_list:${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "chat_rooms",
            filter: `supplier_id=eq.${user.id}`,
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
    <div className="bg-gray-50 min-h-[calc(100vh-64px)] space-y-6 pb-20 animate-in fade-in duration-300">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 md:px-8 py-5 shadow-sm">
        <h1 className="text-xl md:text-2xl font-extrabold font-poppins text-gray-800 tracking-tight">Pesan Masuk Pembeli</h1>
        <p className="text-xs text-gray-400 font-semibold mt-1">Kelola jalur komunikasi B2B dengan pelanggan Anda.</p>
      </div>

      <div className="p-4 md:p-8 max-w-4xl mx-auto w-full">
        {!user ? (
          <div className="text-center py-10">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Silakan masuk untuk melihat pesan.</p>
          </div>
        ) : loading ? (
          <div className="text-center py-10 text-xs text-gray-400 font-bold uppercase tracking-wider animate-pulse">Memuat pesan masuk...</div>
        ) : chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm space-y-4">
            <div className="w-16 h-16 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center shadow-inner border border-emerald-500/10">
              <MessageSquare className="w-8 h-8 text-taniga-emerald animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-gray-800">Belum Ada Percakapan</h2>
              <p className="text-xs text-gray-400 font-semibold max-w-xs leading-relaxed">
                Pesan atau tanya jawab dari calon pembeli produk pertanian Anda akan terkumpul di sini.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {chats.map(chat => (
              <div 
                key={chat.id} 
                onClick={() => router.push(`/messages/${chat.id}`)}
                className="flex items-center gap-4 p-4 bg-white border border-gray-100 rounded-[22px] hover:shadow-lg hover:shadow-emerald-950/[0.01] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group shadow-sm"
              >
                <div className="w-12 h-12 rounded-2xl bg-taniga-pine text-white flex items-center justify-center font-black text-lg shrink-0 shadow-sm">
                  {chat.buyer_name?.charAt(0) || "P"}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-extrabold text-sm text-gray-800 truncate">{chat.buyer_name || "Pembeli"}</h3>
                  <p className="text-xs text-gray-400 font-medium truncate mt-0.5">{chat.last_message || "Memulai percakapan..."}</p>
                </div>
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider shrink-0 self-start pt-1">
                  {chat.updated_at ? new Date(chat.updated_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
