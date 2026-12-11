import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bot,
  Cpu,
  FolderKanban,
  Globe,
  LogOut,
  Menu,
  Search,
  Settings,
  Share2,
  X,
} from "lucide-react";
import { formatBytes } from "../lib/device";
import { cn } from "../lib/motion";
import { useAppStore } from "../store/authStore";
import { AIChatPanel } from "./AIChatWidget";
import { Logo } from "./ui";

const NAV_LINKS = [
  { to: "/dashboard", label: "Vault", code: "01", icon: FolderKanban },
  { to: "/chat", label: "AI Agent", code: "02", icon: Bot },
  { to: "/shared", label: "Shared Links", code: "03", icon: Share2 },
  { to: "/settings", label: "Settings", code: "04", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    logout,
    chatOpen,
    setChatOpen,
    reduced3D,
    setReduced3D,
    searchQuery,
    setSearchQuery,
  } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const quotaPct = user
    ? Math.min(100, Math.round((user.storage_used_bytes / Math.max(1, user.storage_quota_bytes)) * 100))
    : 0;

  const isChatRoute = location.pathname === "/chat";

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (location.pathname !== "/dashboard") {
      navigate("/dashboard");
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-1.5">
          <Logo to="/dashboard" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-fog-400 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="eyebrow mt-7 px-2.5 text-fog-500">WORKSPACE</p>
        <nav className="mt-2.5 space-y-1" aria-label="Workspace">
          {NAV_LINKS.map(({ to, label, code, icon: Icon }) => {
            const active = location.pathname === to || (to === "/dashboard" && location.pathname.startsWith("/files/"));
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between rounded-btn px-3 py-2.5 text-sm transition-all",
                  active
                    ? "border border-mint-500/35 bg-mint-500/12 text-mint-50 font-medium"
                    : "border border-transparent text-fog-300 hover:bg-ink-600/70 hover:text-mint-50"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={cn("h-4 w-4", active ? "text-mint-500" : "text-fog-400")} />
                  <span>{label}</span>
                </span>
                <span className="font-mono text-[10px] text-fog-500">{code}</span>
              </Link>
            );
          })}
        </nav>

        <p className="eyebrow mt-7 px-2.5 text-fog-500">PUBLIC</p>
        <div className="mt-2 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-btn px-3 py-2 text-sm text-fog-300 transition-colors hover:bg-ink-600/70 hover:text-mint-50"
          >
            <Globe className="h-4 w-4 text-fog-400" />
            <span>Marketing Site</span>
          </Link>
        </div>
      </div>

      {/* Bottom Storage Card + Logout */}
      {user && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-ink-800/90 p-3.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-fog-300">QUOTA</span>
              <span className="text-mint-200">{quotaPct}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-950">
              <div
                className="h-full rounded-full bg-mint-500 transition-all"
                style={{ width: `${Math.max(quotaPct, 2)}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] text-fog-400">
              {formatBytes(user.storage_used_bytes)} / {formatBytes(user.storage_quota_bytes)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="flex w-full items-center justify-between rounded-btn border border-line px-3 py-2 text-xs font-mono uppercase text-fog-300 transition-colors hover:border-alert/40 hover:bg-alert/10 hover:text-alert"
          >
            <span>Sign out</span>
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ink-700 text-mint-50">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-line bg-ink-900 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-line bg-ink-900">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-ink-900/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-btn border border-line p-2 text-mint-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fog-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search vault files..."
                aria-label="Search vault files"
                className="w-full rounded-full border border-line bg-ink-800/90 py-2 pl-9 pr-4 text-sm text-mint-50 placeholder:text-fog-500 focus:border-mint-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Compact storage meter on desktop top bar */}
            {user && (
              <div className="hidden xl:flex items-center gap-2.5 rounded-full border border-line bg-ink-800/80 px-3 py-1.5 font-mono text-[11px] text-fog-300">
                <span>{formatBytes(user.storage_used_bytes)}</span>
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-950">
                  <div className="h-full bg-mint-500" style={{ width: `${Math.max(quotaPct, 3)}%` }} />
                </div>
                <span className="text-mint-200">{quotaPct}%</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setReduced3D(!reduced3D)}
              title={reduced3D ? "Switch to 3D mode" : "Switch to lightweight 2D mode"}
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors",
                reduced3D
                  ? "border-line text-fog-400 hover:text-mint-50"
                  : "border-mint-500/40 bg-mint-500/10 text-mint-200"
              )}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>{reduced3D ? "2D LITE" : "3D WEBGL"}</span>
            </button>

            {!isChatRoute && (
              <button
                type="button"
                onClick={() => setChatOpen(!chatOpen)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
                  chatOpen
                    ? "border-mint-500 bg-mint-500 text-ink-500"
                    : "border-mint-500/40 bg-mint-500/10 text-mint-100 hover:border-mint-500"
                )}
              >
                <Bot className="h-3.5 w-3.5" />
                <span>AI Agent</span>
              </button>
            )}

            {user && (
              <Link
                to="/settings"
                className="flex items-center gap-2 rounded-full border border-line bg-ink-600/80 py-1 pl-1.5 pr-3 text-xs text-mint-100 transition-colors hover:border-mint-500/40"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mint-500/20 font-mono text-[11px] font-semibold text-mint-500">
                  {user.username.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden md:inline max-w-[100px] truncate">{user.username}</span>
              </Link>
            )}
          </div>
        </header>

        {/* Content + Docked AI Chat */}
        <div className="flex min-h-[calc(100vh-4rem)] flex-1">
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
          {!isChatRoute && <AIChatPanel mode="docked" />}
        </div>
      </div>
    </div>
  );
}
