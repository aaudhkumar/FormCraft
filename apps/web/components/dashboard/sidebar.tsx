"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import {
  BarChart3,
  Compass,
  FileText,
  LayoutDashboard,
  Plus,
  Settings,
  Shield,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useSession } from "~/hooks/auth/use-session";

const baseNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/forms", label: "Forms", icon: FileText },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useSession();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems =
    user?.role === "admin"
      ? [...baseNavItems, { href: "/admin", label: "Admin", icon: Shield }]
      : baseNavItems;

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r bg-background">
      <div className="border-b p-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            F
          </span>
          FormCraft
        </Link>
        {user?.role === "admin" && (
          <span className="mt-2 inline-flex w-fit items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
            Admin
          </span>
        )}
        <p className="mt-2 truncate text-xs text-muted-foreground">
          {user?.email ?? "Creator workspace"}
        </p>
      </div>

      <div className="p-4">
        <Button asChild className="w-full justify-start">
          <Link href="/forms/new">
            <Plus className="size-4" />
            New form
          </Link>
        </Button>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground",
                active && "bg-accent text-foreground",
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {!mounted ? (
        <div className="border-t p-4 flex items-center justify-between">
          <div className="h-9 w-full bg-muted/40 rounded-xl animate-pulse" />
        </div>
      ) : (
        <div className="border-t p-4 space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-muted/40 p-1 border border-muted/50">
            <button
              onClick={() => setTheme("light")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold transition-all focus-visible:outline-none cursor-pointer",
                theme === "light"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Light Mode"
            >
              <Sun className="size-3.5" />
              <span>Light</span>
            </button>
            <button
              onClick={() => setTheme("dark")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold transition-all focus-visible:outline-none cursor-pointer",
                theme === "dark"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Dark Mode"
            >
              <Moon className="size-3.5" />
              <span>Dark</span>
            </button>
            <button
              onClick={() => setTheme("system")}
              className={cn(
                "flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold transition-all focus-visible:outline-none cursor-pointer",
                theme === "system"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="System Preference"
            >
              <Monitor className="size-3.5" />
              <span>Sys</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-semibold">
            <BarChart3 className="size-4 shrink-0" />
            <span>Analytics-ready builder</span>
          </div>
        </div>
      )}
    </aside>
  );
}
