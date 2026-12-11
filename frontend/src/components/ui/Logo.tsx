import { Link } from "react-router-dom";
import { cn } from "../../lib/motion";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-7 w-7", className)} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#0e1f22" stroke="rgba(94,255,136,0.45)" />
      <path
        d="M10.5 20.5h11a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 12.3 12a4.25 4.25 0 0 0-1.8 8.5Z"
        fill="none"
        stroke="#5eff88"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16.5" r="1.6" fill="#5eff88" />
    </svg>
  );
}

export function Logo({ to = "/", className, compact }: { to?: string; className?: string; compact?: boolean }) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="Proteus home">
      <LogoMark />
      {!compact && (
        <span className="text-[17px] font-medium tracking-tight text-mint-50">
          Proteus<span className="text-mint-500">.ai</span>
        </span>
      )}
    </Link>
  );
}
