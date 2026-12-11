import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  ChevronRight,
  Database,
  Files,
  FolderPlus,
  HardDrive,
  Home,
  LayoutGrid,
  List,
  RefreshCw,
  Share2,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";
import { formatBytes } from "../lib/device";
import { cn } from "../lib/motion";
import { useAppStore } from "../store/authStore";
import { FileListGrid } from "../components/FileListGrid";
import { UploadDropzone, type UploadDropzoneHandle } from "../components/UploadDropzone";
import { ShareModal } from "../components/ShareModal";
import { Badge, Button, Card } from "../components/ui";
import type { FileItem, FolderItem } from "../types";

const Explorer3D = lazy(() =>
  import("../components/Explorer3D").then((m) => ({ default: m.Explorer3D }))
);

const FOLDER_COLORS = ["#5eff88", "#98feb8", "#38bdf8", "#fbbf24", "#f472b6"];

export function DashboardPage() {
  const { user, viewMode, setViewMode, reduced3D, refreshProfile, searchQuery, setSearchQuery } =
    useAppStore();
  const navigate = useNavigate();
  const uploadRef = useRef<UploadDropzoneHandle>(null);

  const [breadcrumbs, setBreadcrumbs] = useState<{ id: string | null; name: string }[]>([
    { id: null, name: "Root Vault" },
  ]);
  const currentFolderId = breadcrumbs[breadcrumbs.length - 1].id;

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [shareCount, setShareCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_COLORS[0]);
  const [shareTarget, setShareTarget] = useState<FileItem | null>(null);

  const loadVault = useCallback(async () => {
    setLoading(true);
    try {
      const [flds, fls, shares] = await Promise.all([
        searchQuery.trim() ? Promise.resolve([]) : api.listFolders(currentFolderId),
        api.listFiles(currentFolderId, searchQuery.trim() || undefined),
        api.listShares().catch(() => []),
      ]);
      setFolders(flds);
      setFiles(fls);
      setShareCount(shares.filter((s) => s.is_active).length);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [currentFolderId, searchQuery]);

  useEffect(() => {
    void loadVault();
  }, [loadVault]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await api.createFolder(newFolderName.trim(), currentFolderId, newFolderColor);
    setNewFolderName("");
    setShowNewFolder(false);
    void loadVault();
  };

  const handleOpenFolder = (folder: FolderItem) => {
    setSearchQuery("");
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const handleDeleteFolder = async (folder: FolderItem) => {
    if (!confirm(`Delete folder "${folder.name}" and its contents?`)) return;
    await api.deleteFolder(folder.id);
    void loadVault();
    void refreshProfile();
  };

  const handleDownloadFile = async (file: FileItem) => {
    const blob = await api.fetchFileBlob(file.id, undefined, false);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRenameFile = async (file: FileItem) => {
    const next = prompt("Rename file:", file.name);
    if (!next || next.trim() === file.name) return;
    await api.renameFile(file.id, next.trim());
    void loadVault();
  };

  const handleDeleteFile = async (file: FileItem) => {
    if (!confirm(`Delete "${file.name}"?`)) return;
    await api.deleteFile(file.id);
    void loadVault();
    void refreshProfile();
  };

  const indexedCount = files.filter((f) => f.index_status === "indexed").length;

  const stats = [
    {
      label: "OBJECTS IN VIEW",
      value: String(files.length),
      sub: `${folders.length} directories`,
      icon: Files,
    },
    {
      label: "STORAGE USED",
      value: formatBytes(user?.storage_used_bytes || 0),
      sub: `of ${formatBytes(user?.storage_quota_bytes || 0)}`,
      icon: HardDrive,
    },
    {
      label: "RAG INDEXED",
      value: String(indexedCount),
      sub: files.length ? `${Math.round((indexedCount / files.length) * 100)}% vector-ready` : "ready",
      icon: Sparkles,
      accent: true,
    },
    {
      label: "ACTIVE SHARES",
      value: String(shareCount),
      sub: "expiring links",
      icon: Share2,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header + Breadcrumbs (strictly non-editable buttons) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">PRIVATE STORAGE // EXPLORER</p>
          <nav
            aria-label="Folder breadcrumb"
            className="mt-2 flex flex-wrap items-center gap-1.5 select-none caret-transparent"
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <div key={crumb.id ?? "root"} className="flex items-center gap-1.5">
                  {idx > 0 && <ChevronRight className="h-4 w-4 text-fog-500" aria-hidden />}
                  <button
                    type="button"
                    onClick={() => setBreadcrumbs(breadcrumbs.slice(0, idx + 1))}
                    aria-current={isLast ? "location" : undefined}
                    className={cn(
                      "inline-flex select-none caret-transparent items-center gap-1.5 rounded-full px-3 py-1 text-sm transition-colors",
                      isLast
                        ? "border border-mint-500/35 bg-mint-500/10 font-medium text-mint-50"
                        : "text-fog-300 hover:bg-ink-600 hover:text-mint-50"
                    )}
                  >
                    {idx === 0 && <Home className="h-3.5 w-3.5 text-mint-500" />}
                    <span>{crumb.name}</span>
                  </button>
                </div>
              );
            })}
            {searchQuery.trim() && (
              <Badge tone="mint" dot>
                filter: {searchQuery.trim()}
              </Badge>
            )}
          </nav>
        </div>

        {/* Actions & View Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<FolderPlus />}
            onClick={() => setShowNewFolder((v) => !v)}
          >
            New Folder
          </Button>

          <button
            type="button"
            onClick={() => void loadVault()}
            title="Refresh vault"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-ink-800 text-fog-300 transition-colors hover:border-mint-500/50 hover:text-mint-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          </button>

          <div
            role="tablist"
            aria-label="Explorer layout"
            className="flex items-center rounded-full border border-line bg-ink-900 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                viewMode === "grid" ? "bg-mint-500 text-ink-500" : "text-fog-300 hover:text-mint-50"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                viewMode === "list" ? "bg-mint-500 text-ink-500" : "text-fog-300 hover:text-mint-50"
              )}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            {!reduced3D && (
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "3d"}
                onClick={() => setViewMode("3d")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  viewMode === "3d" ? "bg-mint-500 text-ink-500" : "text-fog-300 hover:text-mint-50"
                )}
              >
                <Box className="h-3.5 w-3.5" />
                <span>3D</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-5">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-fog-400">{s.label}</span>
                <Icon className={cn("h-4 w-4", s.accent ? "text-mint-500" : "text-fog-400")} />
              </div>
              <p
                className={cn(
                  "mt-3 font-display text-3xl font-light tracking-tight",
                  s.accent ? "text-mint-500" : "text-mint-50"
                )}
              >
                {s.value}
              </p>
              <p className="mt-1 font-mono text-[11px] text-fog-400">{s.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* New Folder Inline Form */}
      {showNewFolder && (
        <form
          onSubmit={handleCreateFolder}
          className="surface flex flex-wrap items-center gap-3 rounded-card p-4"
        >
          <input
            type="text"
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Directory name (e.g. OS Notes, Audits)"
            className="input min-w-[220px] flex-1"
          />
          <div className="flex items-center gap-1.5">
            {FOLDER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Folder color ${c}`}
                onClick={() => setNewFolderColor(c)}
                className={cn(
                  "h-6 w-6 rounded-full border-2 transition-transform",
                  newFolderColor === c ? "scale-110 border-white" : "border-transparent"
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <Button type="submit" size="sm">
            Create Directory
          </Button>
        </form>
      )}

      {/* Drag & Drop Upload Zone */}
      <UploadDropzone
        ref={uploadRef}
        folderId={currentFolderId}
        onUploaded={() => {
          void loadVault();
          void refreshProfile();
        }}
      />

      {/* Explorer View */}
      {viewMode === "3d" && !reduced3D ? (
        <div className="space-y-5">
          {folders.length === 0 && files.length === 0 ? (
            <FileListGrid
              mode="grid"
              folders={folders}
              files={files}
              onOpenFolder={handleOpenFolder}
              onDeleteFolder={handleDeleteFolder}
              onOpenFile={(f) => navigate(`/files/${f.id}`)}
              onDownloadFile={handleDownloadFile}
              onShareFile={(f) => setShareTarget(f)}
              onRenameFile={handleRenameFile}
              onDeleteFile={handleDeleteFile}
              onUploadAction={() => uploadRef.current?.openPicker()}
            />
          ) : (
            <>
              <Suspense
                fallback={
                  <div className="flex h-[430px] items-center justify-center rounded-card border border-line bg-ink-950 font-mono text-xs text-fog-400">
                    <Database className="mr-2 h-4 w-4 animate-pulse text-mint-500" />
                    Booting WebGL topology...
                  </div>
                }
              >
                <Explorer3D
                  folders={folders}
                  files={files}
                  onOpenFolder={handleOpenFolder}
                  onOpenFile={(f) => navigate(`/files/${f.id}`)}
                />
              </Suspense>
              <FileListGrid
                mode="list"
                folders={folders}
                files={files}
                onOpenFolder={handleOpenFolder}
                onDeleteFolder={handleDeleteFolder}
                onOpenFile={(f) => navigate(`/files/${f.id}`)}
                onDownloadFile={handleDownloadFile}
                onShareFile={(f) => setShareTarget(f)}
                onRenameFile={handleRenameFile}
                onDeleteFile={handleDeleteFile}
                onUploadAction={() => uploadRef.current?.openPicker()}
              />
            </>
          )}
        </div>
      ) : (
        <FileListGrid
          mode={viewMode === "list" ? "list" : "grid"}
          folders={folders}
          files={files}
          onOpenFolder={handleOpenFolder}
          onDeleteFolder={handleDeleteFolder}
          onOpenFile={(f) => navigate(`/files/${f.id}`)}
          onDownloadFile={handleDownloadFile}
          onShareFile={(f) => setShareTarget(f)}
          onRenameFile={handleRenameFile}
          onDeleteFile={handleDeleteFile}
          onUploadAction={() => uploadRef.current?.openPicker()}
        />
      )}

      <ShareModal file={shareTarget} onClose={() => setShareTarget(null)} />
    </div>
  );
}
