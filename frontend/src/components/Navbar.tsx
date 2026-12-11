import { Link, useLocation, useNavigate } from "react-router-dom";
import { Cloud, FolderKanban, Share2, Settings, LogOut, Sparkles, Cpu } from "lucide-react";
import { useAppStore } from "../store/authStore";
import { formatBytes } from "../lib/device";

export function Navbar() {
  const { user, logout, chatOpen, setChatOpen, reduced3D, setReduced3D } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();

  const quotaPct = user
    ? Math.min(100, Math.round((user.storage_used_bytes / Math.max(1, user.storage_quota_bytes)) * 100))
    : 0;

  const navItems = [
    { to: "/dashboard", label: "Vault", icon: FolderKanban },
    { to: "/shared", label: "Shared", icon: Share2 },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 group">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00f5ff]/30 to-[#ff00e5]/30 border border-[#00f5ff]/50 shadow-neon-cyan">
            <Cloud className="h-5 w-5 text-[#00f5ff] group-hover:scale-110 transition-transform" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-[#00f5ff] via-violet-300 to-[#ff00e5] bg-clip-text text-transparent">
              SelfCloud AI
            </span>
            <span className="hidden sm:block text-[10px] font-mono uppercase tracking-widest text-cyan-300/60 -mt-1">
              Neural Personal Vault
            </span>
          </div>
        </Link>

        {user && (
          <nav className="flex items-center gap-1 sm:gap-2">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                    active
                      ? "bg-[#00f5ff]/15 text-[#00f5ff] border border-[#00f5ff]/40 shadow-neon-cyan"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden md:inline">{label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
          {user && (
            <>
              <div className="hidden lg:flex flex-col w-32">
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>{formatBytes(user.storage_used_bytes)}</span>
                  <span>{quotaPct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00f5ff] via-[#8b5cf6] to-[#ff00e5]"
                    style={{ width: `${Math.max(quotaPct, 2)}%` }}
                  />
                </div>
              </div>

              <button
                onClick={() => setReduced3D(!reduced3D)}
                title={reduced3D ? "3D Lite Mode (Click to enable full 3D)" : "Full 3D Mode (Click for lightweight mode)"}
                className={`hidden sm:flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-mono border transition-all ${
                  reduced3D
                    ? "border-slate-700 text-slate-400 hover:text-white"
                    : "border-violet-500/50 bg-violet-500/15 text-violet-300 shadow-neon-violet"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>{reduced3D ? "2D Lite" : "3D FX"}</span>
              </button>

              <button
                onClick={() => setChatOpen(!chatOpen)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium bg-gradient-to-r from-[#00f5ff]/20 to-[#ff00e5]/20 border border-[#ff00e5]/50 text-white hover:shadow-neon-magenta transition-all"
              >
                <Sparkles className="h-4 w-4 text-[#ff00e5]" />
                <span className="hidden sm:inline">AI Chat</span>
              </button>

              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                title="Sign Out"
                className="rounded-lg p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
