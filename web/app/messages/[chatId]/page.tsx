"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { ChevronLeft, Send, Store } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { collection, query, orderBy, onSnapshot, doc, getDoc, addDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/store/authStore";

export default function ChatRoom() {
  const router = useRouter();
  const params = useParams();
  const chatId = params.chatId as string;
  const { user } = useAuthStore();
  
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState("");
  const [chatInfo, setChatInfo] = useState<any>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !chatId) return;

    // Fetch chat info
    const fetchInfo = async () => {
      const docSnap = await getDoc(doc(db, "chats", chatId));
      if (docSnap.exists()) {
        setChatInfo(docSnap.data());
      }
    };
    fetchInfo();

    // Listen messages
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "asc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedMessages = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(fetchedMessages);
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    });

    return () => unsubscribe();
  }, [user, chatId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !user) return;
    
    const text = inputText;
    setInputText("");

    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text,
        senderId: user.uid,
        createdAt: serverTimestamp()
      });
      
      await updateDoc(doc(db, "chats", chatId), {
        lastMessage: text,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Gagal mengirim pesan", err);
    }
  };

  const otherName = chatInfo ? (chatInfo.supplierId === user?.uid ? chatInfo.userName : chatInfo.supplierName) : "Memuat...";

  return (
    <ResponsiveLayout>
      <div className="bg-white/90 backdrop-blur-md sticky top-0 z-30 px-4 pt-6 pb-4 shadow-sm border-b border-gray-100 flex items-center gap-3">
        <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="w-10 h-10 rounded-full bg-taniga-pine flex items-center justify-center text-white font-bold">
          {otherName?.charAt(0) || "U"}
        </div>
        <div className="flex-1">
          <h1 className="text-sm font-bold text-gray-800">{otherName}</h1>
          <p className="text-xs text-taniga-emerald flex items-center gap-1"><Store className="w-3 h-3" /> Penjual / Pembeli</p>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto bg-gray-50 min-h-[70vh] pb-24 relative">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-10 text-sm">
            Belum ada percakapan. Mulai sapa sekarang!
          </div>
        )}
        {messages.map((msg, idx) => {
          const isMe = msg.senderId === user?.uid;
          return (
            <div key={msg.id || idx} className={`flex mb-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${isMe ? 'bg-taniga-emerald text-white rounded-br-sm' : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm shadow-sm'}`}>
                <p className="text-sm">{msg.text}</p>
                <span className={`text-[10px] block mt-1 text-right ${isMe ? 'text-white/70' : 'text-gray-400'}`}>
                  {msg.createdAt ? new Date(msg.createdAt.toDate()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Mengirim...'}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-3 z-40 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)]">
        <form onSubmit={handleSend} className="flex gap-2 w-full">
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ketik pesan..." 
            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 text-sm focus:outline-none focus:border-taniga-emerald"
          />
          <button 
            type="submit" 
            disabled={!inputText.trim()}
            className="w-10 h-10 bg-taniga-emerald text-white rounded-full flex items-center justify-center shrink-0 disabled:opacity-50 hover:bg-taniga-pine transition-colors"
          >
            <Send className="w-4 h-4 ml-1" />
          </button>
        </form>
      </div>
    </ResponsiveLayout>
  );
}
