"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ClipboardEdit,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";

interface AppShellProps {
  user: SessionUser;
  activeYearLabel?: string;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin TU",
  WALI_KELAS: "Wali Kelas",
  GURU_MAPEL: "Guru Mapel",
};

export function AppShell({ user, activeYearLabel, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    {
      href: "/",
      label: "Beranda",
      icon: LayoutDashboard,
      roles: ["ADMIN", "WALI_KELAS", "GURU_MAPEL"],
    },
    {
      href: "/students",
      label: "Data Santri",
      icon: GraduationCap,
      roles: ["ADMIN", "WALI_KELAS"],
    },
    {
      href: "/grades",
      label: "Input Nilai",
      icon: ClipboardEdit,
      roles: ["ADMIN", "WALI_KELAS", "GURU_MAPEL"],
    },
    {
      href: "/reports",
      label: "Leger & Cetak Rapor",
      icon: FileSpreadsheet,
      roles: ["ADMIN", "WALI_KELAS", "GURU_MAPEL"],
    },
    {
      href: "/classes",
      label: "Kelas & Wali Kelas",
      icon: BookOpen,
      roles: ["ADMIN"],
    },
    {
      href: "/users",
      label: "Akun Guru & Staf",
      icon: Users,
      roles: ["ADMIN"],
    },
    {
      href: "/settings",
      label: "Pengaturan",
      icon: Settings,
      roles: ["ADMIN"],
    },
  ].filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-slate-800 select-none">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          <img
            src="/images/logo-pondok.png"
            alt="Logo Pondok"
            className="w-9 h-9 object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="font-bold text-sm text-slate-900 leading-tight truncate">
              E-Rapor Al Mustaqim
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Pondok Pesantren
            </p>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Semester */}
      {activeYearLabel && (
        <div className="mx-3 mt-3 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-[11px] font-medium text-slate-500">
            Semester Aktif
          </p>
          <p
            className="font-arabic text-sm text-slate-900 font-bold mt-0.5 leading-snug"
            dir="rtl"
          >
            {activeYearLabel}
          </p>
        </div>
      )}

      {/* Clean Single-Line Navigation */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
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
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                active
                  ? "bg-emerald-50 text-emerald-800 font-semibold"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? "text-emerald-700" : "text-slate-400"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-200">
        <div className="px-2 py-1.5 mb-2">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {user.fullName}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {ROLE_LABELS[user.role] ?? user.role}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-medium text-slate-600 transition-colors duration-150"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Mobile Top Header */}
      <header className="no-print lg:hidden h-14 px-4 bg-white text-slate-900 flex items-center justify-between sticky top-0 z-30 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 -ml-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <img
            src="/images/logo-pondok.png"
            alt="Logo"
            className="w-7 h-7 object-contain"
          />
          <span className="font-bold text-sm">E-Rapor Al Mustaqim</span>
        </div>
        <span className="text-xs text-slate-500">
          {ROLE_LABELS[user.role]}
        </span>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-50 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-60 shrink-0 sticky top-0 h-screen border-r border-slate-200">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8 max-w-[1360px] w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
