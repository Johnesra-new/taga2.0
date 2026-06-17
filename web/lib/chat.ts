import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

export async function getOrCreateChat(userId: string, supplierId: string, supplierName: string, userName: string) {
  if (!userId || !supplierId) {
    throw new Error("User ID dan Supplier ID harus valid untuk memulai chat");
  }
  // Use a composite ID so it's always unique between these two
  const chatId = `${userId}_${supplierId}`;
  
  try {
    const chatRef = doc(db, "chats", chatId);
    const chatDoc = await getDoc(chatRef);
    
    if (!chatDoc.exists()) {
      await setDoc(chatRef, {
        participants: [userId, supplierId],
        supplierId,
        userId,
        supplierName: supplierName || "Koperasi Tani Makmur",
        userName: userName || "Pembeli",
        lastMessage: "Memulai percakapan...",
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp()
      });
    }
    return chatId;
  } catch (error) {
    console.error("Error getOrCreateChat:", error);
    throw error;
  }
}
