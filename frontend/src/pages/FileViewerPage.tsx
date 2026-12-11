import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bot, Download, History, RefreshCw, Share2 } from "lucide-react";
import { api } from "../lib/api";
import { formatBytes } from "../lib/device";
import { useAppStore } from "../store/authStore";
import { ShareModal } from "../components/ShareModal";
import { Badge, Button, Card, statusTone } from "../components/ui";
import type { FileDetail } from "../types";

export function FileViewerPage() {
  const { fileId } = useParams<{ fileId: string }>();
  const navigate = useNavigate();
  const openChatWithPrompt = useAppStore((s) => s.openChatWithPrompt);

  const [detail, setDetail] = useState<FileDetail | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!fileId) return;
    let activeUrl: string | null = null;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const meta = await api.getFileDetail(fileId);
        setDetail(meta);

        const blob = await api.fetchFileBlob(fileId, undefined, true);
        const isText =
          meta.mime_type.startsWith("text/") ||
          meta.mime_type.includes("json") ||
          meta.mime_type.includes("xml") ||
          /\.(txt|md|py|js|ts|tsx|jsx|json|csv|yaml|yml|sql|html|css)$/i.test(meta.name);

        if (isText) {
          setTextContent(await blob.text());
        } else {
          activeUrl = URL.createObjectURL(blob);
          setBlobUrl(activeUrl);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load file");
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [fileId]);

  const handleDownload = async (version?: number) => {
    if (!detail) return;
    const blob = await api.fetchFileBlob(detail.id, version, false);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = version ? `v${version}_${detail.name}` : detail.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl py-20 text-center font-mono text-xs text-mint-200">
        Loading object inspection view...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-2xl py-20 text-center">
        <p className="font-mono text-sm text-alert">{error || "File not found"}</p>
        <Button onClick={() => navigate("/dashboard")} variant="secondary" className="mt-5">
          Return to Vault
        </Button>
      </div>
    );
  }

  const isPdf = detail.mime_type.includes("pdf") || detail.name.toLowerCase().endsWith(".pdf");
  const isImage = detail.mime_type.startsWith("image/");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            aria-label="Back to Vault"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-ink-800 text-fog-300 transition-colors hover:border-mint-500/50 hover:text-mint-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-light text-mint-50">{detail.name}</h1>
              <Badge tone={statusTone(detail.index_status)} dot>
                {detail.index_status}
              </Badge>
            </div>
            <p className="mt-1 font-mono text-xs text-fog-400">
              {detail.mime_type} · {formatBytes(detail.size_bytes)} · version {detail.current_version}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            icon={<Bot />}
            onClick={() => openChatWithPrompt(`Summarize the key points of ${detail.name}`, detail.id)}
          >
            AI Summarize
          </Button>
          <Button variant="secondary" size="sm" icon={<Share2 />} onClick={() => setShareOpen(true)}>
            Share
          </Button>
          <Button size="sm" icon={<Download />} onClick={() => void handleDownload()}>
            Download
          </Button>
        </div>
      </div>

      {/* Preview + Versions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card padded={false} className="overflow-hidden lg:col-span-8">
          <div className="flex items-center justify-between border-b border-line bg-ink-950/70 px-5 py-3 font-mono text-[11px] text-fog-400">
            <span>OBJECT.PREVIEW</span>
            <span>{detail.mime_type}</span>
          </div>
          <div className="min-h-[480px] p-4">
            {isPdf && blobUrl ? (
              <iframe src={blobUrl} title={detail.name} className="h-[620px] w-full rounded-xl bg-white" />
            ) : isImage && blobUrl ? (
              <div className="flex h-full items-center justify-center rounded-xl bg-ink-950 p-4">
                <img src={blobUrl} alt={detail.name} className="max-h-[600px] rounded-lg object-contain" />
              </div>
            ) : textContent !== null ? (
              <pre className="max-h-[620px] overflow-auto rounded-xl border border-line bg-ink-950 p-5 font-mono text-xs leading-relaxed text-mint-100/90">
                {textContent}
              </pre>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="text-sm text-fog-300">Inline binary preview is not available for this MIME type.</p>
                {detail.extracted_text_preview && (
                  <div className="mt-6 w-full text-left">
                    <p className="eyebrow mb-2">EXTRACTED RAG TEXT</p>
                    <pre className="max-h-72 overflow-auto rounded-xl border border-line bg-ink-950 p-4 font-mono text-xs text-fog-300 whitespace-pre-wrap">
                      {detail.extracted_text_preview}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-medium text-mint-50">
                <History className="h-4 w-4 text-mint-500" />
                Version Lineage ({detail.versions.length})
              </h2>
              <button
                type="button"
                onClick={async () => {
                  await api.reindexFile(detail.id);
                  const refreshed = await api.getFileDetail(detail.id);
                  setDetail(refreshed);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 font-mono text-[10.5px] text-mint-200 transition-colors hover:border-mint-500/50"
              >
                <RefreshCw className="h-3 w-3" />
                Re-index
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {detail.versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-btn border border-line bg-ink-950/60 p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-mint-50">
                        v{v.version_number}
                      </span>
                      {v.version_number === detail.current_version && <Badge tone="mint">LATEST</Badge>}
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-fog-400">
                      {formatBytes(v.size_bytes)} · {new Date(v.created_at).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownload(v.version_number)}
                    className="rounded-lg p-1.5 text-fog-300 hover:bg-ink-600 hover:text-mint-500"
                    title={`Download v${v.version_number}`}
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <ShareModal file={shareOpen ? detail : null} onClose={() => setShareOpen(false)} />
    </div>
  );
}
