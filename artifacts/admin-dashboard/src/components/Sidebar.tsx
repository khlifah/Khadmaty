import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, UserCheck, Wrench, ClipboardList,
  Flag, ScrollText, LogOut, ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "لوحة المعلومات", icon: LayoutDashboard },
  { href: "/providers", label: "مزودو الخدمة", icon: UserCheck },
  { href: "/customers", label: "العملاء", icon: Users },
  { href: "/services", label: "المهن", icon: Wrench },
  { href: "/orders", label: "الطلبات", icon: ClipboardList },
  { href: "/reports", label: "البلاغات", icon: Flag },
  { href: "/audit-logs", label: "سجل العمليات", icon: ScrollText },
];

export function Sidebar() {
  const [location] = useLocation();
  const { signOut, profile } = useAuth();

  return (
    <aside className="w-64 min-h-screen bg-slate-900 border-l border-slate-800 flex flex-col">
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-slate-900" />
          </div>
          <div>
            <p className="font-bold text-white text-sm">خدماتي</p>
            <p className="text-xs text-slate-500">لوحة الأدمن</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? location === "/" : location.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-amber-500/15 text-amber-400"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="px-3 py-2 mb-2 text-right">
          <p className="text-xs text-slate-500 truncate">{profile?.email}</p>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-slate-400 hover:text-red-400 hover:bg-red-500/10"
          onClick={signOut}
        >
          <LogOut className="w-4 h-4" />
          تسجيل الخروج
        </Button>
      </div>
    </aside>
  );
}
