import { useEffect, useState } from "react";
import { CheckCircle2, Cpu, HardDrive, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import { formatBytes } from "../lib/device";
import { useAppStore } from "../store/authStore";
import { Badge, Button, Card } from "../components/ui";
import type { HealthInfo } from "../types";

export function SettingsPage() {
  const { user, refreshProfile, reduced3D, setReduced3D } = useAppStore();
  const [username, setUsername] = useState(user?.username || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthInfo | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => {});
  }, []);

  if (!user) return null;

  const pct = Math.min(
    100,
    Math.round((user.storage_used_bytes / Math.max(1, user.storage_quota_bytes)) * 100)
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    try {
      await api.updateProfile({
        username: username.trim() || undefined,
        current_password: currentPassword || undefined,
        new_password: newPassword || undefined,
      });
      await refreshProfile();
      setCurrentPassword("");
      setNewPassword("");
      setSavedMsg("Profile settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update settings");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="eyebrow">SYSTEM // PREFERENCES</p>
        <h1 className="mt-2 font-display text-display-md font-light text-mint-50">Vault Settings</h1>
      </div>

      {/* Storage Quota */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-medium text-mint-50">
            <HardDrive className="h-4 w-4 text-mint-500" />
            Storage Quota Allocation
          </h2>
          <span className="font-mono text-xs text-mint-200">
            {formatBytes(user.storage_used_bytes)} / {formatBytes(user.storage_quota_bytes)} ({pct}%)
          </span>
        </div>
        <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-ink-950 border border-line">
          <div
            className="h-full rounded-full bg-mint-500 shadow-glow-sm transition-all"
            style={{ width: `${Math.max(pct, 2)}%` }}
          />
        </div>
      </Card>

      {/* Graphics & Stack Telemetry */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <h2 className="flex items-center gap-2 text-base font-medium text-mint-50">
              <Cpu className="h-4 w-4 text-mint-500" />
              3D / WebGL Renderer
            </h2>
            <p className="mt-2 text-sm text-fog-300">
              Automatically falls back to lightweight 2D mode on mobile, low-core devices, or reduced-motion
              systems.
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between">
            <Badge tone={reduced3D ? "neutral" : "mint"} dot>
              {reduced3D ? "2D LITE MODE" : "FULL 3D WEBGL"}
            </Badge>
            <Button variant="secondary" size="sm" onClick={() => setReduced3D(!reduced3D)}>
              Toggle Mode
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-base font-medium text-mint-50">
            <ShieldCheck className="h-4 w-4 text-mint-500" />
            Runtime Telemetry
          </h2>
          {health ? (
            <dl className="mt-4 space-y-2.5 font-mono text-xs">
              <div className="flex justify-between border-b border-line pb-2">
                <dt className="text-fog-400">DATABASE</dt>
                <dd className="text-mint-200">{health.database}</dd>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <dt className="text-fog-400">STORAGE</dt>
                <dd className="text-mint-200">{health.storage_backend}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-fog-400">LLM ENGINE</dt>
                <dd className="text-mint-500">{health.llm_provider}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 font-mono text-xs text-fog-400">Querying /api/health...</p>
          )}
        </Card>
      </div>

      {/* Account Form */}
      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <h2 className="text-base font-medium text-mint-50">Account Identity</h2>

          <div>
            <label className="eyebrow block text-fog-400">Email (read-only)</label>
            <input disabled value={user.email} className="input mt-1.5 opacity-60" />
          </div>

          <div>
            <label className="eyebrow block text-fog-300">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input mt-1.5"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="eyebrow block text-fog-300">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Required to change password"
                className="input mt-1.5"
              />
            </div>
            <div>
              <label className="eyebrow block text-fog-300">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="input mt-1.5"
              />
            </div>
          </div>

          {error && <p className="font-mono text-xs text-alert">{error}</p>}
          {savedMsg && (
            <p className="inline-flex items-center gap-1.5 font-mono text-xs text-mint-500">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </p>
          )}

          <div className="pt-2">
            <Button type="submit" arrow>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
