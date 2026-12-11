import { UploadCloud } from "lucide-react";
import { Button } from "./Button";

interface ProgressRingProps {
  progress: number;
  size?: number;
  stroke?: number;
}

export function ProgressRing({ progress, size = 64, stroke = 4 }: ProgressRingProps) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, progress)) / 100) * c;
  return (
    <div className="relative" style={{ width: size, height: size }} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(152,254,184,0.12)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#5eff88"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 200ms ease", filter: "drop-shadow(0 0 6px rgba(94,255,136,0.6))" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-[12px] text-mint-200">{progress}%</span>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="surface relative flex flex-col items-center overflow-hidden rounded-card px-6 py-16 text-center">
      <div className="grid-texture pointer-events-none absolute inset-0 opacity-60" />
      <svg viewBox="0 0 160 110" className="relative h-28 w-40" aria-hidden>
        <defs>
          <linearGradient id="es-g" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#5eff88" stopOpacity="0.6" />
            <stop offset="1" stopColor="#5eff88" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="80" cy="100" rx="56" ry="6" fill="#5eff88" opacity="0.08" />
        <rect x="38" y="30" width="84" height="60" rx="10" fill="#0e1f22" stroke="rgba(152,254,184,0.25)" />
        <rect x="46" y="20" width="68" height="60" rx="10" fill="#112529" stroke="rgba(152,254,184,0.35)" />
        <path d="M66 52h28M66 60h20M66 44h24" stroke="#5eff88" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
        <rect x="76" y="0" width="8" height="18" fill="url(#es-g)" />
      </svg>
      <h3 className="relative mt-6 text-display-sm font-light text-mint-50">{title}</h3>
      <p className="relative mt-2 max-w-sm text-sm text-fog-300">{description}</p>
      {actionLabel && onAction && (
        <Button className="relative mt-6" onClick={onAction} icon={<UploadCloud />} arrow>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
