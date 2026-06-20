import { supabase } from "@/lib/supabase";

export async function getOrCreateChat(userId: string, supplierId: string, supplierName: string, userName: string) {
  if (!userId || !supplierId) {
    throw new Error("User ID dan Supplier ID harus valid untuk memulai chat");
  }
  
  // Composite ID is buyerId_supplierId
  const chatId = `${userId}_${supplierId}`;
  
  try {
    const { data: existingRoom, error: fetchError } = await supabase
      .from("chat_rooms")
      .select("id")
      .eq("id", chatId)
      .maybeSingle();

    if (fetchError) throw fetchError;
    
    if (!existingRoom) {
      const { error: insertError } = await supabase
        .from("chat_rooms")
        .insert({
          id: chatId,
          participants: [userId, supplierId],
          buyer_id: userId,
          supplier_id: supplierId,
          buyer_name: userName || "Pembeli",
          supplier_name: supplierName || "Koperasi Tani Makmur",
          last_message: "Memulai percakapan...",
          updated_at: new Date().toISOString(),
          created_at: new Date().toISOString()
        });
        
      if (insertError) throw insertError;
    }
    return chatId;
  } catch (error) {
    console.error("Error getOrCreateChat:", error);
    throw error;
  }
}
