"use client";

import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuthStore, Role } from "@/store/authStore";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setRole, setLoading } = useAuthStore();

  useEffect(() => {
    let unsubscribeFirestore: () => void;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setUser(user);
      
      if (user) {
        const userDocRef = doc(db, "users", user.uid);
        
        // Menggunakan onSnapshot agar update role (misal disetujui jadi supplier) langsung bereaksi di UI
        unsubscribeFirestore = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setRole(data.role as Role);
          } else {
            setRole("buyer");
          }
          setLoading(false);
        }, (error) => {
          console.error("Gagal mendengarkan perubahan role:", error);
          setRole("buyer");
          setLoading(false);
        });

      } else {
        setRole(null);
        setLoading(false);
        if (unsubscribeFirestore) unsubscribeFirestore();
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }, [setUser, setRole, setLoading]);

  return <>{children}</>;
}
