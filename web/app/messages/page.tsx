"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { MessageSquare, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";

export default function Messages() {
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
      const fetchedChats = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort by updatedAt descending
      fetchedChats.sort((a: any, b: any) => (b.updatedAt?.toMillis() || 0) - (a.updatedAt?.toMillis() || 0));
      setChats(fetchedChats);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  return (
    <ResponsiveLayout>
      <div className="bg-white/90 backdrop-blur-md sticky top-0 z-30 px-4 pt-6 pb-4 shadow-sm border-b border-gray-100 flex items-center gap-4">
        <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold font-poppins text-gray-800">Pesan</h1>
      </div>

      {!user ? (
        <div className="p-4 flex flex-col items-center mt-10">
          <p className="text-gray-500 mb-4">Silakan login untuk melihat pesan</p>
          <Link href="/account" className="bg-taniga-pine text-white px-6 py-2 rounded-full font-bold">Masuk</Link>
        </div>
      ) : loading ? (
        <div className="p-8 text-center text-gray-500">Memuat pesan...</div>
      ) : chats.length === 0 ? (
        <div className="p-4 md:p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="w-24 h-24 bg-taniga-mint text-taniga-emerald rounded-full flex items-center justify-center mb-6 shadow-sm">
            <MessageSquare className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-bold font-poppins text-gray-800 mb-2">Belum Ada Pesan</h2>
          <p className="text-gray-500 max-w-md mx-auto text-sm">
            Anda belum memiliki riwayat percakapan dengan suplier maupun agen pengiriman. Eksplor komoditas dan mulai transaksi Anda!
          </p>
          <Link href="/categories" className="mt-8 bg-taniga-emerald text-white px-8 py-3 rounded-full font-bold hover:bg-taniga-pine transition-colors shadow-lg shadow-taniga-emerald/20">
            Mulai Belanja
          </Link>
        </div>
      ) : (
        <div className="p-4">
          <div className="space-y-2">
            {chats.map(chat => {
              const otherName = chat.supplierId === user.uid ? chat.userName : chat.supplierName;
              
              return (
                <div 
                  key={chat.id} 
                  onClick={() => router.push(`/messages/${chat.id}`)}
                  className="flex items-center gap-4 p-4 bg-white border border-gray-100 rounded-xl hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-taniga-pine flex items-center justify-center text-white font-bold text-lg">
                    {otherName?.charAt(0) || "U"}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800">{otherName}</h3>
                    <p className="text-sm text-gray-500 line-clamp-1">{chat.lastMessage || "Memulai percakapan..."}</p>
                  </div>
                  <div className="text-xs text-gray-400">
                    {chat.updatedAt ? new Date(chat.updatedAt.toDate()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ResponsiveLayout>
  );
}
