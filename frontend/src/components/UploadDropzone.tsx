import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { CheckCircle2, UploadCloud } from "lucide-react";
import { api } from "../lib/api";
import { cn } from "../lib/motion";
import { ProgressRing } from "./ui";

export interface UploadDropzoneHandle {
  openPicker: () => void;
}

interface UploadDropzoneProps {
  folderId: string | null;
  onUploaded: () => void;
}

export const UploadDropzone = forwardRef<UploadDropzoneHandle, UploadDropzoneProps>(
  function UploadDropzone({ folderId, onUploaded }, ref) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentFile, setCurrentFile] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [justDone, setJustDone] = useState(false);

    useImperativeHandle(ref, () => ({
      openPicker: () => inputRef.current?.click(),
    }));

    const handleFiles = async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      setError(null);
      setUploading(true);
      setJustDone(false);

      try {
        const files = Array.from(fileList);
        for (const f of files) {
          setCurrentFile(f.name);
          setProgress(0);
          await api.uploadFileWithProgress(f, folderId, (pct) => setProgress(pct));
        }
        setProgress(100);
        setJustDone(true);
        onUploaded();
        setTimeout(() => setJustDone(false), 2400);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
        setCurrentFile(null);
        if (inputRef.current) inputRef.current.value = "";
      }
    };

    return (
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !uploading) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !uploading && inputRef.current?.click()}
        className={cn(
          "group relative cursor-pointer select-none rounded-card border border-dashed p-5 transition-all duration-300",
          dragging
            ? "border-mint-500 bg-mint-500/10 shadow-glow"
            : "border-line-strong bg-ink-600/45 hover:border-mint-500/60 hover:bg-ink-600/75"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            {uploading ? (
              <ProgressRing progress={progress} size={58} stroke={4} />
            ) : justDone ? (
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-mint-500/50 bg-mint-500/15 text-mint-500">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line-strong bg-ink-800 text-mint-500 transition-transform group-hover:scale-105">
                <UploadCloud className="h-5 w-5" />
              </div>
            )}

            <div className="text-center sm:text-left">
              <p className="text-sm font-medium text-mint-50">
                {uploading
                  ? `Ingesting ${currentFile}...`
                  : justDone
                  ? "Upload verified — background RAG indexing queued."
                  : "Drop files here or click to ingest into vault"}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-fog-400">
                PDF · DOCX · TXT · MD · CODE · IMAGES (OCR) // AUTO-VERSIONED
              </p>
              {error && <p className="mt-1.5 font-mono text-xs text-alert">{error}</p>}
            </div>
          </div>

          <span className="hidden rounded-full border border-line bg-ink-800 px-3 py-1 font-mono text-[11px] text-mint-200 sm:inline-block">
            + Select Files
          </span>
        </div>
      </div>
    );
  }
);
