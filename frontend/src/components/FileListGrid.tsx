import {
  Download,
  Edit3,
  Eye,
  File as FileIcon,
  FileCode,
  FileText,
  Folder,
  Image as ImageIcon,
  Share2,
  Trash2,
} from "lucide-react";
import { formatBytes } from "../lib/device";
import type { FileItem, FolderItem } from "../types";
import { Badge, Card, EmptyState, statusTone } from "./ui";

interface FileListGridProps {
  mode: "grid" | "list";
  folders: FolderItem[];
  files: FileItem[];
  onOpenFolder: (folder: FolderItem) => void;
  onDeleteFolder: (folder: FolderItem) => void;
  onOpenFile: (file: FileItem) => void;
  onDownloadFile: (file: FileItem) => void;
  onShareFile: (file: FileItem) => void;
  onRenameFile: (file: FileItem) => void;
  onDeleteFile: (file: FileItem) => void;
  onUploadAction?: () => void;
}

function getFileIcon(mime: string) {
  if (mime.startsWith("image/")) return <ImageIcon className="h-4 w-4 text-mint-500" />;
  if (mime.includes("pdf")) return <FileText className="h-4 w-4 text-mint-200" />;
  if (mime.includes("json") || mime.includes("javascript") || mime.includes("python"))
    return <FileCode className="h-4 w-4 text-mint-500" />;
  if (mime.startsWith("text/")) return <FileText className="h-4 w-4 text-mint-200" />;
  return <FileIcon className="h-4 w-4 text-fog-300" />;
}

export function FileListGrid({
  mode,
  folders,
  files,
  onOpenFolder,
  onDeleteFolder,
  onOpenFile,
  onDownloadFile,
  onShareFile,
  onRenameFile,
  onDeleteFile,
  onUploadAction,
}: FileListGridProps) {
  if (folders.length === 0 && files.length === 0) {
    return (
      <EmptyState
        title="This vault sector is empty"
        description="Drop PDFs, notes, code, or scanned images to store them with S3 durability and automatic vector indexing."
        actionLabel="Upload First File"
        onAction={onUploadAction}
      />
    );
  }

  if (mode === "list") {
    return (
      <Card padded={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-ink-950/70 font-mono text-[11px] uppercase tracking-wider text-fog-400">
              <tr>
                <th className="px-5 py-3.5">Object</th>
                <th className="px-4 py-3.5">Size</th>
                <th className="px-4 py-3.5">Rev</th>
                <th className="px-4 py-3.5">RAG Index</th>
                <th className="px-5 py-3.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {folders.map((folder) => (
                <tr key={folder.id} className="transition-colors hover:bg-mint-500/5">
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenFolder(folder)}
                      className="flex items-center gap-3 font-medium text-mint-50 hover:text-mint-500"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-ink-800">
                        <Folder className="h-4 w-4" style={{ color: folder.color || "#5eff88" }} />
                      </span>
                      <span>{folder.name}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-fog-400">DIR</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-fog-500">—</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-fog-500">—</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteFolder(folder)}
                      className="rounded-lg p-1.5 text-fog-400 transition-colors hover:bg-alert/15 hover:text-alert"
                      title="Delete folder"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {files.map((file) => (
                <tr key={file.id} className="transition-colors hover:bg-mint-500/5">
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenFile(file)}
                      className="flex items-center gap-3 font-medium text-mint-50 hover:text-mint-500"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-ink-800">
                        {getFileIcon(file.mime_type)}
                      </span>
                      <span className="max-w-xs truncate">{file.name}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-fog-300">{formatBytes(file.size_bytes)}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-mint-200">v{file.current_version}</td>
                  <td className="px-4 py-3.5">
                    <Badge tone={statusTone(file.index_status)} dot>
                      {file.index_status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenFile(file)}
                        title="Preview"
                        className="rounded-lg p-1.5 text-fog-300 hover:bg-ink-500 hover:text-mint-500"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadFile(file)}
                        title="Download"
                        className="rounded-lg p-1.5 text-fog-300 hover:bg-ink-500 hover:text-mint-500"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onShareFile(file)}
                        title="Share"
                        className="rounded-lg p-1.5 text-fog-300 hover:bg-ink-500 hover:text-mint-500"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRenameFile(file)}
                        title="Rename"
                        className="rounded-lg p-1.5 text-fog-300 hover:bg-ink-500 hover:text-mint-50"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFile(file)}
                        title="Delete"
                        className="rounded-lg p-1.5 text-fog-400 hover:bg-alert/15 hover:text-alert"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {folders.map((folder) => (
        <Card
          key={folder.id}
          interactive
          onClick={() => onOpenFolder(folder)}
          className="group flex cursor-pointer items-center justify-between p-5"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-ink-800">
              <Folder className="h-5 w-5" style={{ color: folder.color || "#5eff88" }} />
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-mint-50 transition-colors group-hover:text-mint-500">
                {folder.name}
              </p>
              <p className="font-mono text-[11px] uppercase text-fog-400">Directory</p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteFolder(folder);
            }}
            className="rounded-lg p-1.5 text-fog-500 opacity-0 transition-all hover:bg-alert/15 hover:text-alert group-hover:opacity-100"
            title="Delete folder"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}

      {files.map((file) => (
        <Card key={file.id} interactive className="group flex flex-col justify-between p-5">
          <div
            className="flex cursor-pointer items-start justify-between gap-3"
            onClick={() => onOpenFile(file)}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-ink-800">
                {getFileIcon(file.mime_type)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-mint-50 transition-colors group-hover:text-mint-500">
                  {file.name}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-fog-400">
                  {formatBytes(file.size_bytes)} · v{file.current_version}
                </p>
              </div>
            </div>
            <Badge tone={statusTone(file.index_status)} dot>
              {file.index_status}
            </Badge>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-line pt-3.5">
            <button
              type="button"
              onClick={() => onOpenFile(file)}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-mint-200 transition-colors hover:text-mint-500"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Inspect</span>
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onDownloadFile(file)}
                title="Download"
                className="rounded-lg p-1.5 text-fog-400 hover:bg-ink-500 hover:text-mint-500"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onShareFile(file)}
                title="Share"
                className="rounded-lg p-1.5 text-fog-400 hover:bg-ink-500 hover:text-mint-500"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRenameFile(file)}
                title="Rename"
                className="rounded-lg p-1.5 text-fog-400 hover:bg-ink-500 hover:text-mint-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteFile(file)}
                title="Delete"
                className="rounded-lg p-1.5 text-fog-400 hover:bg-alert/15 hover:text-alert"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
