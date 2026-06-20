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
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass-header border-t border-gray-200/50 pb-safe">
      <div className="flex justify-around items-center h-16 px-2">
        {menus.map((menu, index) => {
          const isActive = pathname === menu.href || pathname.startsWith(`${menu.href}/`);
          return (
            <Link
              key={index}
              href={menu.href}
              className="flex flex-col items-center justify-center w-full h-full relative group"
            >
              {isActive && (
                <div className="absolute top-0 w-8 h-1 bg-taniga-emerald rounded-b-full"></div>
              )}
              <div className={`p-1.5 rounded-xl transition-all duration-300 ${isActive ? 'bg-taniga-mint/50 scale-110' : 'group-hover:bg-gray-100 group-active:scale-95'} relative`}>
                <menu.icon
                  className={`w-5 h-5 ${isActive ? "text-taniga-emerald" : "text-gray-400"}`}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {menu.label === "Keranjang" && cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-taniga-emerald text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                    {cartCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[9px] mt-0.5 font-medium ${
                  isActive ? "text-taniga-pine font-bold" : "text-gray-500"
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
