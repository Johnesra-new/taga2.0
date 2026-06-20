"use client";

import ResponsiveLayout from "@/components/ResponsiveLayout";
import { ChevronLeft, Send, Store, User } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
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

    // Fetch chat room info
    const fetchInfo = async () => {
      const { data } = await supabase
        .from("chat_rooms")
        .select("*")
        .eq("id", chatId)
        .single();
      
      if (data) {
        setChatInfo(data);
      }
    };
    fetchInfo();

    // Fetch messages
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });
      
      if (data) {
        setMessages(data);
        setTimeout(() => {
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    };
    fetchMessages();

    // Listen to real-time messages
    const channel = supabase
      .channel(`public:messages_room:${chatId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.find((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
          setTimeout(() => {
            bottomRef.current?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, chatId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !user) return;
    
    const text = inputText;
    setInputText("");

    try {
      // 1. Insert message
      const { error: msgError } = await supabase
        .from("messages")
        .insert({
          chat_id: chatId,
          sender_id: user.id,
          content: text
        });
      
      if (msgError) throw msgError;

      // 2. Update last message in room
      const { error: roomError } = await supabase
        .from("chat_rooms")
        .update({
          last_message: text,
          updated_at: new Date().toISOString()
        })
        .eq("id", chatId);
      
      if (roomError) throw roomError;
    } catch (err) {
      console.error("Gagal mengirim pesan:", err);
    }
  };

  const isSupplier = chatInfo?.supplier_id === user?.id;
  const otherName = chatInfo ? (isSupplier ? chatInfo.buyer_name : chatInfo.supplier_name) : "Memuat...";

  return (
    <ResponsiveLayout>
      {/* Header */}
      <div className="bg-white/95 backdrop-blur-md sticky top-0 z-30 px-4 pt-6 pb-4 shadow-sm border-b border-gray-100/80 flex items-center gap-3">
        <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 active:scale-95 transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="w-10 h-10 rounded-2xl bg-taniga-pine text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0">
          {otherName?.charAt(0) || "U"}
        </div>
        <div className="flex-1">
          <h1 className="text-sm font-extrabold text-gray-800">{otherName}</h1>
          <p className="text-[10px] text-taniga-emerald flex items-center gap-1 font-bold uppercase tracking-wider mt-0.5">
            {isSupplier ? <><User className="w-3 h-3" /> Buyer Pembeli</> : <><Store className="w-3 h-3" /> Koperasi Supplier</>}
          </p>
        </div>
      </div>

      {/* Message area */}
      <div className="flex-1 p-4 overflow-y-auto bg-gray-50 min-h-[70vh] pb-24 relative space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-10 text-xs font-bold uppercase tracking-wider">
            Belum ada percakapan. Mulai sapa mitra tani Anda!
          </div>
        )}
        
        {messages.map((msg, idx) => {
          const isMe = msg.sender_id === user?.id;
          return (
            <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-[20px] px-4 py-2.5 shadow-sm leading-relaxed ${
                isMe 
                  ? 'bg-gradient-to-br from-taniga-emerald to-emerald-600 text-white rounded-br-sm' 
                  : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm'
              }`}>
                <p className="text-xs font-medium leading-relaxed">{msg.content || msg.text}</p>
                <span className={`text-[9px] font-bold block mt-1.5 text-right ${isMe ? 'text-white/60' : 'text-gray-400'}`}>
                  {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Mengirim...'}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input Box */}
      <div className="sticky bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-3.5 z-40 shadow-[0_-10px_30px_rgba(0,0,0,0.03)]">
        <form onSubmit={handleSend} className="flex gap-2.5 w-full">
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Tulis pesan Anda di sini..." 
            className="flex-1 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-xs focus:outline-none focus:border-taniga-emerald focus:bg-white transition-all font-semibold"
          />
          <button 
            type="submit" 
            disabled={!inputText.trim()}
            className="w-11 h-11 bg-gradient-to-br from-taniga-emerald to-emerald-600 text-white rounded-2xl flex items-center justify-center shrink-0 disabled:opacity-40 hover:brightness-105 active:scale-95 transition-all shadow-md shadow-emerald-500/10"
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>
      </div>
    </ResponsiveLayout>
  );
}
