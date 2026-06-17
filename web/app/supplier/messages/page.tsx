"use client";

import { MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";

export default function SupplierMessages() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "chats"), where("participants", "array-contains", user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedChats: any[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        // Hanya tampilkan jika user adalah supplier di chat ini
        if (data.supplierId === user.uid) {
          fetchedChats.push({ id: doc.id, ...data });
        }
      });
      // Sort by updatedAt descending
      fetchedChats.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
      setChats(fetchedChats);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  return (
    <div className="bg-gray-50 min-h-[calc(100vh-64px)] md:min-h-screen">
      <div className="bg-white/90 backdrop-blur-md sticky top-0 z-30 px-4 md:px-8 pt-6 pb-4 shadow-sm border-b border-gray-100 flex items-center gap-4">
        <h1 className="text-xl md:text-2xl font-bold font-poppins text-gray-800">Pesan Masuk Pembeli</h1>
      </div>

      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        {!user ? (
          <div className="flex flex-col items-center mt-10">
            <p className="text-gray-500 mb-4">Silakan login untuk melihat pesan</p>
          </div>
        ) : loading ? (
          <div className="text-center text-gray-500 mt-10">Memuat pesan...</div>
        ) : chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center bg-white rounded-3xl border border-gray-100 p-8">
            <div className="w-20 h-20 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center mb-6 shadow-sm">
              <MessageSquare className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-bold font-poppins text-gray-800 mb-2">Belum Ada Pesan Masuk</h2>
            <p className="text-gray-500 max-w-sm mx-auto text-sm">
              Pesan dari pembeli terkait produk dan pesanan B2B Anda akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {chats.map(chat => (
              <div 
                key={chat.id} 
                onClick={() => router.push(`/messages/${chat.id}`)}
                className="flex items-center gap-4 p-5 bg-white border border-gray-100 rounded-2xl hover:shadow-md hover:border-taniga-emerald/30 transition-all cursor-pointer group"
              >
                <div className="w-14 h-14 rounded-full bg-taniga-pine flex items-center justify-center text-white font-bold text-xl shrink-0 group-hover:scale-105 transition-transform">
                  {chat.userName?.charAt(0) || "P"}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-800 text-base mb-1 truncate">{chat.userName || "Pembeli"}</h3>
                  <p className="text-sm text-gray-500 truncate">{chat.lastMessage || "Memulai percakapan..."}</p>
                </div>
                <div className="text-xs text-gray-400 font-medium shrink-0">
                  {chat.updatedAt?.toDate ? new Date(chat.updatedAt.toDate()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
