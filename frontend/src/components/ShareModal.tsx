import { useState } from "react";
import { Check, Copy, Link2, X } from "lucide-react";
import { api } from "../lib/api";
import type { FileItem, ShareLinkItem } from "../types";
import { Button } from "./ui";

interface ShareModalProps {
  file: FileItem | null;
  onClose: () => void;
}

export function ShareModal({ file, onClose }: ShareModalProps) {
  const [hours, setHours] = useState(24);
  const [maxDownloads, setMaxDownloads] = useState<string>("");
  const [created, setCreated] = useState<ShareLinkItem | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!file) return null;

  const shareUrl = created ? `${window.location.origin}/s/${created.token}` : "";

  const handleCreate = async () => {
    setLoading(true);
    setError(null);
    try {
      const link = await api.createShare(
        file.id,
        hours,
        maxDownloads ? parseInt(maxDownloads, 10) : null
      );
      setCreated(link);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create share link");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="surface w-full max-w-md rounded-card p-6 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-ink-800 text-mint-500">
              <Link2 className="h-4 w-4" />
            </span>
            <h3 id="share-modal-title" className="text-lg font-medium text-mint-50">
              Create Expiring Share Link
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreated(null);
              onClose();
            }}
            className="rounded-lg p-1.5 text-fog-400 hover:text-mint-50"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 truncate rounded-btn border border-line bg-ink-950/70 px-3 py-2 font-mono text-xs text-mint-200">
          {file.name}
        </p>

        {!created ? (
          <div className="mt-5 space-y-4">
            <div>
              <label className="eyebrow block text-fog-300">Expiration window</label>
              <select
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="input mt-1.5"
              >
                <option value={1}>1 hour</option>
                <option value={24}>24 hours</option>
                <option value={72}>3 days</option>
                <option value={168}>7 days</option>
                <option value={720}>30 days</option>
              </select>
            </div>
            <div>
              <label className="eyebrow block text-fog-300">Max downloads (optional)</label>
              <input
                type="number"
                min={1}
                placeholder="Unlimited"
                value={maxDownloads}
                onChange={(e) => setMaxDownloads(e.target.value)}
                className="input mt-1.5"
              />
            </div>

            {error && <p className="font-mono text-xs text-alert">{error}</p>}

            <Button onClick={handleCreate} disabled={loading} className="w-full" arrow>
              {loading ? "Generating Token..." : "Generate Share Link"}
            </Button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-2 rounded-btn border border-mint-500/35 bg-ink-950 p-2">
              <input
                readOnly
                value={shareUrl}
                className="flex-1 bg-transparent px-2 font-mono text-xs text-mint-100 focus:outline-none"
              />
              <Button size="sm" onClick={handleCopy} icon={copied ? <Check /> : <Copy />}>
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="font-mono text-xs text-fog-400">
              Expires: {created.expires_at ? new Date(created.expires_at).toLocaleString() : "Never"}
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setCreated(null);
                onClose();
              }}
              className="w-full"
            >
              Done
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
