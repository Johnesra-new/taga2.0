"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore, Role } from "@/store/authStore";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, setRole, setLoading } = useAuthStore();

  useEffect(() => {
    let unsubscribeUserTable: () => void = () => {};

    // Get current session on load
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchAndSubscribeRole(currentUser.id);
      } else {
        setRole(null);
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchAndSubscribeRole(currentUser.id);
      } else {
        setRole(null);
        setLoading(false);
        unsubscribeUserTable();
      }
    });

    function fetchAndSubscribeRole(userId: string) {
      // First fetch role
      supabase
        .from("users")
        .select("role")
        .eq("id", userId)
        .single()
        .then(({ data, error }) => {
          if (data && !error) {
            setRole(data.role as Role);
          } else {
            setRole("buyer");
          }
          setLoading(false);
        });

      // Then subscribe to real-time updates for user profile (role update approval)
      const channel = supabase
        .channel(`public:users:id=eq.${userId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "users",
            filter: `id=eq.${userId}`,
          },
          (payload) => {
            if (payload.new && (payload.new as any).role) {
              setRole((payload.new as any).role as Role);
            }
          }
        )
        .subscribe();

      unsubscribeUserTable = () => {
        supabase.removeChannel(channel);
      };
    }

    return () => {
      subscription.unsubscribe();
      unsubscribeUserTable();
    };
  }, [setUser, setRole, setLoading]);

  return <>{children}</>;
}
