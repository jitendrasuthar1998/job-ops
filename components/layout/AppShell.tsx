"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  FileText,
  Kanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareCode,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useJobOSStore } from "@/store/useJobOSStore";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Job Search CRM", icon: Kanban },
  { href: "/networking", label: "Networking CRM", icon: Users },
  { href: "/resumes", label: "Resume Hub", icon: FileText },
  { href: "/knowledge", label: "Knowledge Base", icon: BookOpen },
  { href: "/interviewer", label: "Mock Interviewer", icon: MessageSquareCode },
];

const PUBLIC_ROUTES = ["/login", "/signup"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  const user = useJobOSStore((s) => s.user);
  const hasBootstrapped = useJobOSStore((s) => s.hasBootstrapped);
  const bootstrap = useJobOSStore((s) => s.bootstrap);
  const logout = useJobOSStore((s) => s.logout);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!hasBootstrapped) {
      void bootstrap();
    }
  }, [hasBootstrapped, bootstrap]);

  useEffect(() => {
    if (hasBootstrapped && !user && !isPublicRoute) {
      router.replace("/login");
    }
  }, [hasBootstrapped, user, isPublicRoute, router]);

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (!hasBootstrapped || !user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-400" />
        <p className="text-sm text-slate-400">Loading your Job Search OS...</p>
      </div>
    );
  }

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-30 h-14 border-b border-slate-800 bg-slate-900/95 backdrop-blur px-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Briefcase className="h-4 w-4" />
          </div>
          <span className="font-semibold text-sm tracking-tight">
            Job Search OS
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/60 print:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 z-40 h-screen shrink-0 border-r border-slate-800 bg-slate-900 flex flex-col transition-all duration-200 print:hidden",
          collapsed ? "lg:w-16 w-64" : "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
              <div
                className={cn(
                  "h-16 border-b border-slate-800 flex items-center",
                  collapsed ? "lg:justify-center px-3 justify-between" : "px-4 justify-between"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  {!collapsed && (
                    <div className="min-w-0">
                      <div className="font-bold text-sm tracking-tight text-white truncate">
                        Job Search OS
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        Career Command Center
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCollapsed((v) => !v)}
                  title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  {collapsed ? (
                    <PanelLeftOpen className="h-4 w-4" />
                  ) : (
                    <PanelLeftClose className="h-4 w-4" />
                  )}
                </button>
              </div>

              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        collapsed && "lg:justify-center lg:px-2",
                        active
                          ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30"
                          : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                  );
                })}
              </nav>

              <div className="p-3 border-t border-slate-800">
                  <div
                    className={cn(
                      "rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 flex items-center gap-2",
                      collapsed ? "lg:justify-center" : "justify-between"
                    )}
                  >
                    {!collapsed && (
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-200 truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {user.email}
                        </p>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      title="Sign out"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </aside>

              {/* Main Content */}
              <main className="flex-1 min-w-0 pt-14 lg:pt-0 print:pt-0">
                {children}
              </main>
            </div>
            );
}

