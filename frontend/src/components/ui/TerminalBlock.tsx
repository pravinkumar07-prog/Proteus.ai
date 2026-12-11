import { useEffect, useState } from "react";
import { cn, useReducedMotion } from "../../lib/motion";

interface TerminalBlockProps {
  lines: string[];
  title?: string;
  className?: string;
  typingSpeed?: number;
  loop?: boolean;
}

function colorize(line: string) {
  // Lightweight syntax tinting
  if (line.startsWith("//") || line.startsWith("#")) return <span className="text-fog-500">{line}</span>;
  if (line.includes("✓")) return <span className="text-mint-500">{line}</span>;
  const m = line.match(/^([\w.]+)(\(.*\))(.*)$/);
  if (m) {
    const [, fn, args, rest] = m;
    const parts = fn.split(".");
    return (
      <>
        {parts.map((p, i) => (
          <span key={i}>
            <span className={i === parts.length - 1 ? "text-mint-200" : "text-mint-100/70"}>{p}</span>
            {i < parts.length - 1 && <span className="text-fog-400">.</span>}
          </span>
        ))}
        <span className="text-fog-300">{args}</span>
        <span className="text-fog-400">{rest}</span>
      </>
    );
  }
  return <span className="text-mint-100/80">{line}</span>;
}

/** Terminal window that types lines one by one and loops. */
export function TerminalBlock({ lines, title = "proteus — zsh", className, typingSpeed = 28, loop = true }: TerminalBlockProps) {
  const reduced = useReducedMotion();
  const [lineIdx, setLineIdx] = useState(reduced ? lines.length : 0);
  const [charIdx, setCharIdx] = useState(0);

  useEffect(() => {
    if (reduced) return;
    if (lineIdx >= lines.length) {
      if (!loop) return;
      const t = setTimeout(() => {
        setLineIdx(0);
        setCharIdx(0);
      }, 2200);
      return () => clearTimeout(t);
    }
    const current = lines[lineIdx];
    if (charIdx < current.length) {
      const t = setTimeout(() => setCharIdx((c) => c + 1), typingSpeed);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setLineIdx((l) => l + 1);
      setCharIdx(0);
    }, 420);
    return () => clearTimeout(t);
  }, [lineIdx, charIdx, lines, loop, typingSpeed, reduced]);

  return (
    <div className={cn("overflow-hidden rounded-card border border-line bg-ink-950/90 shadow-card", className)}>
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-fog-600" />
        <span className="h-2.5 w-2.5 rounded-full bg-fog-600" />
        <span className="h-2.5 w-2.5 rounded-full bg-mint-500/80" />
        <span className="ml-2 font-mono text-[11px] text-fog-400">{title}</span>
      </div>
      <pre className="min-h-[220px] overflow-x-auto px-5 py-4 font-mono text-[13px] leading-7" aria-label={lines.join("\n")}>
        {lines.map((line, i) => {
          if (i > lineIdx) return null;
          const visible = i < lineIdx ? line : line.slice(0, charIdx);
          return (
            <div key={i} className="flex gap-4">
              <span className="w-5 select-none text-right text-fog-600">{i + 1}</span>
              <span>
                {i < lineIdx ? colorize(visible) : <span className="text-mint-100/90">{visible}</span>}
                {i === lineIdx && <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-caret bg-mint-500" />}
              </span>
            </div>
          );
        })}
        {lineIdx >= lines.length && (
          <div className="flex gap-4">
            <span className="w-5 select-none text-right text-fog-600">{lines.length + 1}</span>
            <span className="inline-block h-4 w-2 translate-y-1.5 animate-caret bg-mint-500" />
          </div>
        )}
      </pre>
    </div>
  );
}
