import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Check, Clock, Copy, Download, Link2, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { formatBytes } from "../lib/device";
import { Badge, Button, Card, EmptyState, LinkButton, Logo } from "../components/ui";
import type { PublicShareInfo, ShareLinkItem } from "../types";

export function SharedFilesPage() {
  const navigate = useNavigate();
  const [links, setLinks] = useState<ShareLinkItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setLinks(await api.listShares());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const copyLink = async (link: ShareLinkItem) => {
    await navigator.clipboard.writeText(`${window.location.origin}/s/${link.token}`);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const revoke = async (id: string) => {
    await api.revokeShare(id);
    void load();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="eyebrow">EXTERNAL ACCESS // TOKENS</p>
        <h1 className="mt-2 font-display text-display-md font-light text-mint-50">Shared Links</h1>
        <p className="mt-1.5 text-sm text-fog-300">
          Monitor active expiring links, download counters, and revoke public access instantaneously.
        </p>
      </div>

      {loading ? (
        <p className="font-mono text-xs text-mint-200">Loading active tokens...</p>
      ) : links.length === 0 ? (
        <EmptyState
          title="No active share links"
          description="Open your Vault and click Share on any file to generate a time-limited public URL."
          actionLabel="Go to Vault"
          onAction={() => navigate("/dashboard")}
        />
      ) : (
        <div className="space-y-3">
          {links.map((link) => (
            <Card
              key={link.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link2 className="h-4 w-4 text-mint-500" />
                  <p className="truncate font-medium text-mint-50">{link.file_name || link.file_id}</p>
                  <Badge tone={link.is_active ? "mint" : "alert"} dot>
                    {link.is_active ? "ACTIVE" : "EXPIRED"}
                  </Badge>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-4 font-mono text-xs text-fog-400">
                  <span>{formatBytes(link.size_bytes || 0)}</span>
                  <span>
                    Downloads: {link.download_count}
                    {link.max_downloads ? ` / ${link.max_downloads}` : ""}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {link.expires_at ? `Expires ${new Date(link.expires_at).toLocaleString()}` : "No expiry"}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void copyLink(link)}
                  icon={copiedId === link.id ? <Check /> : <Copy />}
                >
                  {copiedId === link.id ? "Copied" : "Copy URL"}
                </Button>
                <button
                  type="button"
                  onClick={() => void revoke(link.id)}
                  title="Revoke link"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-alert/35 bg-alert/10 text-alert transition-colors hover:bg-alert/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function PublicSharePage() {
  const { token } = useParams<{ token: string }>();
  const [info, setInfo] = useState<PublicShareInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .getPublicShare(token)
      .then(setInfo)
      .catch((err) => setError(err instanceof Error ? err.message : "Share link unavailable"));
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink-800 px-5 py-12 grid-texture">
      <div className="mb-8">
        <Logo />
      </div>
      <Card className="w-full max-w-md p-8 text-center">
        <Badge tone="mint" dot>
          SHARED VAULT OBJECT
        </Badge>
        {error ? (
          <p className="mt-5 font-mono text-sm text-alert">{error}</p>
        ) : !info ? (
          <p className="mt-5 font-mono text-xs text-fog-400">Verifying cryptographic token...</p>
        ) : (
          <>
            <h1 className="mt-4 break-all font-display text-2xl font-light text-mint-50">
              {info.file_name}
            </h1>
            <p className="mt-2 font-mono text-xs text-fog-300">
              {info.mime_type} · {formatBytes(info.size_bytes)}
            </p>
            {info.expires_at && (
              <p className="mt-2 font-mono text-[11px] text-fog-400">
                Expires {new Date(info.expires_at).toLocaleString()}
              </p>
            )}
            <LinkButton
              to={api.publicDownloadUrl(info.token, false)}
              external
              size="lg"
              icon={<Download />}
              className="mt-7 w-full"
            >
              Download File
            </LinkButton>
          </>
        )}
      </Card>
    </div>
  );
}
