"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import type { SessionPayload } from "@/lib/auth";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/circulation", label: "Circulation", icon: ArrowLeftRight },
  { href: "/audit", label: "Shelf Audit", icon: ClipboardCheck },
  { href: "/catalog", label: "Catalog", icon: BookOpen },
  { href: "/members", label: "Members", icon: Users },
  { href: "/users", label: "Staff & Users", icon: UserCog, adminOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionPayload;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user.role === "admin"
  );

  async function handleLogout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFFFF] text-[#09090B] md:flex-row dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#E4E4E7] bg-[#F4F4F5] md:flex dark:border-[#27272A] dark:bg-[#18181B]">
        <div className="flex h-14 items-center justify-between border-b border-[#E4E4E7] px-4 dark:border-[#27272A]">
          <Link href="/" className="text-sm font-semibold tracking-tight">
            RFID Library
          </Link>
          <span className="rounded border border-[#E4E4E7] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[11px] uppercase dark:border-[#27272A] dark:bg-[#09090B]">
            {user.role}
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#09090B] text-[#FFFFFF] dark:bg-[#FAFAFA] dark:text-[#09090B]"
                    : "text-[#09090B]/75 hover:bg-[#E4E4E7]/70 hover:text-[#09090B] dark:text-[#FAFAFA]/75 dark:hover:bg-[#27272A] dark:hover:text-[#FAFAFA]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E4E4E7] p-3 dark:border-[#27272A]">
          <div className="mb-3 px-2">
            <p className="truncate text-xs font-medium">{user.name}</p>
            <p className="truncate text-xs text-[#09090B]/60 dark:text-[#FAFAFA]/60">
              {user.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium hover:bg-[#E4E4E7]/50 dark:border-[#27272A] dark:bg-[#09090B] dark:hover:bg-[#27272A]"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium hover:bg-[#E4E4E7]/50 dark:border-[#27272A] dark:bg-[#09090B] dark:hover:bg-[#27272A]"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="flex h-14 items-center justify-between border-b border-[#E4E4E7] bg-[#F4F4F5] px-4 md:hidden dark:border-[#27272A] dark:bg-[#18181B]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-1.5 dark:border-[#27272A] dark:bg-[#09090B]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link href="/" className="text-sm font-semibold">
            RFID Library
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded border border-[#E4E4E7] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[11px] uppercase dark:border-[#27272A] dark:bg-[#09090B]">
            {user.role}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-1.5 dark:border-[#27272A] dark:bg-[#09090B]"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-b border-[#E4E4E7] bg-[#F4F4F5] p-3 md:hidden dark:border-[#27272A] dark:bg-[#18181B]">
          <nav className="space-y-1">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#09090B] text-[#FFFFFF] dark:bg-[#FAFAFA] dark:text-[#09090B]"
                      : "hover:bg-[#E4E4E7]/70 dark:hover:bg-[#27272A]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-[#E4E4E7] pt-3 dark:border-[#27272A]">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">{user.name}</p>
              <p className="truncate text-xs text-[#09090B]/60 dark:text-[#FAFAFA]/60">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium dark:border-[#27272A] dark:bg-[#09090B]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
