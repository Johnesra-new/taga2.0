"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, ShoppingCart, FileText, User } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { supabase } from "@/lib/supabase";

export default function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    if (user) {
      const fetchCartCount = async () => {
        const { data, error } = await supabase
          .from("cart_items")
          .select("qty")
          .eq("user_id", user.id);
        
        if (!error && data) {
          let count = 0;
          data.forEach((item) => {
            count += item.qty || 1;
          });
          setCartCount(count);
        }
      };

      fetchCartCount();

      const channel = supabase
        .channel(`public:cart_items_nav:user_id=eq.${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "cart_items",
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            fetchCartCount();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setCartCount(0);
    }
  }, [user]);

  const menus = [
    { label: "Beranda", icon: Home, href: "/" },
    { label: "Eksplor", icon: Search, href: "/categories" },
    { label: "Keranjang", icon: ShoppingCart, href: "/cart" },
    { label: "Pesanan", icon: FileText, href: "/orders" },
    { label: "Akun", icon: User, href: "/account" },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-t border-emerald-500/10 pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.03)]">
      <div className="flex justify-around items-center h-16 px-2">
        {menus.map((menu, index) => {
          const isActive = pathname === menu.href || pathname.startsWith(`${menu.href}/`);
          return (
            <Link
              key={index}
              href={menu.href}
              className="flex flex-col items-center justify-center w-full h-full relative"
            >
              {isActive && (
                <span className="absolute top-0 w-8 h-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-b-full shadow-[0_2px_10px_rgba(16,185,129,0.3)]"></span>
              )}
              <div className={`p-2 rounded-2xl transition-all duration-300 ${
                isActive 
                  ? 'bg-gradient-to-tr from-emerald-500/10 to-teal-500/5 text-emerald-600 scale-110 shadow-sm border border-emerald-500/5' 
                  : 'text-slate-400 hover:bg-slate-50 active:scale-95'
              } relative`}>
                <menu.icon
                  className="w-5 h-5 transition-transform duration-300"
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {menu.label === "Keranjang" && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[8px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-[0_2px_5px_rgba(16,185,129,0.2)]">
                    {cartCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[9px] mt-1 font-bold transition-colors ${
                  isActive ? "text-emerald-800" : "text-slate-500"
                }`}
              >
                {menu.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
